'use client';

import Link from 'next/link';
import { useSelector, useDispatch } from 'react-redux';
import { selectIsAuthenticated, selectUser, logoutUser, selectUserHasPaid } from '@/lib/features/authSlice';
import { useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import apiClient from '@/lib/api';


export default function Navbar() {
    const isAuthenticated = useSelector(selectIsAuthenticated);
    const user = useSelector(selectUser);
    const hasPaid = useSelector(selectUserHasPaid);
    const dispatch = useDispatch();
    const router = useRouter();
    const [menuOpen, setMenuOpen] = useState(false);
    const [navConfig, setNavConfig] = useState({
        show_new_nav_item: false,
        selected_nav_field: null
    });
    const [loadingSetting, setLoadingSetting] = useState(true);
    const [settingError, setSettingError] = useState(null);

    const [isMounted, setIsMounted] = useState(false);

    useEffect(() => {
        setIsMounted(true);

        const fetchNavConfig = async () => {
            setLoadingSetting(true);
            setSettingError(null);
            try {
                const response = await apiClient.get('/settings/navbar-config');
                setNavConfig(response.data);
            } catch (err) {
                setSettingError("Could not fetch navigation settings.");
                setNavConfig({ show_new_nav_item: false, selected_nav_field: null });
            } finally {
                setLoadingSetting(false);
            }
        };

        fetchNavConfig();

    }, []);

    const handleLogout = async () => {
        try {
            await apiClient.post('/users/logout');
            dispatch(logoutUser());

            router.push('/login');

        } catch (error) {
            dispatch(logoutUser());

            router.push('/login');
        }
    };

    const isAdmin = isAuthenticated && user?.role === 'admin';

    const newNavItemText = navConfig.selected_nav_field
        ? `Exam Available (${navConfig.selected_nav_field})`
        : 'Exam Available';


    return (
        <div>
            <nav className="flex flex-wrap items-center justify-between p-4 bg-white shadow-lg sticky top-0 z-50">
                <div className="text-xl font-bold text-blue-700">UniMockPrep</div>
                <div className="md:hidden">
                    <button onClick={() => setMenuOpen(!menuOpen)} className="focus:outline-none">
                        <svg className="w-6 h-6 text-blue-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
                        </svg>
                    </button>
                </div>

                {!isMounted && <div className="hidden md:flex md:items-center md:space-x-6"></div>} {/* Render an empty div to match structure */}
                {isMounted && (
                    <div className="hidden md:flex md:items-center md:space-x-6">
                        <Link href="/" className="hover:text-blue-500 transition">Home</Link>
                        <Link href="/#mocktests" className="hover:text-blue-500 transition">Browse Tests</Link>
                        <Link href="/exam-notice" className="hover:text-blue-500 transition">Exam Notice</Link>
                        <Link href="/#aboutuniversity" className="hover:text-blue-500 transition">About University</Link>
                        <Link href="/#pricing" className="hover:text-blue-500 transition">Pricing</Link>
                        <Link href='/BookUploadView' className="hover:text-blue-500 transition">Books</Link>

                        {isAuthenticated && user?.role === 'student' && (
                            <Link href="/exams" className="hover:text-blue-500 transition">Exams</Link>
                        )}
                        {isAdmin && (
                            <Link href="/admin/dashboards" className="hover:text-blue-500 transition">Dashboard</Link>
                        )}

                        {!loadingSetting && navConfig.show_new_nav_item && navConfig.selected_nav_field && (
                            <Link href="/payment" className="hover:text-blue-500 transition font-semibold text-purple-600">
                                {newNavItemText}
                            </Link>
                        )}

                        {isAuthenticated && hasPaid && (
                            <Link href="/TestPage" className="hover:text-blue-500 transition font-semibold text-green-600">Test</Link>
                        )}
                        {isAuthenticated && user?.role === 'student' && !hasPaid && (
                            <Link href="/payment" className="hover:text-blue-500 transition text-orange-600">Complete Payment</Link>
                        )}

                    </div>
                )}

                {!isMounted && <div className="hidden md:flex items-center space-x-4"></div>}
                {isMounted && (
                    <div className="hidden md:flex items-center space-x-4">
                        {isAuthenticated ? (
                            <>
                                <span className="text-sm text-gray-600">
                                    Welcome, {user?.username || 'User'}!
                                </span>
                                <button
                                    onClick={handleLogout} // Use the async handler
                                    className="bg-red-600 hover:bg-red-700 text-white py-1 px-3 rounded text-sm"
                                >
                                    Logout
                                </button>
                            </>
                        ) : (
                            <>
                                <Link href="/login" className="hover:text-blue-500 transition">Login</Link>
                                <Link href="/register" className="bg-blue-600 hover:bg-blue-700 text-white py-1 px-3 rounded text-sm transition">Register</Link>
                            </>
                        )}
                    </div>
                )}
            </nav>

            {isMounted && menuOpen && (
                <div className="md:hidden bg-white shadow-lg p-4 space-y-3">
                    <Link href="/" className="block text-blue-700 hover:bg-gray-100 p-2 rounded" onClick={() => setMenuOpen(false)}>Home</Link>
                    <Link href="/#mocktests" className="block text-blue-700 hover:bg-gray-100 p-2 rounded" onClick={() => setMenuOpen(false)}>Browse Tests</Link>
                    <Link href="/exam-notice" className="block text-blue-700 hover:bg-gray-100 p-2 rounded" onClick={() => setMenuOpen(false)}>Exam Notice</Link>
                    <Link href="/#aboutuniversity" className="block text-blue-700 hover:bg-gray-100 p-2 rounded" onClick={() => setMenuOpen(false)}>About University</Link>
                    <Link href="/#pricing" className="block text-blue-700 hover:bg-gray-100 p-2 rounded" onClick={() => setMenuOpen(false)}>Pricing</Link>
                    <Link href='/BookUploadView' className="block text-blue-700 hover:bg-gray-100 p-2 rounded" onClick={() => setMenuOpen(false)}>Books</Link>
                    {isAuthenticated && user?.role === 'student' && (
                        <Link href="/exams" className="block text-blue-700 hover:bg-gray-100 p-2 rounded" onClick={() => setMenuOpen(false)}>Exams</Link>
                    )}
                    {isAdmin && (
                        <Link href="/admin/dashboards" className="block text-blue-700 hover:bg-gray-100 p-2 rounded" onClick={() => setMenuOpen(false)}>Dashboard</Link>
                    )}

                    {!loadingSetting && navConfig.show_new_nav_item && navConfig.selected_nav_field && (
                        <Link href="/payment" className="block text-purple-600 hover:bg-gray-100 p-2 rounded font-semibold" onClick={() => setMenuOpen(false)}>
                            {newNavItemText}
                        </Link>
                    )}

                    {isAuthenticated && hasPaid && (
                        <Link href="/dash" className="block text-green-600 hover:bg-gray-100 p-2 rounded font-semibold" onClick={() => setMenuOpen(false)}>Test</Link>
                    )}
                    {isAuthenticated && user?.role === 'student' && !hasPaid && (
                        <Link href="/payment" className="block text-orange-600 hover:bg-gray-100 p-2 rounded" onClick={() => setMenuOpen(false)}>Complete Payment</Link>
                    )}

                    <hr className="my-2" />
                    {!isAuthenticated ? (
                        <>
                            <Link href="/login" className="block text-blue-700 hover:bg-gray-100 p-2 rounded" onClick={() => setMenuOpen(false)}>Login</Link>
                            <Link href="/register" className="block text-blue-700 hover:bg-gray-100 p-2 rounded" onClick={() => setMenuOpen(false)}>Register</Link>
                        </>
                    ) : (
                        <>
                            <span className="block text-sm text-gray-600 p-2">
                                Welcome, {user?.username || 'User'}!
                            </span>
                            <button
                                onClick={() => { handleLogout(); setMenuOpen(false); }}
                                className="w-full text-left text-red-600 hover:bg-gray-100 p-2 rounded"
                            >
                                Logout
                            </button>
                        </>
                    )}
                </div>
            )}
            {settingError && isMounted && (
                <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-2 rounded relative text-sm mt-1" role="alert">
                    {settingError}
                </div>
            )}
        </div>
    );
}