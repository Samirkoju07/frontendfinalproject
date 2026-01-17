// pages/books.js
'use client' // Necessary for using hooks like useState and useEffect

import { useEffect, useState } from 'react';

export default function BooksList() {
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [downloadingId, setDownloadingId] = useState(null);
  const [previewBook, setPreviewBook] = useState(null); 
  const [previewUrl, setPreviewUrl] = useState(null);   // Stores the temporary URL for the PDF blob
  const [fetchingPreviewId, setFetchingPreviewId] = useState(null); // Tracks the ID of the book whose preview is being fetched

  // *** IMPORTANT: Replace with the actual URL of your backend FastAPI application ***
  const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL

  // --- Fetch List of Books ---
  useEffect(() => {
    async function fetchBooks() {
      try {
        const response = await fetch(`${backendUrl}/books/`);
        if (!response.ok) {
          throw new Error(`Error: ${response.status} ${response.statusText}`);
        }
        const data = await response.json();
        setBooks(data);
      } catch (err) {
        setError(err.message);
        console.error('Failed to fetch books list:', err);
      } finally {
        setLoading(false);
      }
    }

    fetchBooks();
  }, []); // Empty dependency array means this runs once on mount

  // --- Handle Download ---
  const handleDownload = async (book) => {
    setDownloadingId(book.id); // Indicate which book is being downloaded
    try {
      // Fetch the PDF data from the backend
      const response = await fetch(`${backendUrl}/books/${book.id}/`);
      if (!response.ok) {
        throw new Error(`Error: ${response.status} ${response.statusText}`);
      }

      // Get the response as a Blob (binary data)
      const blob = await response.blob();

      // Create a temporary URL for the blob
      const url = window.URL.createObjectURL(blob);

      // Create a temporary link element
      const link = document.createElement('a');
      link.href = url;
      // Use the filename from metadata, fall back to a default
      link.setAttribute('download', book.filename || `${book.title || 'download'}.pdf`);

      // Append the link to the body and trigger the download
      document.body.appendChild(link);
      link.click();

      // Clean up by removing the link and revoking the temporary URL
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url); // Revoke the URL after the download starts

    } catch (err) {
      alert(`Failed to download book "${book.title}": ${err.message}`);
    } finally {
        setDownloadingId(null); // Reset downloading state
    }
  };

  // --- Handle Preview ---
  const handlePreview = async (book) => {
    setFetchingPreviewId(book.id); // Indicate which book's preview is being fetched
    setPreviewBook(book); // Set book being previewed
    setPreviewUrl(null); // Clear previous URL

    try {
      // Fetch the PDF data from the backend
      const response = await fetch(`${backendUrl}/books/${book.id}/`);
      if (!response.ok) {
        throw new Error(`Error: ${response.status} ${response.statusText}`);
      }

      // Get the response as a Blob (binary data)
      const blob = await response.blob();

      // Create a temporary URL for the blob
      const url = window.URL.createObjectURL(blob);

      setPreviewUrl(url); // Store the temporary URL

    } catch (err) {
      alert(`Failed to load book preview "${book.title}": ${err.message}`);
      closePreview(); // Clean up state on error
    } finally {
      setFetchingPreviewId(null); // Reset fetching state
    }
  };

  // --- Close Preview ---
  const closePreview = () => {
    // Revoke the temporary URL to free up memory
    if (previewUrl) {
      window.URL.revokeObjectURL(previewUrl);
    }
    setPreviewBook(null);
    setPreviewUrl(null);
    setFetchingPreviewId(null); // Also reset fetching state
  };

  // --- Render ---
  if (loading) return <p style={{ padding: '20px' }}>Loading books...</p>;
  if (error) return <p style={{ padding: '20px', color: 'red' }}>Error loading books: {error}</p>;
  if (books.length === 0) return (
    <div style={{ padding: '20px' }}>
      <p>No books available.</p>
    </div>
  );

  return (
    <div style={{ padding: '20px' }}>
      <h1>Available Books</h1>
      <ul style={{ listStyle: 'none', padding: 0 }}>
        {books.map(book => (
          <li key={book.id} style={{ border: '1px solid #ccc', padding: '10px', marginBottom: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ marginRight: '10px', flexGrow: 1 }}>
                <strong>{book.title}</strong> by {book.author}
            </div>
            <div style={{ display: 'flex', gap: '10px' }}> {/* Use flexbox to space buttons */}
                {/* Preview Button */}
                <button
                    onClick={() => handlePreview(book)}
                    disabled={!!fetchingPreviewId || !!downloadingId} // Disable if fetching preview or downloading any book
                    style={{ padding: '5px 10px', cursor: (!!fetchingPreviewId || !!downloadingId) ? 'not-allowed' : 'pointer' }}
                >
                    {fetchingPreviewId === book.id ? 'Loading Preview...' : 'Preview PDF'}
                </button>

                {/* Download Button */}
                <button
                    onClick={() => handleDownload(book)}
                    disabled={!!downloadingId || !!fetchingPreviewId} // Disable if downloading or fetching preview any book
                    style={{ padding: '5px 10px', cursor: (!!downloadingId || !!fetchingPreviewId) ? 'not-allowed' : 'pointer' }}
                >
                    {downloadingId === book.id ? 'Downloading...' : 'Download PDF'}
                </button>
            </div>
          </li>
        ))}
      </ul>

      {/* Preview Area */}
      {previewBook && (
        <div style={{ marginTop: '20px', border: '1px solid #ccc', padding: '20px' }}>
          <h2>Preview: {previewBook.title}</h2>
          {fetchingPreviewId === previewBook.id ? ( // Check loading specifically for the current preview
            <p>Loading PDF...</p>
          ) : previewUrl ? (
            // Use iframe to embed the PDF viewer
            <iframe
              src={previewUrl}
              type="application/pdf"
              width="100%"
              height="600px" // Adjust height as needed
              title={`Preview of ${previewBook.title}`}
              style={{ border: 'none' }}
            >
              {/* Fallback content for browsers that don't support iframes/embedded PDFs */}
              <p>Your browser does not support embedded PDF viewing. Please use the "Download PDF" button instead.</p>
            </iframe>
          ) : (
             <p>Could not load PDF preview.</p> // Fallback if URL is null after fetching
          )}
          <button onClick={closePreview} style={{ marginTop: '10px', padding: '5px 10px' }}>Close Preview</button>
        </div>
      )}

      {/* Removed link to upload page as requested */}
      {/* <p style={{ marginTop: '20px' }}>
         <a href="/upload">Upload New Book</a>
      </p> */}
    </div>
  );
}