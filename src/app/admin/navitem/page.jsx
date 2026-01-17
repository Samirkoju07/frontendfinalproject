'use client';
import React, { useEffect } from 'react';
import AdminNavItemSettings from '@/components/AdminNavItemSettings';
import { useSelector } from 'react-redux';
import {
    selectUserRole,
    selectIsAuthenticated,
    selectIsAuthCheckComplete 
} from '@/lib/features/authSlice';
import { useRouter } from 'next/navigation';

const AdminNavItemSettingsPage = () => {
    const isAuthenticated = useSelector(selectIsAuthenticated);
    const userRole = useSelector(selectUserRole);
    const isAuthCheckComplete = useSelector(selectIsAuthCheckComplete); 
    const router = useRouter();

    useEffect(() => {
        if (isAuthCheckComplete) {
            if (!isAuthenticated || userRole !== 'admin') {
                router.replace('/login?message=Access denied. Admin login required.');
            } 
        } 
    }, [isAuthCheckComplete, isAuthenticated, userRole, router]); // Dependencies updated


    if (!isAuthCheckComplete) {
        return (
             <div className="flex justify-center items-center h-screen text-xl">
                 Checking administrator access...
             </div>
        );
    }

     if (!isAuthenticated || userRole !== 'admin') {

         return (
             <div className="text-center p-10 text-red-600">
                 Access denied. You do not have administrator privileges.
             </div>
         );
     }

    return (
        <div className="container mx-auto p-4">
            {/* Render the AdminNavItemSettings component now that we know the user is an admin */}
            <AdminNavItemSettings />
        </div>
    );
};

export default AdminNavItemSettingsPage;