'use client'

import React, { useState, useEffect } from 'react';
import apiClient from '@/lib/api';
import {
    selectUserRole,
    selectIsAuthenticated,
    selectIsAuthCheckComplete
} from '@/lib/features/authSlice';
import { useRouter } from 'next/navigation';
import { useSelector } from 'react-redux';

const AdminPaymentHistory = () => {
    const isAuthenticated = useSelector(selectIsAuthenticated);
    const userRole = useSelector(selectUserRole);
    const isAuthCheckComplete = useSelector(selectIsAuthCheckComplete);
    const router = useRouter();
    const [payments, setPayments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        if (isAuthCheckComplete) {
            if (!isAuthenticated || userRole !== 'admin') {
                router.replace('/login?message=Access denied. Admin login required.');
            } 
        } 
    }, [isAuthCheckComplete, isAuthenticated, userRole, router]);

    useEffect(() => {
        if (isAuthCheckComplete && isAuthenticated && userRole === 'admin') {
            const fetchAllPaymentHistory = async () => {
                setLoading(true);
                setError(null);
                try {
                    const response = await apiClient.get('/admin/payments/history');
                    const fetchedPayments = Array.isArray(response.data) ? response.data : [];
                    const paymentsWithMappedId = fetchedPayments.map(payment => {
                        if (payment._id) {
                            return { ...payment, id: payment._id };
                        }
                        return payment; // Return original, it might cause key warning if id is still missing
                    });

                    const validPayments = paymentsWithMappedId.filter(payment => payment.id != null && payment.id !== '');

                    if (validPayments.length !== paymentsWithMappedId.length) {
                         console.warn(`Filtered out ${paymentsWithMappedId.length - validPayments.length} payment records due to missing/invalid ID.`);
                    }


                    setPayments(validPayments); // Set state with data that has 'id'

                } catch (err) {
                    console.error("Error fetching all payment history:", err);
                    if (err.response && err.response.status === 403) {
                        setError("Permission Denied: You do not have administrator privileges to view this history.");
                    } else {
                        setError(err.response?.data?.detail || err.message || "Could not fetch payment history.");
                    }
                } finally {
                    setLoading(false);
                }
            };
            fetchAllPaymentHistory();
        } else if (isAuthCheckComplete && (!isAuthenticated || userRole !== 'admin')) {
             setLoading(false);
        }
    }, [isAuthCheckComplete, isAuthenticated, userRole]);

    const formatDate = (dateString) => {
        if (!dateString) return 'N/A';
        try {
            const date = new Date(dateString);
            if (isNaN(date.getTime())) {
                return dateString;
            }
            return date.toLocaleDateString('en-US', {
                year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit',
            }) + ' ' + date.toLocaleTimeString('en-US', {
                 hour: '2-digit', minute: '2-digit', second: '2-digit'
            });
        } catch (e) {
            console.error("Error formatting date:", e);
            return dateString;
        }
    };

    if (!isAuthCheckComplete || loading) {
        return <div className="text-center p-10">Loading...</div>;
    }

    if (error) {
        return <div className="text-center p-10 text-red-600">Error: {error}</div>;
    }

    if (isAuthenticated && userRole === 'admin') {
        return (
            <div className="container mx-auto p-4">
                <h1 className="text-2xl font-bold mb-6 text-center">All Payment History (Admin View)</h1>
                {payments.length === 0 ? (
                    <p className="text-center text-gray-500">No payment records found in the system.</p>
                ) : (
                    <div className="overflow-x-auto relative shadow-md sm:rounded-lg">
                        <table className="w-full text-sm text-left text-gray-500 dark:text-gray-400">
                            <thead className="text-xs text-gray-700 uppercase bg-gray-50 dark:bg-gray-700 dark:text-gray-400">
                                <tr>
                                    <th scope="col" className="py-3 px-6">User Name</th><th scope="col" className="py-3 px-6">Date</th><th scope="col" className="py-3 px-6">Amount (NPR)</th><th scope="col" className="py-3 px-6">Status</th><th scope="col" className="py-3 px-6">Transaction Code</th>
                                </tr>
                            </thead>
                            <tbody>
                                {/* Now payment.id should be present and unique because we mapped _id to it */}
                                {payments.map((payment) => (
                                    <tr key={payment.id} className="bg-white border-b dark:bg-gray-800 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600">
                                        <td className="py-4 px-6">{payment.user_name || 'N/A'}</td>
                                        <td className="py-4 px-6">{formatDate(payment.paid_at)}</td>
                                        <td className="py-4 px-6">{payment.total_amount != null ? payment.total_amount.toFixed(2) : 'N/A'}</td>
                                        <td className="py-4 px-6">
                                            <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${payment.status?.toLowerCase() === 'success' || payment.status?.toLowerCase() === 'complete'
                                                    ? 'bg-green-100 text-green-800'
                                                    : 'bg-red-100 text-red-800'}`}>
                                                {payment.status || 'Unknown'}
                                            </span>
                                        </td>
                                        <td className="py-4 px-6 font-mono text-xs">{payment.transaction_code || 'N/A'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        );
    }

     return <div className="text-center p-10 text-red-600">Access Denied.</div>;
};

export default AdminPaymentHistory;
