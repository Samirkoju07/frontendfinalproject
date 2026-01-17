'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import apiClient from '@/lib/api';
import axios from 'axios';
import { PDFDownloadLink, Document, Page, Text, View, StyleSheet } from '@react-pdf/renderer';

const styles = StyleSheet.create({
  page: {
    padding: 24,
    fontSize: 12,
  },
  section: {
    marginBottom: 16,
  },
  heading: {
    fontSize: 18,
    marginBottom: 10,
    fontWeight: 'bold',
  },
  questionBox: {
    padding: 10,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 5,
    marginBottom: 16,
  },
  answerCorrect: {
    color: 'green',
    fontWeight: 'bold',
  },
  answerIncorrect: {
    color: 'red',
    fontWeight: 'bold',
  },
  explanation: {
    marginTop: 10,
    padding: 10,
    backgroundColor: '#f9f9f9',
    borderLeft: '4px solid #ff9800',
  },
});

function PDFResult({ resultAnalysis }) {
  return (
    <Document>
      <Page style={styles.page}>
        <View style={styles.section}>
          <Text style={styles.heading}>Test Result Analysis</Text>
          <Text>Student: {resultAnalysis.student_name}</Text>
          <Text>Score: {resultAnalysis.score} / {resultAnalysis.total_questions}</Text>
          <Text>Date: {new Date(resultAnalysis.submission_time).toLocaleString()}</Text>
        </View>

        <View>
          <Text style={styles.heading}>Question Breakdown</Text>
          {resultAnalysis.questions_analysis.map((q, index) => (
            <View key={q.question_id} style={styles.questionBox}>
              <Text>Q{index + 1}: {q.question_text}</Text>
              <Text>Options:</Text>
              {q.options.map(opt => {
                const isStudentAnswer = q.student_answer_id === opt.id;
                const isCorrectAnswer = q.correct_answer_id === opt.id;

                let style = {};
                if (isStudentAnswer && !isCorrectAnswer) style = styles.answerIncorrect;
                else if (isCorrectAnswer) style = styles.answerCorrect;

                return (
                  <Text key={opt.id} style={style}>
                    - {opt.text}
                    {isStudentAnswer && !isCorrectAnswer && ' (Your Answer - Incorrect)'}
                    {isCorrectAnswer && ' (Correct Answer)'}
                  </Text>
                );
              })}
              {q.student_answer_id === null && (
                <Text style={{ color: 'gray' }}>You did not answer this question.</Text>
              )}
              <Text style={{ marginTop: 8 }}>
                Status: {q.is_correct ? 'Correct' : 'Incorrect'}
              </Text>
              {!q.is_correct && q.explanation && (
                <View style={styles.explanation}>
                  <Text>Explanation:</Text>
                  <Text>{q.explanation}</Text>
                </View>
              )}
              {!q.is_correct && !q.explanation && (
                <Text style={{ color: '#ff6f00' }}>Explanation could not be generated.</Text>
              )}
            </View>
          ))}
        </View>
      </Page>
    </Document>
  );
}

export default function TestResultDetail() {
  const router = useRouter();
  const params = useParams();
  const resultId = params.result_id;

  const [resultAnalysis, setResultAnalysis] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!resultId) {
      setError("Result ID is missing in the URL.");
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    const abortController = new AbortController();

    apiClient.get(`/get_test_result/${encodeURIComponent(resultId)}`, { signal: abortController.signal })
      .then(response => {
        setResultAnalysis(response.data);
        setIsLoading(false);
      })
      .catch(error => {
        if (axios.isCancel(error)) {
          console.log('Request cancelled:', error.message);
        } else {
          setError(error.response?.data?.detail || error.message || "Failed to load test result.");
          setIsLoading(false);
        }
      });

    return () => {
      abortController.abort();
    };
  }, [resultId]);

  if (isLoading) return <div style={{ padding: '20px' }}>Loading test results we are analyzing and provide you explanation it takes 2 to 3 min...</div>;
  if (error) return (
    <div style={{ padding: '20px', color: 'red' }}>
      <p>Error loading test results:</p>
      <p>{error}</p>
      <button onClick={() => router.push('/')} style={{ marginTop: '20px' }}>Back to Home</button>
    </div>
  );
  if (!resultAnalysis) return (
    <div style={{ padding: '20px' }}>
      <p>No result data available.</p>
      <button onClick={() => router.push('/')} style={{ marginTop: '20px' }}>Back to Home</button>
    </div>
  );

  return (
    <div style={{ padding: '20px', maxWidth: '800px', margin: 'auto' }}>
      <div style={{ textAlign: 'center', marginBottom: '20px' }}>
        <PDFDownloadLink
          document={<PDFResult resultAnalysis={resultAnalysis} />}
          fileName="test-result.pdf"
        >
          {({ loading }) => (
            <button style={{ padding: '10px 20px', fontSize: '16px' }}>
              {loading ? 'Preparing PDF...' : 'Download as PDF'}
            </button>
          )}
        </PDFDownloadLink>
      </div>

      {/* ORIGINAL HTML RENDERED VIEW FOR SCREEN */}
      <div>
        <h1>Test Result Analysis</h1>
        <div style={{ marginBottom: '30px', borderBottom: '2px solid #0070f3', paddingBottom: '20px' }}>
          <h2>Summary</h2>
          <p><strong>Student:</strong> {resultAnalysis.student_name}</p>
          <p><strong>Score:</strong> {resultAnalysis.score} out of {resultAnalysis.total_questions}</p>
          <p><strong>Date:</strong> {new Date(resultAnalysis.submission_time).toLocaleString()}</p>
        </div>

        <h2>Question Breakdown</h2>
        {resultAnalysis.questions_analysis.map((q, index) => (
          <div key={q.question_id} style={{ marginBottom: '40px', border: '1px solid #ddd', padding: '20px', borderRadius: '8px' }}>
            <p><strong>Question {index + 1}:</strong> {q.question_text}</p>
            <div style={{ marginTop: '15px' }}>
              <p>Options:</p>
              {q.options.map(opt => {
                const isStudentAnswer = q.student_answer_id === opt.id;
                const isCorrectAnswer = q.correct_answer_id === opt.id;
                let optionStyle = { marginLeft: '10px' };
                if (isStudentAnswer && !isCorrectAnswer) {
                  optionStyle = { ...optionStyle, color: 'red', fontWeight: 'bold' };
                } else if (isCorrectAnswer) {
                  optionStyle = { ...optionStyle, color: 'green', fontWeight: 'bold' };
                }

                return (
                  <p key={opt.id} style={optionStyle}>
                    {opt.text}
                    {isStudentAnswer && ` (Your Answer${!isCorrectAnswer ? ' - Incorrect' : ''})`}
                    {isCorrectAnswer && ` (Correct Answer)`}
                  </p>
                );
              })}
              {q.student_answer_id === null && (
                <p style={{ color: '#888', marginLeft: '10px' }}>You did not answer this question.</p>
              )}
            </div>

            <p style={{ marginTop: '15px', fontWeight: 'bold', color: q.is_correct ? 'green' : 'red' }}>
              Status: {q.is_correct ? 'Correct' : 'Incorrect'}
            </p>

            {!q.is_correct && q.explanation && (
              <div style={{ marginTop: '20px', padding: '15px', backgroundColor: '#f9f9f9', borderLeft: '4px solid #ff9800', borderRadius: '4px' }}>
                <p><strong>Explanation:</strong></p>
                <p>{q.explanation}</p>
              </div>
            )}
            {!q.is_correct && !q.explanation && (
              <div style={{ marginTop: '20px', padding: '15px', backgroundColor: '#fff3e0', borderLeft: '4px solid #ffb74d', borderRadius: '4px', color: '#ff6f00' }}>
                <p>Explanation could not be generated for this question.</p>
              </div>
            )}
          </div>
        ))}
      </div>

      <div style={{ marginTop: '30px', textAlign: 'center' }}>
        <button onClick={() => router.push('/')} style={{ padding: '10px 20px', fontSize: '16px' }}>
          Back to Home
        </button>
      </div>
    </div>
  );
}
