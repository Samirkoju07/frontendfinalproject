'use client'
import React, { useState, useEffect, useCallback } from 'react';
import { useSelector } from 'react-redux';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Link from 'next/link';
import {
    selectUserRole,
    selectIsAuthenticated,
    selectIsAuthCheckComplete
} from '@/lib/features/authSlice';
import apiClient from '@/lib/api';
import { usePathname } from 'next/navigation';
import Image from 'next/image';

gsap.registerPlugin(ScrollTrigger);

const API_URL = process.env.NEXT_PUBLIC_BACKEND_URL
const getNestedValue = (obj, path) => {
    if (!obj) return undefined;
    const keys = path.split('.');
    let current = obj;
    for (const key of keys) {
        if (current && Object.prototype.hasOwnProperty.call(current, key)) {
            current = current[key];
        } else {
            return undefined;
        }
    }
    return current;
};

const setNestedValue = (obj, path, value) => {
    if (!obj) obj = {};
    const keys = path.split('.');
    const lastKey = keys.pop();
    const deepClonedObj = (obj && typeof obj === 'object') ? JSON.parse(JSON.stringify(obj)) : {};
    let current = deepClonedObj;
    for (const key of keys) {
        if (!current[key] || typeof current[key] !== 'object') {
            current[key] = {};
        }
        current = current[key];
    }
    if (lastKey) {
        current[lastKey] = value;
    }

    return deepClonedObj;
};

const Editable = ({ content, path, isAdmin, onSave, elementType = 'p', className, children }) => {
    const [editedValue, setEditedValue] = useState(getNestedValue(content, path));
    const [isEditing, setIsEditing] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [saveError, setSaveError] = useState(null);

    useEffect(() => {
        if (!isEditing) {
            const currentValue = getNestedValue(content, path);
            if (editedValue !== currentValue) {
                setEditedValue(currentValue);
            }
            setSaveError(null);
        }
    }, [content, path, isEditing, editedValue]);


    const handleDoubleClick = () => {
        if (isAdmin && !isSaving) {
            setIsEditing(true);
            setEditedValue(getNestedValue(content, path));
            setSaveError(null);
        }
    };

    const handleChange = (e) => {
        setEditedValue(e.target.value);
        setSaveError(null);
    };

    const handleSave = async () => {
        if (!isAdmin || !isEditing || isSaving) {
            return;
        }

        const currentValueFromProp = getNestedValue(content, path);

        const areValuesEqual = typeof editedValue === 'string' && typeof currentValueFromProp === 'string'
            ? editedValue.trim() === currentValueFromProp?.trim()
            : editedValue === currentValueFromProp;


        if (areValuesEqual) {
            setIsEditing(false);
            setSaveError(null);
            return;
        }

        setIsSaving(true);
        setSaveError(null);
        try {
            await onSave(path, editedValue);
            setIsEditing(false);
        } catch (error) {
            setSaveError(`Save failed: ${error.message || 'Unknown error'}`);
            setEditedValue(getNestedValue(content, path));
            setIsEditing(false);
        } finally {
            setIsSaving(false);
        }
    };

    const handleCancel = () => {
        setEditedValue(getNestedValue(content, path));
        setIsEditing(false);
        setSaveError(null);
    };

    const handleKeyPress = (e) => {
        if (e.key === 'Enter' && InputElement !== 'textarea' && !isSaving && isEditing) {
            e.preventDefault();
            handleSave();
        }
        if (e.key === 'Escape' && isEditing && !isSaving) {
            handleCancel();
        }
    };

    const InputElement = elementType === 'textarea' || path.includes('Text') || path.includes('quote') || path.includes('description') ? 'textarea' : 'input';

    if (isAdmin && isEditing) {
        return (
            <div className="flex flex-col">
                {React.createElement(InputElement, {
                    type: InputElement === 'input' ? 'text' : undefined,
                    value: editedValue ?? '',
                    onChange: handleChange,
                    onKeyDown: handleKeyPress,
                    autoFocus: true,
                    disabled: isSaving,
                    className: `border p-2 rounded w-full ${InputElement === 'textarea' ? 'min-h-[100px]' : ''} ${className}`,
                    style: { backgroundColor: 'white', color: 'black' }
                })}
                <div className="mt-2 space-x-2 text-left editable-container">
                    <button onClick={handleSave} disabled={isSaving} className="bg-green-500 hover:bg-green-600 text-white px-3 py-1 rounded text-sm disabled:opacity-50">
                        {isSaving ? 'Saving...' : 'Save'}
                    </button>
                    {!isSaving && (
                        <button onClick={handleCancel} disabled={isSaving} className="bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded text-sm disabled:opacity-50">Cancel</button>
                    )}
                </div>
                {saveError && <p className="text-red-500 text-sm mt-1">{saveError}</p>}
            </div>
        );
    }

    const initialValue = getNestedValue(content, path);
    const contentToRender = children !== undefined ? children : (initialValue !== undefined && initialValue !== null ? initialValue : '');

    if (contentToRender !== '') {
        return React.createElement(
            elementType,
            {
                className: `${className} ${isAdmin ? 'hover:bg-yellow-100 cursor-pointer' : ''}`,
                onDoubleClick: handleDoubleClick,
                title: isAdmin ? 'Double click to edit' : '',
            },
            contentToRender
        );
    }

    return null;
};

const GRIDFS_BASE_URL = `${API_URL}/api/homepage/hero-background-image`;
const DEFAULT_IMAGE_GRIDFS_ID = '682aedfaba010f388687d84a'; 

const getGridFSImageUrl = (gridFSId) => {
    const idToUse = gridFSId || DEFAULT_IMAGE_GRIDFS_ID;
    if (!idToUse) {
         console.warn("No valid GridFS ID (specific or default) is set. Using no background image style.");
         return null; 
    }
    return `${GRIDFS_BASE_URL}/${idToUse}`;
};


export default function HomePage() {
    const userRole = useSelector(selectUserRole);
    const isAuthenticated = useSelector(selectIsAuthenticated);
    const isAuthCheckComplete = useSelector(selectIsAuthCheckComplete);
    const isAdmin = isAuthCheckComplete && isAuthenticated && userRole === 'admin';

    const [showScrollAnim, setShowScrollAnim] = useState(false);
    const [homepageContent, setHomepageContent] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [currentPath, setCurrentPath] = useState('');
    const [fields, setFields] = useState([]);
    const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
    const [selectedFile, setSelectedFile] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [uploadError, setUploadError] = useState(null);

    const pathname = usePathname();

    const handleFileChange = (event) => {
        const file = event.target.files ? event.target.files[0] : null;
        setSelectedFile(file);
        setUploadError(null);
    };

    useEffect(() => {
        setCurrentPath(pathname);
    }, [pathname]);

    useEffect(() => {
        const fetchFields = async () => {
            try {
                const response = await apiClient.get('/fields');
                if (Array.isArray(response.data)) {
                    setFields(response.data);
                } else {
                    setFields([]);
                }
            } catch (error) {
                console.error("Failed to fetch fields:", error);
                setFields([]);
            }
        };
        fetchFields();
    }, []);

    useEffect(() => {
        const fetchContent = async () => {
            try {
                const response = await apiClient.get('/api/homepage');
                const data = response.data;
                setHomepageContent(data);
                setLoading(false);
            } catch (err) {
                console.error("Failed to load homepage content:", err);
                let errorMessage = "Failed to load homepage content.";
                if (err.response) {
                    errorMessage = `HTTP error! status: ${err.response.status}`;
                    if (err.response.data && err.response.data.detail) {
                        errorMessage += `, Detail: ${err.response.data.detail}`;
                    } else if (err.response.data) {
                        errorMessage += `, Response Data: ${JSON.stringify(err.response.data)}`;
                    }
                } else if (err.request) {
                    errorMessage = "Network error: Could not reach the server.";
                } else {
                    errorMessage = `Error setting up request: ${err.message}`;
                }
                setError(new Error(errorMessage));
                setLoading(false);
            }
        };
        fetchContent();
    }, []);

    useEffect(() => {
        if (!homepageContent || typeof homepageContent !== 'object') {
            return;
        }

        const refreshTimeout = setTimeout(() => {
            ScrollTrigger.refresh();
        }, 50);

        const fadeElements = gsap.utils.toArray(".fade-up");

        gsap.killTweensOf(fadeElements);
        ScrollTrigger.getAll().forEach(st => {
            if (fadeElements.includes(st.trigger)) {
                st.kill();
            }
        });

        const animateFadeUps = () => {
            fadeElements.forEach((el) => {
                ScrollTrigger.create({
                    trigger: el,
                    start: "top 80%",
                    toggleActions: "play none none reverse",
                    animation: gsap.fromTo(el,
                        { y: 50, opacity: 0 },
                        {
                            y: 0,
                            opacity: 1,
                            duration: 1,
                            ease: "power2.out",
                        }
                    ),
                });
            });
        };
        const animationTimeout = setTimeout(() => {
            animateFadeUps();
        }, 100);

        const handleScroll = () => {
        };

        window.removeEventListener('scroll', handleScroll);
        window.addEventListener('scroll', handleScroll);

        return () => {
            window.removeEventListener('scroll', handleScroll);
            ScrollTrigger.getAll().forEach(st => st.kill());
            gsap.killTweensOf(fadeElements);
            clearTimeout(animationTimeout);
            clearTimeout(refreshTimeout);
        };
    }, [homepageContent]);

    const saveContent = useCallback(async (path, value) => {
        if (!isAdmin) {
            console.warn("Attempted to save content without admin privileges.");
            throw new Error("Admin privileges required to save content.");
        }

        if (!homepageContent) {
            console.error("Cannot save content: homepageContent is null.");
            throw new Error("Homepage content not loaded.");
        }

        const currentValueInState = getNestedValue(homepageContent, path);
        const areValuesEqual = typeof value === 'string' && typeof currentValueInState === 'string'
            ? value?.trim() === currentValueInState?.trim()
            : value === currentValueInState;

        if (areValuesEqual) {
            console.log(`saveContent: Value for path "${path}" is unchanged. Skipping PUT request.`);
            return homepageContent;
        }

        const updatedContent = setNestedValue(homepageContent, path, value);


        try {
            const response = await apiClient.put('/api/homepage', updatedContent);
            const data = response.data;
            setHomepageContent(data);
            return data;
        } catch (err) {
            console.error("Failed to save homepage content:", err);
            let errorMessage = "Failed to save homepage content.";
            if (err.response) {
                if (err.response.status === 401 || err.response.status === 403) {
                    errorMessage = 'Unauthorized. Please log in as an admin.';
                } else {
                    errorMessage = `HTTP error! status: ${err.response.status}`;
                    if (err.response.data && err.response.data.detail) {
                        errorMessage += `: ${err.response.data.detail}`;
                    } else if (err.response.data) {
                        errorMessage += `: ${JSON.stringify(err.response.data)}`;
                    }
                }
            } else if (err.request) {
                errorMessage = "Network error: Could not reach the server.";
            } else {
                errorMessage = `Error: ${err.message}`;
            }
            throw new Error(errorMessage);
        }
    }, [isAdmin, homepageContent]);

    const handleUploadBackground = useCallback(async () => {
        if (!isAdmin) {
            setUploadError("Authentication or admin privileges missing.");
            return;
        }

        if (!selectedFile) {
            setUploadError("Please select a file to upload.");
            return;
        }

        setUploading(true);
        setUploadError(null);
        const formData = new FormData();
        formData.append('file', selectedFile);

        try {
            const response = await apiClient.post('/api/homepage/hero-background-image', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
            });

            setHomepageContent(response.data);
            setSelectedFile(null);
            setIsUploadModalOpen(false);
        } catch (err) {
            console.error("Upload failed:", err);
            let errorMessage = "Failed to upload image.";
            if (err.response) {
                if (err.response.status === 401 || err.response.status === 403) {
                    errorMessage = 'Unauthorized. Please log in as an admin.';
                } else {
                    errorMessage = `HTTP error! status: ${err.response.status}`;
                    if (err.response.data && err.response.data.detail) {
                        errorMessage += `: ${err.response.data.detail}`;
                    } else if (err.response.data) {
                        errorMessage += `: ${JSON.stringify(err.response.data)}`;
                    }
                }
            } else if (err.request) {
                errorMessage = "Network error: Could not reach the server.";
            } else {
                errorMessage = `Error: ${err.message}`;
            }
            setUploadError(errorMessage);
        } finally {
            setUploading(false);
        }
    }, [isAdmin, selectedFile]);

    if (loading) {
        return <div className="flex justify-center items-center h-screen text-xl">Loading homepage content...</div>;
    }

    if (error) {
        return <div className="flex justify-center items-center h-screen text-xl text-red-600">Error loading homepage content: {error.message}</div>;
    }

    if (!homepageContent) {
        return <div className="flex justify-center items-center h-screen text-xl">No homepage content available.</div>;
    }

    const heroBackgroundImageGridFSId = homepageContent.heroBackgroundImageGridFSId;
    const heroBackgroundImageUrl = getGridFSImageUrl(heroBackgroundImageGridFSId);

    const heroBackgroundStyle = {
        backgroundImage: heroBackgroundImageUrl ? `url(${heroBackgroundImageUrl})` : 'none' // Set to 'none' if URL is null/empty
    };


    return (
        <div className="font-sans bg-gray-100 relative">
            <style jsx>{`
                @keyframes blink {
                    0%, 100% { opacity: 1; }
                    50% { opacity: 0.3; }
                }

                .exam-notification {
                    right: 10;
                    border-radius: 0.5rem;
                    background-color: #fff3cd;
                    color: #856404;
                    text-align: center;
                    padding: 0.75rem 1rem;
                    font-weight: bold;
                    animation: blink 5s infinite ease-in-out;
                }
                .rainbow-border {
                    position: relative;
                    z-index: 0;
                }
                .rainbow-border::before {
                    content: "";
                    position: absolute;
                    top: 0;
                    left: 0;
                    right: 0;
                    bottom: 0;
                    border-radius: 0.5rem;
                    padding: 2px;
                    background: linear-gradient(90deg, red, yellow, green);
                    z-index: -1;
                    transition: opacity 0.3s ease-in-out;
                    opacity: 0;
                }
                .rainbow-border:hover::before {
                    opacity: 1;
                }
                .rainbow-border-inner {
                    background: #2563eb;
                    color: white;
                    border-radius: 0.5rem;
                    padding: 0.75rem 1.5rem;
                    display: inline-block;
                    transition: background 0.3s ease;
                }
                .rainbow-border:hover .rainbow-border-inner {
                    background: #1e40af;
                }
                .scroll-anim {
                    position: fixed;
                    bottom: 20px;
                    right: 20px;
                    background: rgba(0,0,0,0.8);
                    color: white;
                    padding: 10px 15px;
                    border-radius: 12px;
                    z-index: 1000;
                    opacity: 0;
                    transform: translateY(20px);
                    transition: all 0.3s ease-in-out;
                    pointer-events: none;
                }
                .scroll-anim.show {
                    opacity: 1;
                    transform: translateY(0);
                }
                .upload-modal-backdrop {
                    position: fixed;
                    top: 0;
                    left: 0;
                    right: 0;
                    bottom: 0;
                    background-color: rgba(0, 0, 0, 0.5);
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    z-index: 100;
                }
                .upload-modal-content {
                    background: white;
                    padding: 20px;
                    border-radius: 8px;
                    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
                    z-index: 101;
                }
            `}</style>

            {showScrollAnim && (
                <div className="scroll-anim show">Scrolling...</div>
            )}
            <header
                className="bg-cover bg-center h-[80vh] flex flex-col gap-3 items-center justify-center text-center p-4 relative overflow-hidden"
                style={heroBackgroundStyle}
            >
                <div className="exam-notification">
                    If exam available it will show in navbar and also check notices
                </div>

                {isAdmin && (
                    <button
                        onClick={() => setIsUploadModalOpen(true)}
                        className="absolute top-4 right-4 bg-blue-500 text-white p-2 rounded-md text-sm z-10 hover:bg-blue-600"
                        title="Upload Hero Background Image"
                    >
                        Upload Background
                    </button>
                )}

                <div className="bg-white bg-opacity-90 p-3 rounded-3xl shadow-2xl fade-up max-w-2xl mx-auto">
                    <Editable
                        isAdmin={isAdmin}
                        content={homepageContent}
                        path="heroTitle"
                        onSave={saveContent}
                        elementType="h1"
                        className="text-4xl md:text-5xl font-bold text-blue-700 mb-4"
                    />
                    <Editable
                        isAdmin={isAdmin}
                        content={homepageContent}
                        path="heroSubtitle"
                        onSave={saveContent}
                        elementType="p"
                        className="text-lg text-gray-700 mb-6"
                    />
                    {fields.map((fieldValue) => (
                        <React.Fragment key={fieldValue}>
                            <Link href={`/test/${fieldValue}`} className="rainbow-border inline-block mr-4 mb-4">
                                <button className="rainbow-border-inner">
                                    Explore {fieldValue} Mock Tests
                                </button>
                            </Link>
                        </React.Fragment>

                    ))}

                </div>

            </header>
            <section className="py-16 bg-white">
                <div className="container mx-auto px-4">
                    <Editable
                        isAdmin={isAdmin}
                        content={homepageContent}
                        path="aboutTitle"
                        onSave={saveContent}
                        elementType="h2"
                        className="text-3xl font-bold text-center text-gray-800 mb-8 fade-up"
                    />
                    <Editable
                        isAdmin={isAdmin}
                        content={homepageContent}
                        path="aboutText"
                        onSave={saveContent}
                        elementType="p"
                        className="text-lg text-gray-600 text-center max-w-3xl mx-auto leading-relaxed fade-up"
                    />
                </div>
            </section>
            <section className="py-16 bg-gray-200">
                <div className="container mx-auto px-4">
                    <Editable
                        isAdmin={isAdmin}
                        content={homepageContent}
                        path="universityTitle"
                        onSave={saveContent}
                        elementType="h2"
                        className="text-3xl font-bold text-center text-gray-800 mb-8 fade-up"
                    />
                    <Editable
                        isAdmin={isAdmin}
                        content={homepageContent}
                        path="universityText"
                        onSave={saveContent}
                        elementType="p"
                        className="text-lg text-gray-600 text-center max-w-3xl mx-auto leading-relaxed fade-up"
                    />
                </div>
            </section>
            <section className="py-16 bg-white">
                <div className="container mx-auto px-4">
                    <Editable
                        isAdmin={isAdmin}
                        content={homepageContent}
                        path="howItWorksTitles"
                        onSave={saveContent}
                        elementType="h2"
                        className="text-3xl font-bold text-center text-gray-800 mb-12 fade-up"
                    />
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                        {homepageContent.howItWorksStep?.map((step, index) => (
                            <div key={index} className="text-center p-6 border rounded-lg shadow-md bg-gray-50 fade-up">
                                <div className="text-4xl text-blue-600 mb-4">
                                    {index + 1}
                                </div>
                                <Editable
                                    isAdmin={isAdmin}
                                    content={step}
                                    path="title"
                                    onSave={(nestedPath, value) => {
                                        const updatedSteps = homepageContent.howItWorksStep.map((s, i) =>
                                            i === index ? { ...s, [nestedPath]: value } : s
                                        );
                                        return saveContent("howItWorksStep", updatedSteps);
                                    }}
                                    elementType="h3"
                                    className="text-xl font-semibold text-gray-700"
                                />
                            </div>
                        ))}
                    </div>
                </div>
            </section>
            <section className="py-16 bg-gray-200">
                <div className="container mx-auto px-4">
                    <Editable
                        isAdmin={isAdmin}
                        content={homepageContent}
                        path="mockTestsTitle"
                        onSave={saveContent}
                        elementType="h2"
                        className="text-3xl font-bold text-center text-gray-800 mb-12 fade-up"
                    />
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {homepageContent.mockTestsList?.map((test, index) => (
                            <div key={index} className="bg-white p-6 rounded-lg shadow-md flex flex-col items-center text-center fade-up">
                                <Editable
                                    isAdmin={isAdmin}
                                    content={test}
                                    path="name"
                                    onSave={(nestedPath, value) => {
                                        const updatedTests = homepageContent.mockTestsList.map((t, i) =>
                                            i === index ? { ...t, [nestedPath]: value } : t
                                        );
                                        return saveContent("mockTestsList", updatedTests);
                                    }}
                                    elementType="h3"
                                    className="text-xl font-semibold text-gray-700 mb-2"
                                />
                                <Editable
                                    isAdmin={isAdmin}
                                    content={test}
                                    path="description"
                                    onSave={(nestedPath, value) => {
                                        const updatedTests = homepageContent.mockTestsList.map((t, i) =>
                                            i === index ? { ...t, [nestedPath]: value } : t
                                        );
                                        return saveContent("mockTestsList", updatedTests);
                                    }}
                                    elementType="p"
                                    className="text-gray-600 mb-4"
                                />
                                <Link href={`/test/${test.name}`} className="text-blue-600 hover:underline font-medium">
                                    Take Test
                                </Link>
                            </div>
                        ))}
                    </div>
                </div>
            </section>
            <section className="py-16 bg-white">
                <div className="container mx-auto px-4">
                    <Editable
                        isAdmin={isAdmin}
                        content={homepageContent}
                        path="howItWorksTitle"
                        onSave={saveContent}
                        elementType="h2"
                        className="text-3xl font-bold text-center text-gray-800 mb-12 fade-up"
                    />
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                        {homepageContent.howItWorksSteps?.map((step, index) => (
                            <div key={index} className="text-center p-6 border rounded-lg shadow-md bg-gray-50 fade-up">
                                <div className="text-4xl text-blue-600 mb-4">
                                    {index + 1}
                                </div>
                                <Editable
                                    isAdmin={isAdmin}
                                    content={step}
                                    path="title"
                                    onSave={(nestedPath, value) => {
                                        const updatedSteps = homepageContent.howItWorksSteps.map((s, i) =>
                                            i === index ? { ...s, [nestedPath]: value } : s
                                        );
                                        return saveContent("howItWorksSteps", updatedSteps);
                                    }}
                                    elementType="h3"
                                    className="text-xl font-semibold text-gray-700"
                                />
                            </div>
                        ))}
                    </div>
                </div>
            </section>
            <section className="py-16 bg-gray-200">
                <div className="container mx-auto px-4">
                    <Editable
                        isAdmin={isAdmin}
                        content={homepageContent}
                        path="featuresTitle"
                        onSave={saveContent}
                        elementType="h2"
                        className="text-3xl font-bold text-center text-gray-800 mb-12 fade-up"
                    />
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {homepageContent.featuresList?.map((feature, index) => (
                            <div key={index} className="bg-gray-50 p-6 rounded-lg shadow-md flex flex-col items-center text-center fade-up">
                                <Editable
                                    isAdmin={isAdmin}
                                    content={feature}
                                    path="name"
                                    onSave={(nestedPath, value) => {
                                        const updatedFeatures = homepageContent.featuresList.map((f, i) =>
                                            i === index ? { ...f, [nestedPath]: value } : f
                                        );
                                        return saveContent("featuresList", updatedFeatures);
                                    }}
                                    elementType="h3"
                                    className="text-xl font-semibold text-gray-700 mb-2"
                                />
                                <Editable
                                    isAdmin={isAdmin}
                                    content={feature}
                                    path="description"
                                    onSave={(nestedPath, value) => {
                                        const updatedFeatures = homepageContent.featuresList.map((f, i) =>
                                            i === index ? { ...f, [nestedPath]: value } : f
                                        );
                                        return saveContent("featuresList", updatedFeatures);
                                    }}
                                    elementType="p"
                                    className="text-gray-600"
                                />
                            </div>
                        ))}
                    </div>
                </div>
            </section>
            <section className="py-16 bg-gray-200">
                <div className="container mx-auto px-4">
                    <Editable
                        isAdmin={isAdmin}
                        content={homepageContent}
                        path="testimonialsTitle"
                        onSave={saveContent}
                        elementType="h2"
                        className="text-3xl font-bold text-center text-gray-800 mb-12 fade-up"
                    />
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {homepageContent.testimonialsList?.map((testimonial, index) => (
                            <div key={index} className="bg-white p-6 rounded-lg shadow-md text-center fade-up">
                                <Editable
                                    isAdmin={isAdmin}
                                    content={testimonial}
                                    path="quote"
                                    onSave={(nestedPath, value) => {
                                        const updatedTestimonials = homepageContent.testimonialsList.map((t, i) =>
                                            i === index ? { ...t, [nestedPath]: value } : t
                                        );
                                        return saveContent("testimonialsList", updatedTestimonials);
                                    }}
                                    elementType="p"
                                    className="text-lg text-gray-600 italic mb-4"
                                />
                                <Editable
                                    isAdmin={isAdmin}
                                    content={testimonial}
                                    path="author"
                                    onSave={(nestedPath, value) => {
                                        const updatedTestimonials = homepageContent.testimonialsList.map((t, i) =>
                                            i === index ? { ...t, [nestedPath]: value } : t
                                        );
                                        return saveContent("testimonialsList", updatedTestimonials);
                                    }}
                                    elementType="p"
                                    className="text-gray-800 font-semibold"
                                >
                                    {testimonial.author || 'Anonymous'}
                                </Editable>
                            </div>
                        ))}
                    </div>
                </div>
            </section>
            <section className="py-20 bg-blue-300 text-black text-center fade-up">
                <div className="container mx-auto px-4">
                    <Editable
                        isAdmin={isAdmin}
                        content={homepageContent}
                        path="ctaTitle"
                        onSave={saveContent}
                        elementType="h2"
                        className="text-3xl md:text-4xl font-bold mb-4"
                    />
                    <Editable
                        isAdmin={isAdmin}
                        content={homepageContent}
                        path="ctaSubtitle"
                        onSave={saveContent}
                        elementType="p"
                        className="text-lg mb-8"
                    />
                    <Link href="/tests" className="bg-white text-blue-700 px-8 py-3 rounded-full text-lg font-semibold hover:bg-gray-200 transition duration-300">
                        Browse All Tests
                    </Link>
                </div>
            </section>

            {isAdmin && isUploadModalOpen && (
                <div className="upload-modal-backdrop" onClick={() => !uploading && setIsUploadModalOpen(false)}>
                    <div className="upload-modal-content" onClick={e => e.stopPropagation()}>
                        <h3 className="text-xl font-semibold mb-4">Upload Hero Background Image</h3>
                        <input
                            type="file"
                            accept="image/*"
                            onChange={handleFileChange}
                            className="mb-4 block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                        />
                        {selectedFile && (
                            <p className="text-sm text-gray-700 mb-4">Selected file: {selectedFile.name}</p>
                        )}
                        {uploadError && (
                            <p className="text-red-500 text-sm mb-4">{uploadError}</p>
                        )}
                        <div className="flex justify-end space-x-4">
                            <button
                                onClick={() => setIsUploadModalOpen(false)}
                                className="bg-gray-300 text-gray-800 px-4 py-2 rounded-md hover:bg-gray-400 disabled:opacity-50"
                                disabled={uploading}
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleUploadBackground}
                                className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 disabled:opacity-50"
                                disabled={!selectedFile || uploading}
                            >
                                {uploading ? 'Uploading...' : 'Upload'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
}
