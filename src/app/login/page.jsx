'use client';

import { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  loginUser,
  selectAuthStatus,
  selectAuthError,
  selectIsAuthenticated,
  resetAuthStatus,
  selectUserRole,
  selectIsAuthCheckComplete
} from '@/lib/features/authSlice';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const dispatch = useDispatch();
  const router = useRouter();

  const authStatus = useSelector(selectAuthStatus);
  const authError = useSelector(selectAuthError);
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const userRole = useSelector(selectUserRole);
  const isAuthCheckComplete = useSelector(selectIsAuthCheckComplete);

  const [isMounted, setIsMounted] = useState(false);
  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (isMounted && isAuthCheckComplete && isAuthenticated) {
      if (userRole === 'student') {
        router.push('/');
      } else if (userRole === 'admin') {
        router.push('/admin/dashboards');
      } else {
        router.push('/');
      }
    }
  }, [isMounted, isAuthCheckComplete, isAuthenticated, router, userRole]);

  useEffect(() => {
    dispatch(resetAuthStatus());
    return () => {
      dispatch(resetAuthStatus());
    };
  }, [dispatch]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!email || !password) return;
    dispatch(loginUser({ email, password }));
  };

  if (isMounted && !isAuthCheckComplete) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-gray-600 text-lg animate-pulse">Checking authentication status...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100 px-4">
      <div className="w-full max-w-md bg-white shadow-xl rounded-2xl p-8">
        <h1 className="text-3xl font-semibold text-center text-gray-800 mb-6">Sign in to your account</h1>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700">
              Email address
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="mt-1 w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none transition"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-700">
              Password
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="mt-1 w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none transition"
            />
          </div>

          {authStatus === 'failed' && authError && (
            <p className="text-red-600 text-sm">
              {typeof authError === 'string' ? authError : authError?.detail || 'An unknown error occurred.'}
            </p>
          )}

          {authStatus === 'succeeded' && isAuthenticated && (
            <p className="text-green-600 text-sm">Login successful, redirecting...</p>
          )}

          <div className="flex items-center justify-between">
            <button
              type="submit"
              disabled={authStatus === 'loading'}
              className={`w-full py-2 px-4 font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition ${
                authStatus === 'loading' ? 'opacity-50 cursor-not-allowed' : ''
              }`}
            >
              {authStatus === 'loading' ? 'Logging In...' : 'Sign In'}
            </button>
          </div>

          <p className="text-center text-sm text-gray-500">
            Don't have an account?{' '}
            <Link href="/register" className="text-blue-600 hover:underline font-medium">
              Create one
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
