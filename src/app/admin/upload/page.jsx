'use client';
import { useState, useEffect } from 'react';
import apiClient from '@/lib/api';
import { useSelector } from 'react-redux';
import {
    selectUserRole,
    selectIsAuthenticated,
    selectIsAuthCheckComplete
} from '@/lib/features/authSlice';
import { useRouter } from 'next/navigation';

export default function Upload() {
    const isAuthenticated = useSelector(selectIsAuthenticated);
    const userRole = useSelector(selectUserRole);
    const isAuthCheckComplete = useSelector(selectIsAuthCheckComplete);
    const router = useRouter();

    const isAdmin = isAuthCheckComplete && isAuthenticated && userRole === 'admin';

    const [field, setField] = useState('');
    const [subjects, setSubjects] = useState(['Physics', 'English', 'Math', 'Chemistry']);
    const [subjectBooks, setSubjectBooks] = useState({
        Physics: [],
        English: [],
        Math: [],
        Chemistry: [],
    });
    const [newSubject, setNewSubject] = useState('');
    const [overallSampleQuestions, setOverallSampleQuestions] = useState(null);
    const [uploadStatus, setUploadStatus] = useState('');
    const [isUploading, setIsUploading] = useState(false);


    useEffect(() => {
        if (isAuthCheckComplete) {
            if (!isAdmin) {
                const redirectTimer = setTimeout(() => {
                    router.replace('/login?message=Access denied. Admin login required.');
                }, 100);
                return () => clearTimeout(redirectTimer);
            }
        }
    }, [isAuthCheckComplete, isAdmin, router]);


    const handleMultiFileChange = (event, subject) => {
        const files = Array.from(event.target.files);
        setSubjectBooks(prev => ({
            ...prev,
            [subject]: files,
        }));
        setUploadStatus('');
    };

    const handleSingleFileChange = (event, setter) => {
        setter(event.target.files?.[0] || null);
        setUploadStatus('');
    };

    const handleAddSubject = () => {
        const trimmedSubject = newSubject.trim();
        if (!trimmedSubject) {
            setUploadStatus('Please enter a subject name.');
            setTimeout(() => setUploadStatus(''), 3000);
            return;
        }

        if (subjects.some(sub => sub.toLowerCase() === trimmedSubject.toLowerCase())) {
            setUploadStatus(`Subject "${trimmedSubject}" already exists.`);
            setTimeout(() => setUploadStatus(''), 3000);
            return;
        }

        setSubjects(prev => [...prev, trimmedSubject]);
        setSubjectBooks(prev => ({
            ...prev,
            [trimmedSubject]: []
        }));
        setNewSubject('');
        setUploadStatus(`Subject "${trimmedSubject}" added.`);
        setTimeout(() => setUploadStatus(''), 3000);
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (!field.trim()) {
            setUploadStatus('Field name is required.');
            return;
        }


        if (!isAdmin) {
            setUploadStatus('Access denied: Administrator privileges required.');
            return;
        }


        setUploadStatus('Uploading...');
        setIsUploading(true);

        const formData = new FormData();
        formData.append('field', field.trim());

        const formatSubjectKey = (subject) =>
            subject.toLowerCase().replace(/\s+/g, "_") + "_books";

        subjects.forEach(subject => {
            const key = formatSubjectKey(subject);
            const files = subjectBooks[subject] || [];
            files.forEach(file => {
                formData.append(key, file);
            });
        });

        if (overallSampleQuestions) {
            formData.append('overall_sample_questions', overallSampleQuestions);
        }


        try {
            const response = await apiClient.post('/upload', formData);

            const data = response.data;

            setUploadStatus(data.message || 'Upload successful!');


        } catch (error) {
            console.error("Upload Error:", error);
            if (error.response) {
                setUploadStatus(`Upload failed: ${error.response.data?.detail || error.response.statusText || 'Server error'}`);
            } else if (error.request) {
                setUploadStatus('An error occurred: No response received from server.');
            } else {
                setUploadStatus(`An error occurred: ${error.message}`);
            }
        } finally {
            setIsUploading(false);
        }
    };

    const renderFileNames = (files) => {
        if (!files || files.length === 0) {
            return <em style={{ color: 'grey', marginLeft: '10px' }}>No files selected</em>;
        }
        return (
            <ul style={{ listStyle: 'none', paddingLeft: '10px', margin: '0' }}>
                {files.map((f, i) => (
                    <li key={`${f.name}-${i}`} style={{ fontSize: '0.9em' }}>{f.name}</li>
                ))}
            </ul>
        );
    };

    const renderSingleFileName = (file) => {
        if (!file) return <em style={{ color: 'grey', marginLeft: '10px' }}>No file selected</em>;
        return <span style={{ fontSize: '0.9em', marginLeft: '10px' }}>{file.name}</span>;
    };


    if (!isAuthCheckComplete) {
        return <div style={{ fontFamily: 'sans-serif', textAlign: 'center', padding: '20px' }}>Loading authentication status...</div>;
    }

    if (!isAdmin) {
        return <div style={{ fontFamily: 'sans-serif', textAlign: 'center', padding: '20px', color: 'red' }}>Access Denied. Redirecting...</div>;
    }

    const hasFiles = subjects.some(subject => (subjectBooks[subject]?.length || 0) > 0) || overallSampleQuestions;


    return (
        <div style={{ fontFamily: 'sans-serif', maxWidth: '600px', margin: 'auto', padding: '20px' }}>
            <h1>Upload Content for Field: {field || '[New Field]'}</h1>
            <form onSubmit={handleSubmit}>
                <div style={{ marginBottom: '15px' }}>
                    <label htmlFor="field" style={{ display: 'block', marginBottom: '5px' }}>Field Name:</label>
                    <input
                        type="text"
                        id="field"
                        value={field}
                        onChange={(e) => setField(e.target.value)}
                        required
                        disabled={isUploading}
                        style={{ width: '100%', padding: '8px', boxSizing: 'border-box' }}
                    />
                </div>

                {subjects.map(subject => (
                    <div key={subject} style={{ marginBottom: '15px', border: '1px solid #ccc', padding: '15px', borderRadius: '5px' }}>
                        <h3 style={{ marginTop: 0, marginBottom: '10px' }}>{subject} Books</h3>
                        <label
                            htmlFor={`${subject.replace(/\s+/g, '-')}-books`}
                            style={{ display: 'block', marginBottom: '5px' }}
                        >
                            Select Content (PDF files):
                        </label>
                        <input
                            type="file"
                            id={`${subject.replace(/\s+/g, '-')}-books`}
                            multiple
                            accept=".pdf"
                            onChange={(e) => handleMultiFileChange(e, subject)}
                            disabled={isUploading}
                            style={{ marginBottom: '5px' }}
                        />
                        {renderFileNames(subjectBooks[subject])}
                    </div>
                ))}

                <div style={{ marginBottom: '15px', border: '1px solid #ccc', padding: '15px', borderRadius: '5px' }}>
                    <h3 style={{ marginTop: 0, marginBottom: '10px' }}>Add New Subject</h3>
                    <div style={{ display: 'flex', gap: '10px' }}>
                        <input
                            type="text"
                            value={newSubject}
                            onChange={(e) => setNewSubject(e.target.value)}
                            placeholder="Enter subject name"
                            disabled={isUploading}
                            style={{ flexGrow: '1', padding: '8px', boxSizing: 'border-box', border: '1px solid #ccc', borderRadius: '4px' }}
                        />
                        <button
                            type="button"
                            onClick={handleAddSubject}
                            disabled={isUploading || !newSubject.trim()}
                            style={{ padding: '8px 15px', cursor: isUploading || !newSubject.trim() ? 'not-allowed' : 'pointer', border: '1px solid #ccc', borderRadius: '4px', background: '#eee' }}
                        >
                            Add Subject
                        </button>
                    </div>
                </div>

                <div style={{ marginBottom: '15px', border: '1px solid #ccc', padding: '15px', borderRadius: '5px' }}>
                    <h3 style={{ marginTop: 0, marginBottom: '10px' }}>Overall Sample Questions (Optional)</h3>
                    <label
                        htmlFor="overallSampleQuestions"
                        style={{ display: 'block', marginBottom: '5px' }}
                    >
                        Select Sample Questions File (PDF):
                    </label>
                    <input
                        type="file"
                        id="overallSampleQuestions"
                        accept=".pdf"
                        onChange={(e) => handleSingleFileChange(e, setOverallSampleQuestions)}
                        disabled={isUploading}
                        style={{ marginBottom: '5px' }}
                    />
                    {renderSingleFileName(overallSampleQuestions)}
                </div>

                <button
                    type="submit"
                    disabled={isUploading || !field.trim() || !hasFiles}
                    style={{ padding: '10px 20px', cursor: isUploading || !field.trim() || !hasFiles ? 'not-allowed' : 'pointer', background: isUploading || !field.trim() || !hasFiles ? '#ccc' : '#007bff', color: 'white', border: 'none', borderRadius: '5px' }}
                >
                    {isUploading ? 'Uploading...' : 'Upload Content'}
                </button>
            </form>

            {uploadStatus && (
                <p style={{
                    marginTop: '15px',
                    padding: '10px',
                    borderRadius: '5px',
                    background: uploadStatus.includes('success') ? '#ddffdd' : '#ffdddd',
                    border: `1px solid ${uploadStatus.includes('success') ? '#99ff99' : '#ff9999'}`
                }}>
                    {uploadStatus}
                </p>
            )}
        </div>
    );
}