'use client';
import { useState } from 'react';
import apiClient from '@/lib/api'; 
import { useRouter } from 'next/navigation';

export default function Dashboard() {
  const [inputCode, setInputCode] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();


  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); 
    setIsLoading(true); 

    try {
      const res = await apiClient.post('/student/check-code', {
        code: inputCode,
      });

      if (res.data && res.data.access) {
        router.push('/student/dashboard'); 
      } else {
        setError(res.data?.detail || 'Incorrect code. Try again.'); // Use backend detail if available
      }
    } catch (err) {
      setIsLoading(false); 
      if (err.response) {
          setError(err.response.data?.detail || `Server error: ${err.response.statusText}`);
      } else if (err.request) {
          // The request was made but no response was received
          setError('Network error: No response received from server.');
      } else {
          // Something happened in setting up the request that triggered an Error
          setError(`An error occurred: ${err.message}`);
      }

    } finally {
        if (!error) { // Only stop loading if no error occurred (success branch)
           setIsLoading(false);
        }
    }
  };

  return (
    // Consider using CSS classes instead of inline styles for better maintainability
    <div style={{ padding: "20px" }}>
      <h1>Enter Access Code</h1>
      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: '15px' }}> {/* Added margin */}
            <label htmlFor="accessCodeInput" style={{ display: 'block', marginBottom: '5px' }}>Access Code:</label> {/* Added label */}
            <input
              type="text"
              id="accessCodeInput" // Added ID for label
              value={inputCode}
              onChange={(e) => setInputCode(e.target.value)}
              placeholder="Access Code"
              required
              disabled={isLoading} // Disable input while loading
              style={{ width: '100%', padding: '8px', boxSizing: 'border-box' }}
            />
        </div>
        <button
            type="submit"
            disabled={isLoading || !inputCode} // Disable if loading or input is empty
            style={{ padding: '10px 20px', cursor: isLoading || !inputCode ? 'not-allowed' : 'pointer' }}
        >
          {isLoading ? 'Checking Code...' : 'Submit'}
        </button>
      </form>
      {error && <p style={{ marginTop: '15px', color: "red" }}>{error}</p>} {/* Added margin */}
    </div>
  );
}