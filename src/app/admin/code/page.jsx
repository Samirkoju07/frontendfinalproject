'use client';

import { useState, useEffect } from 'react';
import apiClient from '@/lib/api';
import { useSelector } from 'react-redux';
import {
  selectUserRole,
  selectIsAuthenticated,
  selectIsAuthCheckComplete
} from '@/lib/features/authSlice';
import { useRouter } from 'next/navigation';

export default function Admin() {
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const userRole = useSelector(selectUserRole);
  const isAuthCheckComplete = useSelector(selectIsAuthCheckComplete);
  const router = useRouter();

  const isAdmin = isAuthCheckComplete && isAuthenticated && userRole === 'admin';

  const [newCode, setNewCode] = useState('');
  const [message, setMessage] = useState('');
  const [isLoadingSetCode, setIsLoadingSetCode] = useState(false);


  useEffect(() => {
    if (isAuthCheckComplete) {
      if (!isAdmin) {
        const redirectTimer = setTimeout(() => {
          router.replace('/login?message=Access denied. Admin login required.');
        }, 100);

        return () => clearTimeout(redirectTimer);
      } 
    } 
  }, [isAuthCheckComplete, isAdmin, router]);


  const handleSetCode = async (e) => {
    e.preventDefault();

    if (!isAdmin) {
        setMessage('Access denied: Administrator privileges required.');
        return;
    }

    if (!newCode) {
        setMessage('Please enter a code.');
        return;
    }

    setIsLoadingSetCode(true);
    setMessage('Setting code...');

    try {
      const response = await apiClient.post('/admin/set-code', {
        code: newCode,
      });

      setMessage(response.data?.message || 'Access code updated successfully!');
      setNewCode('');

    } catch (err) {
      if (err.response) {
          setMessage(`Failed to update code: ${err.response.data?.detail || err.response.statusText || 'Server error'}`);
      } else if (err.request) {
          setMessage('An error occurred: No response received from server.');
      } else {
          setMessage(`An error occurred: ${err.message}`);
      }
    } finally {
      setIsLoadingSetCode(false);
    }
  };

  if (!isAuthCheckComplete) {
      return <div className="text-center p-10">Loading authentication status...</div>;
  }

   if (!isAdmin) {
       return <div className="text-center p-10 text-red-600">Access Denied. Redirecting...</div>;
   }

  return (
    <div style={{ padding: "20px" }}>
      <h1>Admin - Set Access Code</h1>
      <form onSubmit={handleSetCode}>
        <div style={{ marginBottom: '15px' }}>
          <label htmlFor="accessCodeInput" style={{ display: 'block', marginBottom: '5px' }}>Access Code:</label>
          <input
            type="text"
            id="accessCodeInput"
            value={newCode}
            onChange={(e) => setNewCode(e.target.value)}
            placeholder="New Access Code"
            required
            disabled={isLoadingSetCode}
            style={{ width: '100%', padding: '8px', boxSizing: 'border-box' }}
          />
        </div>
        <button
            type="submit"
            disabled={isLoadingSetCode || !newCode}
            style={{ padding: '10px 20px', cursor: isLoadingSetCode ? 'not-allowed' : 'pointer' }}
        >
          {isLoadingSetCode ? 'Setting Code...' : 'Set Code'}
        </button>
      </form>
      {message && <p style={{ marginTop: '15px', color: message.startsWith('Failed') || message.startsWith('An error occurred') ? 'red' : 'green' }}>{message}</p>}
    </div>
  );
}