'use client';
import { useEffect, useState } from 'react';
import axios from 'axios';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { use } from 'react';

const API_URL =process.env.NEXT_PUBLIC_BACKEND_URL
const TestResultsPage = ({ params }) => {
  const { testId } = use(params);

  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [examOf, setExamOf] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!testId) return;

    const fetchResults = async () => {
      setLoading(true);
      try {
        const response = await axios.get(
          `${API_URL}/results/test/${testId}/students`
        );
        setResults(response.data);
      } catch (err) {
        setError('Failed to load results.');
      } finally {
        setLoading(false);
      }
    };

    fetchResults();
  }, [testId]);

  const downloadPDF = () => {
    const doc = new jsPDF();

    let y = 10;
    doc.setFontSize(12);
    doc.text(`Exam of: ${examOf}`, 14, y);
    y += 10;

    if (notice.trim()) {
      const splitNotice = doc.splitTextToSize(`Notice: ${notice}`, 180);
      doc.text(splitNotice, 14, y);
      y += splitNotice.length * 10;
    }

    doc.setFontSize(14);
    doc.text(`Test Results for Test ${testId}`, 14, y);
    y += 5;

    const tableColumn = ['#', 'Student Name', 'Score', 'Total Questions', 'Submitted'];
    const tableRows = results.map((result, index) => [
      index + 1,
      result.student_name,
      result.score,
      result.total_questions,
      new Date(result.submission_time).toLocaleString(),
    ]);

    autoTable(doc, {
      head: [tableColumn],
      body: tableRows,
      startY: y + 5,
    });

    doc.save(`test_${testId}_results.pdf`);
  };

  if (loading) return <p className="p-4">Loading results...</p>;
  if (error) return <p className="p-4 text-red-600">{error}</p>;

  return (
    <div className="p-6">
      <div className="mb-4">
        <label className="block font-medium mb-1">Exam of:</label>
        <input
          type="text"
          value={examOf}
          onChange={(e) => setExamOf(e.target.value)}
          className="border border-gray-300 rounded px-3 py-2 w-full max-w-md"
          placeholder="e.g. BSc.CSIT 5th Semester"
        />
      </div>

      <div className="mb-4">
        <label className="block font-medium mb-1">Notice:</label>
        <textarea
          value={notice}
          onChange={(e) => setNotice(e.target.value)}
          className="border border-gray-300 rounded px-3 py-2 w-full max-w-md"
          rows={3}
          placeholder="Write any notice to include in PDF..."
        />
      </div>

      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-bold">Results for Test {testId}</h1>
        <button
          onClick={downloadPDF}
          className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-4 py-2 rounded"
        >
          Download PDF
        </button>
      </div>

      {results.length === 0 ? (
        <p>No results found for this test.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full border border-gray-300 text-left text-sm">
            <thead className="bg-gray-100">
              <tr>
                <th className="px-4 py-2 border">#</th>
                <th className="px-4 py-2 border">Student Name</th>
                <th className="px-4 py-2 border">Score</th>
                <th className="px-4 py-2 border">Total Questions</th>
                <th className="px-4 py-2 border">Submitted</th>
              </tr>
            </thead>
            <tbody>
              {results.map((result, index) => (
                <tr
                  key={`${result.student_id}-${result.submission_time}`}
                  className="hover:bg-gray-50"
                >
                  <td className="px-4 py-2 border">{index + 1}</td>
                  <td className="px-4 py-2 border">{result.student_name}</td>
                  <td className="px-4 py-2 border">{result.score}</td>
                  <td className="px-4 py-2 border">{result.total_questions}</td>
                  <td className="px-4 py-2 border">
                    {new Date(result.submission_time).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default TestResultsPage;
