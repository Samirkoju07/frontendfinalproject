'use client';

import { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { registerUseradmin, selectAuthStatus, selectAuthError, resetAuthStatus } from '@/lib/features/authSlice';
import { useRouter } from 'next/navigation';
import {
    selectUserRole,
    selectIsAuthenticated,
    selectIsAuthCheckComplete // 
} from '@/lib/features/authSlice';
import Link from 'next/link';

export default function RegisterPage() {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState(''); 
  const [nationalId, setNationalId] = useState(''); 
  const [role, setRole] = useState('student');
  const [successMessage, setSuccessMessage] = useState('');
  const [clientError, setClientError] = useState('');
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const userRole = useSelector(selectUserRole);
  const isAuthCheckComplete = useSelector(selectIsAuthCheckComplete); 

  const dispatch = useDispatch();
  const router = useRouter();
  const authStatus = useSelector(selectAuthStatus);
  const authError = useSelector(selectAuthError); // Backend errors
  useEffect(() => {
          if (isAuthCheckComplete) {
              console.log("AdminNavItemSettingsPage useEffect: Auth check complete. Checking role...");
              if (!isAuthenticated || userRole !== 'admin') {
                  router.replace('/login?message=Access denied. Admin login required.');
              } 
          } 
      }, [isAuthCheckComplete, isAuthenticated, userRole, router]);

  useEffect(() => {
    dispatch(resetAuthStatus()); 
    return () => {
        dispatch(resetAuthStatus()); 
    }
  }, [dispatch]);

   useEffect(() => {
    if (authStatus === 'succeeded') {
      setSuccessMessage('Registration successful! Redirecting to login...');
      setClientError(''); 
      const timer = setTimeout(() => {
          router.push('/login');
      }, 2000); 
      return () => clearTimeout(timer);
    } else if (authStatus === 'failed') {
      setSuccessMessage(''); 
      setClientError('');
    }
  }, [authStatus, router]);


  const handleSubmit = (e) => {
    e.preventDefault();
    setSuccessMessage(''); 
    setClientError(''); 

    if (!username || !email || !password || !phone || !nationalId || !role) {
       setClientError("Please fill in all required fields.");
       return;
    }

    if (!/^\d{10}$/.test(phone)) {
        setClientError("Phone number must be exactly 10 digits.");
        return;
    }

    dispatch(registerUseradmin({
       username,
       email,
       password,
       phone_number: phone, 
       national_id_card_number: nationalId, 
       role
    }));
  };

  return (
    <div className="max-w-md mx-auto mt-10">
      <form onSubmit={handleSubmit} className="card">
         <h1 className="text-2xl font-bold mb-6 text-center">Register New Account</h1>
        <div className="mb-4">
          <label className="form-label" htmlFor="username">Username</label>
          <input className="form-input" id="username" type="text" value={username} onChange={(e) => setUsername(e.target.value)} required />
        </div>
        <div className="mb-4">
          <label className="form-label" htmlFor="email">Email</label>
          <input className="form-input" id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div className="mb-4">
          <label className="form-label" htmlFor="password">Password</label>
          <input className="form-input" id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </div>

        {/* New Phone Number Field */}
        <div className="mb-4">
          <label className="form-label" htmlFor="phone">Phone Number (10 digits)</label>
          <input
            className="form-input"
            id="phone"
            type="text" // Use text type for easier pattern validation
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            required
            maxLength="10" // Limit input length
            pattern="\d{10}" // HTML5 pattern for browser validation (fallback)
            title="Phone number must be exactly 10 digits" // Tooltip for pattern
          />
        </div>

        {/* New National ID Card Number Field */}
        <div className="mb-4">
          <label className="form-label" htmlFor="nationalId">National ID Card Number</label>
          <input
            className="form-input"
            id="nationalId"
            type="text"
            value={nationalId}
            onChange={(e) => setNationalId(e.target.value)}
            required
          />
        </div>

         <div className="mb-6">
          <label className="form-label" htmlFor="role">Register as:</label>
          <select className="form-select" id="role" value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="student">Student</option>
            <option value="admin">Admin</option>
          </select>
        </div>

        {/* Display Client-side or Backend Errors */}
         {clientError && (
          <p className="error-message mb-4">{clientError}</p>
        )}
        {authStatus === 'failed' && authError && (
          <p className="error-message mb-4">{authError}</p>
        )}
        {successMessage && (
              <p className="success-message mb-4">{successMessage}</p>
        )}

        <div className="flex items-center justify-between">
          <button className={`btn btn-primary ${authStatus === 'loading' ? 'btn-disabled' : ''}`} type="submit" disabled={authStatus === 'loading'}>
            {authStatus === 'loading' ? 'Registering...' : 'Register'}
          </button>
          <Link href="/login" className="inline-block align-baseline font-bold text-sm text-blue-500 hover:text-blue-800">
            Already have an account?
          </Link>
        </div>
      </form>
    </div>
  );
}