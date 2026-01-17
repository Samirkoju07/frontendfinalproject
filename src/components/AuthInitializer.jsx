'use client';

import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { checkAuthStatus, selectIsAuthCheckComplete } from '@/lib/features/authSlice';
export default function AuthInitializer({ children }) {
    const dispatch = useDispatch();
    const isAuthCheckComplete = useSelector(selectIsAuthCheckComplete);

    useEffect(() => {
        if (!isAuthCheckComplete) {
             dispatch(checkAuthStatus());
        }
    }, [dispatch, isAuthCheckComplete]); // Depend on dispatch and the check completion status

    return <>{children}</>;
}
