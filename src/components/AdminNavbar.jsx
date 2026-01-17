'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import axios from 'axios';

const API_BASE_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000';

const AdminNavbar = () => {
  const [currentPath, setCurrentPath] = useState('');
  const [fields, setFields] = useState([]);
  const [isOpen, setIsOpen] = useState(false); 
  const pathname = usePathname(); 
  const [isMounted, setIsMounted] = useState(false);


  useEffect(() => {
    setCurrentPath(pathname); // Use pathname hook result
  }, [pathname]);

  useEffect(() => {
  
    setIsMounted(true);

    const fetchFields = async () => {
      try {
        const response = await axios.get(`${API_BASE_URL}/fields`); // Use API_BASE_URL
        if (Array.isArray(response.data)) {
          setFields(response.data);
        } else {
          setFields([]);
        }
      } catch (error) {
        setFields([]);
      }
    };
    fetchFields();
  }, []); // Empty dependency array means this runs once on mount


  return (
    // Adjusted width for better responsiveness
    <div className="bg-gray-800 text-white w-full md:w-64 md:min-h-screen rounded-2xl md:rounded-none md:sticky md:top-0 z-40">
      {/* Mobile Header/Toggler */}
      <div className="md:hidden p-4 flex justify-between items-center">
        <h2 className="text-xl font-semibold">Admin Panel</h2>
        <button onClick={() => setIsOpen(!isOpen)} className="text-white focus:outline-none">
          {/* Use standard SVG icons */}
          {isOpen ? (
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          ) : (
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16m-7 6h7" />
            </svg>
          )}
        </button>
      </div>

      {/* Navigation Links container */}
      <div className={`${isOpen ? 'block' : 'hidden'} md:block p-4`}>
        {/* Desktop Header */}
        <h2 className="hidden md:block text-xl font-semibold mb-4">Admin Panel</h2>

        {/* Navigation List */}
        <ul>
          <li className="mb-2">
            <Link
              href="/admin/UserCount"
              className={`block p-2 rounded hover:bg-gray-700 ${currentPath === '/admin/UserCount' ? 'bg-gray-700' : ''}`}
            >
              User Count
            </Link>
          </li>
          <li className="mb-2">
            <Link
              href="/admin/paymenthistory"
              className={`block p-2 rounded hover:bg-gray-700 ${currentPath === '/admin/paymenthistory' ? 'bg-gray-700' : ''}`}
            >
              Payment History
            </Link>
          </li>
          <li className="mb-2">
            <Link
              href="/admin/paymentSetting"
              className={`block p-2 rounded hover:bg-gray-700 ${currentPath === '/admin/paymentSetting' ? 'bg-gray-700' : ''}`}
            >
              Payment price
            </Link>
          </li>
          <li className="mb-2">
            <Link
              href="/admin/dashboards"
              className={`block p-2 rounded hover:bg-gray-700 ${currentPath === '/admin/dashboards' ? 'bg-gray-700' : ''}`}
            >
              Dashboard
            </Link>
          </li>
          <li className="mb-2">
            <Link
              href="/admin/code"
              className={`block p-2 rounded hover:bg-gray-700 ${currentPath === '/admin/code' ? 'bg-gray-700' : ''}`}
            >
              Code generate
            </Link>
          </li>
          <li className="mb-2">
            <Link
              href="/admin/upload"
              className={`block p-2 rounded hover:bg-gray-700 ${currentPath === '/admin/upload' ? 'bg-gray-700' : ''}`}
            >
              Upload Books and Questions
            </Link>
          </li>

          {isMounted && fields.map((fieldValue) => ( // Render map only if mounted
            <li key={fieldValue} className="mb-2">
              <Link
                href={`/admin/question/${fieldValue}`}
                className={`block p-2 rounded hover:bg-gray-700 ${currentPath === `/admin/question/${fieldValue}` ? 'bg-gray-700' : ''}`}
              >
                GenerateQuestion ({fieldValue})
              </Link>
            </li>
          ))}
          {!isMounted && (
            null
          )}


          {/* More Static Links - These are fine for SSR */}
          <li className="mb-2">
            <Link
              href="/admin/results"
              className={`block p-2 rounded hover:bg-gray-700 ${currentPath === '/admin/results' ? 'bg-gray-700' : ''}`}
            >
              Results
            </Link>
          </li>
          <li className="mb-2">
            <Link
              href="/admin/paymentfalse"
              className={`block p-2 rounded hover:bg-gray-700 ${currentPath === '/admin/paymentfalse' ? 'bg-gray-700' : ''}`}
            >
              PaymentFalse
            </Link>
          </li>
          <li className="mb-2">
            <Link
              href={'/admin/navitem'}
              className={`block p-2 rounded hover:bg-gray-700 ${currentPath === '/admin/navitem' ? 'bg-gray-700' : ''}`}
            >
              NavToggel
            </Link>
          </li>
          <li className="mb-2">
            <Link
              href={'/admin/BookUpload'}
              className={`block p-2 rounded hover:bg-gray-700 ${currentPath === '/admin/BookUpload' ? 'bg-gray-700' : ''}`}
            >
              BookUpload
            </Link>
          </li>
        </ul>
      </div>
    </div>
  );
};

export default AdminNavbar;