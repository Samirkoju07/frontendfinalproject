'use client';

import { useState, useEffect } from 'react'; 
import apiClient from '@/lib/api'; 
import { selectUserRole, selectIsAuthenticated } from '@/lib/features/authSlice'; 
import { useRouter } from 'next/navigation'; 
import { useSelector } from 'react-redux'; 

const AdminDashboardPage = () => {
    const [loadingBulkPaid, setLoadingBulkPaid] = useState(false);
    const [loadingBulkUnpaid, setLoadingBulkUnpaid] = useState(false);
    const [message, setMessage] = useState(null);
    const [error, setError] = useState(null);
    const isAuthenticated = useSelector(selectIsAuthenticated);
    const userRole = useSelector(selectUserRole);

    const router = useRouter(); 
    const [isMounted, setIsMounted] = useState(false);


    useEffect(() => {
        setIsMounted(true);
        if (!isAuthenticated || userRole !== 'admin') {
            router.push('/login?message=Access denied. Admin login required.'); 
        }
    }, [isAuthenticated, userRole, router]);

    const handleSetAllPaid = async () => {
        if (!window.confirm('Are you sure you want to mark ALL students as PAID?')) return; 
        setLoadingBulkPaid(true);
        setMessage(null);
        setError(null);
        try {
            const response = await apiClient.post('/admin/students/set-all-paid');
            setMessage(response.data.message);
        } catch (err) {
            setError(err.response?.data?.detail || err.message || 'Failed to set all students as paid.');
        } finally {
            setLoadingBulkPaid(false);
        }
    };

    const handleSetAllUnpaid = async () => {
        if (!window.confirm('Are you sure you want to mark ALL students as UNPAID?')) return; // window is client-side API, safe in handler
        setLoadingBulkUnpaid(true);
        setMessage(null);
        setError(null);
        try {
            const response = await apiClient.post('/admin/students/set-all-unpaid');
            setMessage(response.data.message);
        } catch (err) {
            setError(err.response?.data?.detail || err.message || 'Failed to set all students as unpaid.');
        } finally {
            setLoadingBulkUnpaid(false);
        }
    };

    if (!isMounted) {
        return <div className="text-center p-10">Loading access...</div>;
    }

    return (
        <div className="container mx-auto p-6">
            <h1 className="text-2xl font-bold mb-6">Admin Dashboard</h1>

            <div className="mt-8 p-6 bg-gray-100 rounded shadow-md">
                <h2 className="text-xl font-semibold mb-4">Bulk Student Payment Status Update</h2>
                {message && <div className="mb-4 text-green-600 font-semibold">{message}</div>}
                {error && <div className="mb-4 text-red-600 font-semibold">Error: {error}</div>}

                <div className="flex space-x-4">
                    <button
                        onClick={handleSetAllPaid} 
                        className="bg-green-500 hover:bg-green-600 text-white py-2 px-4 rounded disabled:opacity-50"
                        disabled={loadingBulkPaid || loadingBulkUnpaid}
                    >
                        {loadingBulkPaid ? 'Setting All Paid...' : 'Set All Students Paid'}
                    </button>

                    <button
                        onClick={handleSetAllUnpaid} 
                        className="bg-red-500 hover:bg-red-600 text-white py-2 px-4 rounded disabled:opacity-50"
                        disabled={loadingBulkUnpaid || loadingBulkPaid}
                    >
                        {loadingBulkUnpaid ? 'Setting All Unpaid...' : 'Set All Students Unpaid'}
                    </button>
                </div>
                <p className="mt-4 text-sm text-gray-600">
                    These actions will affect all users with the <code>'student'</code> role.
                </p>
            </div>
        </div>
    );
};

export default AdminDashboardPage;