'use client';

import { useSelector } from 'react-redux';
import {
    selectIsAuthenticated,
    selectUser,
    selectIsAuthCheckComplete 
} from '@/lib/features/authSlice';
import Link from 'next/link';

export default function HomePage() { 
    const isAuthenticated = useSelector(selectIsAuthenticated);
    const user = useSelector(selectUser);
    const isAuthCheckComplete = useSelector(selectIsAuthCheckComplete);

    if (!isAuthCheckComplete) {
        return (
             <div className="flex justify-center items-center h-screen text-xl">
                 Loading user session...
             </div>
        );
    }

    return (
        <div className="max-w-4xl mx-auto">
            <h1 className="text-4xl font-bold mb-6 text-center">Welcome to the Online Exam Platform</h1>

            {isAuthenticated ? (
                <div className="bg-white p-8 rounded-lg shadow-md">
                    {/* Use optional chaining for user properties */}
                    <h2 className="text-2xl font-semibold mb-4">Hello, {user?.username || 'User'}!</h2>
                    <p className="text-lg mb-6">What would you like to do today?</p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {user?.role === 'student' && (
                            <>
                                <Link
                                    href="/exams"
                                    className="bg-blue-600 hover:bg-blue-700 text-white py-3 px-6 rounded-lg text-center transition duration-200"
                                >
                                    Take an Exam
                                </Link>
                                <Link
                                    href="/student/results"
                                    className="bg-green-600 hover:bg-green-700 text-white py-3 px-6 rounded-lg text-center transition duration-200"
                                >
                                    View My Results
                                </Link>
                            </>
                        )}

                        {user?.role === 'admin' && (
                            <>
                                <Link
                                    href="/admin/dashboard"
                                    className="bg-purple-600 hover:bg-purple-700 text-white py-3 px-6 rounded-lg text-center transition duration-200"
                                >
                                    Admin Dashboard
                                </Link>
                                <Link
                                    href="/admin/exams/create"
                                    className="bg-indigo-600 hover:bg-indigo-700 text-white py-3 px-6 rounded-lg text-center transition duration-200"
                                >
                                    Create New Exam
                                </Link>
                            </>
                        )}
                    </div>
                </div>
            ) : (
                 // This block only renders if !isAuthenticated AND isAuthCheckComplete is true
                <div className="bg-white p-8 rounded-lg shadow-md text-center">
                    <p className="text-lg mb-6">
                        Please{' '}
                        <Link href="/login" className="text-blue-600 hover:underline font-medium">
                            log in
                        </Link>{' '}
                        or{' '}
                        <Link href="/register" className="text-blue-600 hover:underline font-medium">
                            register
                        </Link>{' '}
                        to access the exam platform.
                    </p>
                    <div className="flex justify-center space-x-4">
                        <Link
                            href="/login"
                            className="bg-blue-600 hover:bg-blue-700 text-white py-2 px-6 rounded transition duration-200"
                        >
                            Login
                        </Link>
                        <Link
                            href="/register"
                            className="bg-gray-600 hover:bg-gray-700 text-white py-2 px-6 rounded transition duration-200"
                        >
                            Register
                        </Link>
                    </div>
                </div>
            )}
        </div>
    );
}