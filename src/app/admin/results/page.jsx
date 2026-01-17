'use client';

import { useEffect, useState } from 'react';
import apiClient from '@/lib/api'; 
import Link from 'next/link';
import { useSelector } from 'react-redux';
import {
  selectUserRole,
  selectIsAuthenticated,
  selectIsAuthCheckComplete 
} from '@/lib/features/authSlice';
import { useRouter } from 'next/navigation';

const HomePage = () => {
  const isAuthenticated = useSelector(selectIsAuthenticated); 
  const userRole = useSelector(selectUserRole);
  const isAuthCheckComplete = useSelector(selectIsAuthCheckComplete); 
  const router = useRouter();
  const isAdmin = isAuthCheckComplete && isAuthenticated && userRole === 'admin';

  const [testIds, setTestIds] = useState([]);
  const [loading, setLoading] = useState(true); 

  useEffect(() => {
    if (isAuthCheckComplete) {
      if (!isAdmin) {
        const redirectTimer = setTimeout(() => {
             router.replace('/login?message=Access denied. Admin login required.');
        }, 100); // Small delay
        return () => clearTimeout(redirectTimer); // Cleanup timer
      } else {
        fetchTestIds(); // <-- Call fetch here now that we know the user is admin
      }
    } 
  }, [isAuthCheckComplete, isAdmin, router]); // Dependencies updated to use isAdmin

  const fetchTestIds = async () => {
    setLoading(true); // Start loading state for fetch

    try {
      const response = await apiClient.get('/results/tests');

      setTestIds(response.data);

    } catch (error) {
      console.error('Failed to fetch test IDs:', error);
      
    } finally {
      setLoading(false); 
    }
  };
   if (!isAuthCheckComplete) {
       return <div className="p-4 text-center">Loading authentication status...</div>; // Or null
   }
   if (!isAdmin) {
        return <div className="p-4 text-center text-red-600">Access Denied. Redirecting...</div>; // Or null
    }

  if (loading) {
    return <p className="p-4">Loading test IDs...</p>;
  }

  return (
    <div className="p-4">
      <h1 className="text-2xl font-bold mb-4">Available Test Results</h1>
      {testIds.length === 0 ? (
        <p>No tests found.</p>
      ) : (
        <ul className="space-y-2">
          {testIds.map((testId) => (
            <li key={testId}>
              <Link
                href={`/admin/test-results/${testId}`}
                className="text-blue-600 hover:underline"
              >
                View Results for Test {testId}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default HomePage;