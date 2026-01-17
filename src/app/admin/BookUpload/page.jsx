'use client'
import { useState,useEffect } from 'react';
import { useSelector } from 'react-redux';
import {
  selectUserRole,
  selectIsAuthenticated,
  selectIsAuthCheckComplete
} from '@/lib/features/authSlice';
import { useRouter } from 'next/navigation';
import apiClient from '@/lib/api';

export default function UploadBook() {
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const userRole = useSelector(selectUserRole);
  const isAuthCheckComplete = useSelector(selectIsAuthCheckComplete);
  const router = useRouter();

  const isAdmin = isAuthCheckComplete && isAuthenticated && userRole === 'admin';

  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [file, setFile] = useState(null);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
      if (isAuthCheckComplete) {
          if (!isAuthenticated || userRole !== 'admin') {
              const redirectTimer = setTimeout(() => {
                  router.replace('/login?message=Access denied. Admin login required.');
              }, 100);

              return () => clearTimeout(redirectTimer);
          } else {
          }
      } else {
      }
  }, [isAuthCheckComplete, isAuthenticated, userRole, router]);

  const handleFileChange = (event) => {
    setFile(event.target.files[0]);
    setMessage('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!title || !author || !file) {
      setMessage('Please fill in all fields and select a file.');
      return;
    }

    if (file.type !== 'application/pdf') {
      setMessage('Only PDF files are allowed.');
      return;
    }

      if (!isAdmin) {
          setMessage('Access denied: Administrator privileges required.');
          return;
      }

    setLoading(true);
    setMessage('Uploading...');

    const formData = new FormData();
    formData.append('title', title);
    formData.append('author', author);
    formData.append('file', file);

    try {
      const response = await apiClient.post('/upload/', formData);

      const result = response.data;

      setMessage(`Upload successful! Book ID: ${result.book_id || 'N/A'}`);

      setTitle('');
      setAuthor('');
      setFile(null);
      const fileInput = document.getElementById('fileInput');
      if (fileInput) fileInput.value = '';

    } catch (error) {
      if (error.response) {
          setMessage(`Upload failed: ${error.response.data?.detail || error.response.statusText || 'Server error'}`);
      } else if (error.request) {
          setMessage('An error occurred: No response received from server.');
      } else {
          setMessage(`An error occurred: ${error.message}`);
      }
    } finally {
      setLoading(false);
    }
  };

    if (!isAuthCheckComplete) {
        return <div>Loading authentication status...</div>;
    }

     if (!isAdmin) {
         return <div>Access denied. Redirecting...</div>;
     }

  return (
    <div style={{ padding: '20px' }}>
      <h1>Upload New Book</h1>
      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: '15px' }}>
          <label htmlFor="title" style={{ display: 'block', marginBottom: '5px' }}>Title:</label>
          <input
            type="text"
            id="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            disabled={loading}
            style={{ width: '100%', padding: '8px', boxSizing: 'border-box' }}
          />
        </div>
        <div style={{ marginBottom: '15px' }}>
          <label htmlFor="author" style={{ display: 'block', marginBottom: '5px' }}>Author:</label>
          <input
            type="text"
            id="author"
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            required
            disabled={loading}
            style={{ width: '100%', padding: '8px', boxSizing: 'border-box' }}
          />
        </div>
        <div style={{ marginBottom: '15px' }}>
          <label htmlFor="fileInput" style={{ display: 'block', marginBottom: '5px' }}>PDF File:</label>
          <input
            type="file"
            id="fileInput"
            accept=".pdf"
            onChange={handleFileChange}
            required
            disabled={loading}
            style={{ width: '100%', padding: '8px', boxSizing: 'border-box' }}
          />
        </div>
        <button
          type="submit"
          disabled={loading || !title || !author || !file}
          style={{ padding: '10px 20px', cursor: loading ? 'not-allowed' : 'pointer' }}
        >
          {loading ? 'Uploading...' : 'Upload Book'}
        </button>
      </form>
      {message && <p style={{ marginTop: '15px', color: message.startsWith('Upload failed') || message.startsWith('An error occurred') ? 'red' : 'green' }}>{message}</p>}

       <p style={{ marginTop: '20px' }}>
            <a href="/admin/books">View Uploaded Books (Admin View)</a>
       </p>
    </div>
  );
}