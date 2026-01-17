'use client'
import React, { useState, useEffect } from 'react';
import apiClient from '@/lib/api';
import { useSelector } from 'react-redux';
import { selectIsAuthenticated } from '@/lib/features/authSlice';
import { useRouter } from 'next/navigation'; // To potentially redirect

const PaymentHistory = () => {
    const router = useRouter();
    const isAuthenticated = useSelector(selectIsAuthenticated);
    const [payments, setPayments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        if (!isAuthenticated) {
            setLoading(false); 
            return; 
        }

        const fetchPaymentHistory = async () => {
            setLoading(true);
            setError(null);
            try {
                const response = await apiClient.get('/payments/history');
                setPayments(response.data);
            } catch (err) {
                console.error("Error fetching payment history:", err);
                setError(err.response?.data?.detail || err.message || "Could not fetch payment history.");
            } finally {
                setLoading(false);
            }
        };

        fetchPaymentHistory();

    }, [isAuthenticated, router]); // Dependency array includes isAuthenticated

    const formatDate = (dateString) => {
        if (!dateString) return 'N/A';
        try {
            const date = new Date(dateString);
            return date.toLocaleDateString('en-US', { // Use appropriate locale
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
            });
        } catch (e) {
            console.error("Error formatting date:", e);
            return dateString; // Return original string if formatting fails
        }
    };


    // Conditional Rendering based on state
    if (!isAuthenticated && !loading) {
         return <div className="text-center p-10">Please log in to view your payment history.</div>;
    }

    if (loading) {
        return <div className="text-center p-10">Loading payment history...</div>;
    }

    if (error) {
        return <div className="text-center p-10 text-red-600">Error: {error}</div>;
    }

    return (
        <div className="container mx-auto p-4">
            <h1 className="text-2xl font-bold mb-6 text-center">Your Payment History</h1>
            {payments.length === 0 ? (
                <p className="text-center text-gray-500">You have no payment history yet.</p>
            ) : (
                <div className="overflow-x-auto relative shadow-md sm:rounded-lg">
                    <table className="w-full text-sm text-left text-gray-500 dark:text-gray-400">
                        <thead className="text-xs text-gray-700 uppercase bg-gray-50 dark:bg-gray-700 dark:text-gray-400">
                            <tr>
                                <th scope="col" className="py-3 px-6">Date</th>
                                <th scope="col" className="py-3 px-6">Amount (NPR)</th>
                                <th scope="col" className="py-3 px-6">Status</th>
                                <th scope="col" className="py-3 px-6">Transaction Code</th>
                                {/* <th scope="col" className="py-3 px-6">Transaction UUID</th> */}
                                {/* <th scope="col" className="py-3 px-6">Payment ID</th> */}
                            </tr>
                        </thead>
                        <tbody>
                            {payments.map((payment) => (
                                <tr key={payment.id} className="bg-white border-b dark:bg-gray-800 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600">
                                    <td className="py-4 px-6">{formatDate(payment.paid_at)}</td>
                                    <td className="py-4 px-6">{payment.total_amount.toFixed(2)}</td>
                                    <td className="py-4 px-6">
                                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                                            payment.status.toLowerCase() === 'success' || payment.status.toLowerCase() === 'complete'
                                                ? 'bg-green-100 text-green-800'
                                                : 'bg-red-100 text-red-800' // Or other colors for other statuses
                                        }`}>
                                            {payment.status}
                                        </span>
                                    </td>
                                    <td className="py-4 px-6 font-mono text-xs">{payment.transaction_code}</td>
                                    {/* <td className="py-4 px-6 font-mono text-xs">{payment.transaction_uuid}</td> */}
                                    {/* <td className="py-4 px-6 font-mono text-xs">{payment.id}</td> */}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
};

export default PaymentHistory;