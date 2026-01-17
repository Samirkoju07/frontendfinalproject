// app/components/ProtectedRoute.js
'use client';

import { useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useRouter } from 'next/navigation';
import { selectIsAuthenticated } from '@/lib/features/authSlice';

export default function useAuthProtection(roleRequired = null) {
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const router = useRouter();

  useEffect(() => {
    if (!isAuthenticated) {
      router.replace('/login'); 
    }

  }, [isAuthenticated, router, roleRequired]); 

  return { isAuthenticated }; 
}

