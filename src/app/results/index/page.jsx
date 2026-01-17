// pages/results/index.js
'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useSelector } from 'react-redux'; // Import useSelector
// Import selectors for user info and role from your auth slice
import { selectUserId, selectUserName, selectIsAuthenticated, selectUserRole } from '@/lib/features/authSlice'; // Adjust path as needed

// Import the apiClient instance
import apiClient from '@/lib/api';


export default function MyResultsPage() {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const router = useRouter();

  // Get user info and role from Redux state using selectors
  const userId = useSelector(selectUserId);
  const userName = useSelector(selectUserName);
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const userRole = useSelector(selectUserRole); // Assuming you have a selector for role


  useEffect(() => {
    // Check if user is authenticated AND we have their ID before fetching results
    if (!isAuthenticated || !userId) {
      setLoading(false); // Stop loading state if not authenticated
      setError("User information missing. Please log in to view results.");
      return; // Stop effect execution
    }

    async function loadMyResults() {
      setLoading(true);
      setError(null); // Clear previous errors
      try {
        const response = await apiClient.get('/results/me', {
            params: { student_id: userId }
        });

        const data = response.data; 

        // Assuming the received data is an array of TestResult objects
        if (Array.isArray(data)) {
             setResults(data);
        } else {
            setError("Received invalid data format for results.");
        }


      } catch (err) {
        setError(err.response?.data?.detail || err.message || 'Failed to load test results.');
      } finally {
        setLoading(false);
      }
    }

    loadMyResults(); 
  }, [isAuthenticated, userId, router]); 

  const formatSubmissionTime = (isoString) => {
      if (!isoString) return 'N/A';
      const date = new Date(isoString);
      if (isNaN(date.getTime())) return 'Invalid Date'; 
      return date.toLocaleString();
  };

  if (loading) return <p>Loading your results...</p>;
   if (!isAuthenticated || !userId) return <p style={{ color: 'red' }}>{error || "Access Denied: Please log in."}</p>;


  // If authenticated and not loading, show results
  return (
    <div>
      <h1>My Test Results {userName ? `for ${userName}` : ''}</h1>

      {/* Basic Frontend Role Check for Admin Link */}
      {userRole === 'admin' && (
          <p>Admin View: <Link href="/results/admin"><button>View All Results</button></Link></p>
      )}

      {error && <p style={{ color: 'red' }}>{error}</p>} {/* Display other potential errors after loading */}


      {results.length === 0 && <p>You have not completed any tests yet.</p>}

      <ul>
        {results.map((result) => (
          <li key={result.id} style={{ marginBottom: '15px', padding: '10px', border: '1px solid #eee', borderRadius: '5px' }}>
            <p><strong>Test Set ID:</strong> {result.question_set_id}</p> {/* Display ID for reference */}
            <p><strong>Score:</strong> {result.score} / {result.total_questions}</p>
            <p><strong>Submitted On:</strong> {formatSubmissionTime(result.submission_time)}</p>
             {/* Optionally add a link to view submitted answers for this result ID */}
             {/* <Link href={`/results/${result.id}`}><button>View Details</button></Link> */}
          </li>
        ))}
      </ul>

      <Link href="/"><button>Back to Home</button></Link>
    </div>
  );
}