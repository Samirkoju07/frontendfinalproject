'use client';

import React, { useState, useEffect } from 'react';
import apiClient from '@/lib/api'; 
import { useSelector } from 'react-redux';
import {
    selectIsAuthenticated, 
    selectUserRole,
    selectIsAuthCheckComplete
} from '@/lib/features/authSlice';

const AdminNavItemSettings = () => {
    const isAuthenticated = useSelector(selectIsAuthenticated); 
    const userRole = useSelector(selectUserRole); 
    const isAuthCheckComplete = useSelector(selectIsAuthCheckComplete); 
    const [showNewNavItem, setShowNewNavItem] = useState(false);
    const [loadingToggle, setLoadingToggle] = useState(true);
    const [isSavingToggle, setIsSavingToggle] = useState(false);
    const [toggleError, setToggleError] = useState(null);
    const [toggleSuccessMessage, setToggleSuccessMessage] = useState(null);

    const [availableFields, setAvailableFields] = useState([]);
    const [fieldsLoading, setFieldsLoading] = useState(true);
    const [fieldsError, setFieldsError] = useState(null);

    const [selectedField, setSelectedField] = useState('');
    const [currentSavedField, setCurrentSavedField] = useState('');
    const [isSavingField, setIsSavingField] = useState(false);
    const [fieldSaveError, setFieldSaveError] = useState(null);
    const [fieldSaveSuccessMessage, setFieldSaveSuccessMessage] = useState(null);
    const isAdmin = isAuthenticated && userRole === 'admin';

    useEffect(() => {
        if (!isAuthCheckComplete || !isAdmin) {
             setLoadingToggle(false); 
             setFieldsLoading(false);
             return;
        }

        const fetchSettings = async () => {
            setLoadingToggle(true);
            setFieldsLoading(true);
            setToggleError(null);
            setFieldsError(null);

            try {
                const configResponse = await apiClient.get('/settings/navbar-config');
                setShowNewNavItem(configResponse.data.show_new_nav_item);
                setCurrentSavedField(configResponse.data.selected_nav_field || '');
                setSelectedField(configResponse.data.selected_nav_field || '');
                const fieldsResponse = await apiClient.get('/fields');
                setAvailableFields(fieldsResponse.data || []);

            } catch (err) {
                console.error("Error fetching settings or fields:", err);
                if (err.response?.status === 401 || err.response?.status === 403) {
                    setToggleError('Unauthorized. You must be logged in as an admin to fetch settings.');
                } else {
                    setToggleError(err.response?.data?.detail || err.message || "Failed to load settings.");
                }
                setShowNewNavItem(false);
                setCurrentSavedField('');
                setSelectedField('');
                setAvailableFields([]);
            } finally {
                setLoadingToggle(false);
                setFieldsLoading(false);
            }
        };
        fetchSettings();

    }, [isAuthCheckComplete, isAdmin]); // Dependencies updated

    const handleToggleSetting = async () => {
        setIsSavingToggle(true);
        setToggleError(null);
        setToggleSuccessMessage(null);

        if (!isAdmin) {
            setToggleError('Unauthorized. You must be logged in as an admin to save settings.');
            setIsSavingToggle(false);
            return;
        }

        const newValue = !showNewNavItem;

        try {
            const response = await apiClient.put('/admin/settings/show-new-nav-item',
                { value: newValue }
                 // No headers needed here, apiClient sends cookie automatically
            );

            setShowNewNavItem(response.data.new_value);
            setToggleSuccessMessage(response.data.message);

        } catch (err) {
             if (err.response?.status === 401 || err.response?.status === 403) {
                 setToggleError('Unauthorized. Please log in as an admin.');
             } else {
                 setToggleError(err.response?.data?.detail || err.message || 'Failed to save nav item setting.');
             }
        } finally {
            setIsSavingToggle(false);
        }
    };

    // --- Handle Saving Selected Field ---
    const handleSaveSelectedField = async () => {
        setIsSavingField(true);
        setFieldSaveError(null);
        setFieldSaveSuccessMessage(null);

         // Check if the user is an admin BEFORE making the API call
        if (!isAdmin) {
            setFieldSaveError('Unauthorized. You must be logged in as an admin to save settings.');
            setIsSavingField(false);
            return;
        }


        if (!selectedField) {
            setFieldSaveError('Please select a field before saving.');
            setIsSavingField(false);
            return;
        }

        try {

            const response = await apiClient.put('/admin/settings/selected-nav-field',
                { field_name: selectedField }
            );

            setCurrentSavedField(response.data.new_field);
            setFieldSaveSuccessMessage(response.data.message);

        } catch (err) {
            if (err.response?.status === 401 || err.response?.status === 403) {
                setFieldSaveError('Unauthorized. Please log in as an admin.');
            } else if (err.response?.status === 400 && err.response?.data?.detail?.includes("empty")) { // Use ?. for safety
                setFieldSaveError("Cannot save an empty field name.");
            }
            else {
                setFieldSaveError(err.response?.data?.detail || err.message || 'Failed to save selected field.');
            }
        } finally {
            setIsSavingField(false);
        }
    };

    if (!isAuthCheckComplete) {
         return null; 
    }

    // 2. If auth check is complete but user is not an admin, show unauthorized message.
    if (!isAdmin) {
         return (
             <div className="text-center p-10 text-red-600">
                 Operation not permitted. Requires admin privileges.
             </div>
         );
    }


    return (
        <div className="container mx-auto p-4">
            <h1 className="text-2xl font-bold mb-6">Navigation Item Settings</h1>
            {(loadingToggle || fieldsLoading) && <p className="text-blue-500">Loading settings and fields...</p>}
            {toggleError && toggleError !== 'Unauthorized. You must be logged in as an admin to fetch settings.' && (
                <p className="text-red-500">{toggleError}</p>
            )}
             {fieldsError && (
                 <p className="text-red-500">{fieldsError}</p>
             )}

            {!loadingToggle && !toggleError && (
                <div className="mt-6 p-4 border rounded shadow-sm bg-gray-50">
                    <h2 className="text-xl font-semibold mb-3">Navigation Item Visibility</h2>
                    {toggleSuccessMessage && <p className="text-green-500 mb-2">{toggleSuccessMessage}</p>}
                    {isSavingToggle && <p className="text-blue-500 mb-2">Saving visibility setting...</p>}

                    <p className="text-lg mb-3">
                        New Navigation Item is currently:
                        <span className={`font-semibold ${showNewNavItem ? 'text-green-600' : 'text-red-600'}`}>
                            {showNewNavItem ? ' Visible' : ' Hidden'}
                        </span>
                    </p>
                    <button
                        onClick={handleToggleSetting}
                        disabled={isSavingToggle} 
                        className={`bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline ${isSavingToggle ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                        {isSavingToggle ? 'Saving...' : `Toggle to ${showNewNavItem ? 'Hide' : 'Show'}`}
                    </button>
                </div>
            )}

             {!fieldsLoading && !fieldsError && availableFields.length > 0 && (
                <div className="mt-6 p-4 border rounded shadow-sm bg-gray-50">
                    <h2 className="text-xl font-semibold mb-3">Select Field for Navigation Item</h2>
                    {fieldSaveSuccessMessage && <p className="text-green-500 mb-2">{fieldSaveSuccessMessage}</p>}
                    {fieldSaveError && <p className="text-red-500 mb-2">{fieldSaveError}</p>}
                    {isSavingField && <p className="text-blue-500 mb-2">Saving selected field...</p>}


                    <p className="mb-3">Currently set to display: <span className="font-mono font-semibold text-purple-700">{currentSavedField || 'None'}</span></p>


                    <div className="flex items-center space-x-4">
                        <label htmlFor="field-select" className="block text-gray-700 text-sm font-bold">
                            Choose Field:
                        </label>
                        <select
                            id="field-select"
                            value={selectedField}
                            onChange={(e) => setSelectedField(e.target.value)}
                            className="shadow border rounded py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                            disabled={isSavingField}
                        >
                            {/* Option for placeholder */}
                            <option value="" disabled>Select a field</option>
                            {/* === Fix Map Key === */}
                            {/* Use field as key assuming it's unique */}
                            {availableFields.map((field) => (
                                <option key={field} value={field}>
                                    {field}
                                </option>
                            ))}
                        </select>


                        <button
                            onClick={handleSaveSelectedField}
                            disabled={isSavingField || !selectedField} // Disabled if saving or no field selected
                            className={`bg-green-500 hover:bg-green-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline ${isSavingField || !selectedField ? 'opacity-50 cursor-not-allowed' : ''}`}
                        >
                            {isSavingField ? 'Saving...' : 'Save Selected Field'}
                        </button>
                    </div>
                </div>
            )}

            {/* Message when no fields are available */}
            {!fieldsLoading && !fieldsError && availableFields.length === 0 && (
                <div className="mt-6 p-4 border rounded shadow-sm bg-yellow-50 text-yellow-700">
                    No fields available to select.
                </div>
            )}
        </div>
    );
};

export default AdminNavItemSettings;