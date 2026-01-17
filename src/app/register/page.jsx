'use client';

import { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  registerUser,
  selectAuthStatus,
  selectAuthError,
  resetAuthStatus,
} from '../../lib/features/authSlice';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function RegisterPage() {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [nationalId, setNationalId] = useState('');
  const role = 'student';

  const [successMessage, setSuccessMessage] = useState('');
  const [clientError, setClientError] = useState('');

  const dispatch = useDispatch();
  const router = useRouter();
  const authStatus = useSelector(selectAuthStatus);
  const authError = useSelector(selectAuthError);

  useEffect(() => {
    dispatch(resetAuthStatus());
    return () => dispatch(resetAuthStatus());
  }, [dispatch]);

  useEffect(() => {
    if (authStatus === 'succeeded') {
      setSuccessMessage('Registration successful! Redirecting to login...');
      setClientError('');
      const timer = setTimeout(() => router.push('/login'), 2000);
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

    if (!username || !email || !password || !phone || !nationalId) {
      setClientError('Please fill in all required fields.');
      return;
    }

    if (!/^\d{10}$/.test(phone)) {
      setClientError('Phone number must be exactly 10 digits.');
      return;
    }

    dispatch(
      registerUser({
        username,
        email,
        password,
        phone_number: phone,
        national_id_card_number: nationalId,
        role,
      })
    );
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100 px-4">
      <div className="w-full max-w-md bg-white shadow-xl rounded-2xl p-8">
        <h1 className="text-3xl font-semibold text-center text-gray-800 mb-6">Create a New Account</h1>
        <form onSubmit={handleSubmit} className="space-y-5">

          <InputField label="Username" id="username" type="text" value={username} setValue={setUsername} />
          <InputField label="Email" id="email" type="email" value={email} setValue={setEmail} />
          <InputField label="Password" id="password" type="password" value={password} setValue={setPassword} />
          <InputField label="Phone Number (10 digits)" id="phone" type="text" value={phone} setValue={setPhone} maxLength="10" pattern="\d{10}" />
          <InputField label="National ID Card Number" id="nationalId" type="text" value={nationalId} setValue={setNationalId} />

          {clientError && <p className="text-red-600 text-sm">{clientError}</p>}
          {authStatus === 'failed' && authError && (
            <p className="text-red-600 text-sm">
              {typeof authError === 'string' ? authError : authError?.detail || 'An error occurred.'}
            </p>
          )}
          {successMessage && <p className="text-green-600 text-sm">{successMessage}</p>}

          <div className="flex items-center justify-between pt-2">
            <button
              type="submit"
              disabled={authStatus === 'loading'}
              className={`w-full py-2 px-4 font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition ${
                authStatus === 'loading' ? 'opacity-50 cursor-not-allowed' : ''
              }`}
            >
              {authStatus === 'loading' ? 'Registering...' : 'Register'}
            </button>
          </div>

          <p className="text-center text-sm text-gray-500 pt-4">
            Already have an account?{' '}
            <Link href="/login" className="text-blue-600 hover:underline font-medium">
              Sign in
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}

function InputField({ label, id, type, value, setValue, ...rest }) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-gray-700 mb-1">
        {label}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        required
        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none transition"
        {...rest}
      />
    </div>
  );
}
