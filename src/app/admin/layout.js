'use client';

import React from 'react';
import AdminNavbar from '@/components/AdminNavbar';

export default function AdminLayout({ children }) {
  return (
    <div className="flex flex-col md:flex-row  min-h-screen bg-white">
      <AdminNavbar />
      <main className="flex-1 p-4 md:ml-0 overflow-auto">
        {children}
      </main>
    </div>
  );
}
