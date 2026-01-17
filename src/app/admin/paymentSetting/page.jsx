'use client'

import { useEffect, useState } from 'react';
import apiClient from '@/lib/api'; 
import { useSelector } from 'react-redux';
import {
    selectUserRole,
    selectIsAuthenticated, 
    selectIsAuthCheckComplete
} from '@/lib/features/authSlice';


const PaymentSettings = () => {
    // State variables
    const [currentAmount, setCurrentAmount] = useState(null);
    const [newAmount, setNewAmount] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState(null);
    const [successMessage, setSuccessMessage] = useState(null);

    // --- Get user role and auth check status from Redux state ---
    const isAuthenticated = useSelector(selectIsAuthenticated);
    const userRole = useSelector(selectUserRole);
    const isAuthCheckComplete = useSelector(selectIsAuthCheckComplete); 

    const isAdmin = isAuthCheckComplete && isAuthenticated && userRole === 'admin';

    const fetchCurrentAmount = async () => {
        if (!isAdmin) {
             console.warn("Attempted to fetch payment settings without admin privileges after check.");
             setError('Access denied: Administrator privileges required.');
             setIsLoading(false); // Stop loading animation
             return; // Stop the fetch attempt
         }
        console.log("Fetching payment settings...");

        setIsLoading(true);
        setError(null);
        try {
            const response = await apiClient.get('/settings/payment-amount');

            setCurrentAmount(response.data.value);
            setNewAmount(response.data.value);

        } catch (err) {
            console.error('Error fetching payment amount:', err);
            // apiClient interceptor might handle 401/403, but catch specific errors here too
            if (err.response?.status === 401 || err.response?.status === 403) {
                 setError('Unauthorized: Please log in as an admin.');
             } else {
                setError(err.response?.data?.detail || err.message || 'Failed to load payment amount. Please try again.');
            }
        } finally {
            setIsLoading(false);
        }
    };

    // --- Function to handle saving the new payment amount ---
    const handleSaveAmount = async () => {
        // --- Guard saving with isAdmin and isAuthCheckComplete ---
        if (!isAdmin) {
             setError('Access denied: Administrator privileges required.');
             return; // Stop the save attempt
         }

        setIsSaving(true);
        setError(null);
        setSuccessMessage(null);

        const amountValue = parseFloat(newAmount);
        if (isNaN(amountValue) || amountValue <= 0) {
            setError('Please enter a valid positive number for the amount.');
            setIsSaving(false);
            return;
        }

        try {
            const response = await apiClient.put('/admin/settings/payment-amount',
                { value: amountValue }
                 // No headers needed here, apiClient sends cookie automatically
            );

            setCurrentAmount(response.data.new_amount);
            setSuccessMessage(response.data.message);
            setTimeout(() => setSuccessMessage(null), 5000);

        } catch (err) {
            console.error('Error saving payment amount:', err);
             // apiClient interceptor might handle 401/403, but catch specific errors here too
             if (err.response?.status === 401 || err.response?.status === 403) {
                  setError('Unauthorized: Please log in as an admin.');
             } else {
                setError(err.response?.data?.detail || err.message || 'Failed to save payment amount.');
            }
        } finally {
            setIsSaving(false);
        }
    };

    // --- Fetch amount when isAdmin becomes true ---
    useEffect(() => {
        if (isAdmin) {
            fetchCurrentAmount();
        } else {
             // Reset state if user ceases to be admin while on the page (unlikely but safe)
             setCurrentAmount(null);
             setNewAmount('');
             setIsLoading(false);
             setError(null);
             setSuccessMessage(null);
        }
    }, [isAdmin]); // Dependency on isAdmin

     if (!isAdmin && isAuthCheckComplete) {
         return null; // Or a simple "Access Denied" message
     }

     if (!isAuthCheckComplete) {
          return null; // Rely on parent loader
     }


    // Main render block (only reached if isAdmin is true after auth check)
    return (
        <div className="container mx-auto p-4">
            <h1 className="text-2xl font-bold mb-4">Payment Settings (Admin)</h1>
            {isLoading && <p className="text-blue-500">Loading current amount...</p>}
            {error && <p className="text-red-500">{error}</p>} 
            {successMessage && <p className="text-green-500">{successMessage}</p>}

            {!isLoading && !error && currentAmount !== null && (
                <div className="mb-4">
                    <p className="text-lg">Current Payment Amount: <span className="font-semibold">${currentAmount.toFixed(2)}</span></p>
                </div>
            )}

            {!isLoading && !error && (
                <div className="mt-6">
                    <h2 className="text-xl font-semibold mb-3">Set New Payment Amount</h2>
                    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                        <label htmlFor="newAmount" className="block text-gray-700">
                            New Amount:
                        </label>
                        <input
                            type="number"
                            id="newAmount"
                            value={newAmount}
                            onChange={(e) => setNewAmount(e.target.value)}
                            className="shadow appearance-none border rounded py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline flex-grow"
                            step="0.01"
                            min="0.01"
                            disabled={isSaving} // Disable only while saving
                        />
                        <button
                            onClick={handleSaveAmount}
                            disabled={isSaving || parseFloat(newAmount) <= 0 || newAmount === ''} // Disable if saving or amount is invalid/empty
                            className={`bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline ${isSaving || parseFloat(newAmount) <= 0 || newAmount === '' ? 'opacity-50 cursor-not-allowed' : ''}`}
                        >
                            {isSaving ? 'Saving...' : 'Save New Amount'}
                        </button>
                    </div>
                </div>
            )}

        </div>
    );
};

export default PaymentSettings;