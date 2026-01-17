'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useSelector } from 'react-redux';
import { selectUserId, selectUserName, selectIsAuthenticated } from '@/lib/features/authSlice';
import axios from 'axios';
import apiClient from '@/lib/api';


export default function Test() {
    const router = useRouter();
    const params = useParams();
    const field = Array.isArray(params.field) ? params.field[0] : params.field;

    const [questionSet, setQuestionSet] = useState(null);
    const [questions, setQuestions] = useState([]);
    const [answers, setAnswers] = useState({});
    const [testStatus, setTestStatus] = useState('loading');
    const [errorMessage, setErrorMessage] = useState('');

    const userId = useSelector(selectUserId);
    const userName = useSelector(selectUserName);
    const isAuthenticated = useSelector(selectIsAuthenticated);


    useEffect(() => {
        const abortController = new AbortController();

        if (!isAuthenticated || !userId || !userName) {
            setErrorMessage("User information missing. Please log in.");
            setTestStatus('error');
            return () => { };
        }

        if (field) {
            setTestStatus('loading');
            setErrorMessage('');
            setQuestionSet(null);
            setQuestions([]);
            setAnswers({});

            apiClient.get(`/test_questions_student/${encodeURIComponent(field)}`, { signal: abortController.signal })
                .then(response => {
                    const data = response.data;
                    const setId = data?.id;
                    const receivedQuestions = data?.questions;

                    if (setId && Array.isArray(receivedQuestions) && receivedQuestions.length > 0) {
                        setQuestionSet(data);
                        setQuestions(receivedQuestions);
                        setTestStatus('active');
                    } else if (data && Array.isArray(receivedQuestions) && receivedQuestions.length === 0) {
                        setErrorMessage(`No questions found for the test in '${field}'.`);
                        setTestStatus('error');
                    }
                    else {
                        setErrorMessage(`Received invalid test data for '${field}'. Please try again later.`);
                        setTestStatus('error');
                    }
                })
                .catch((error) => {
                    if (axios.isCancel(error)) {
                    } else {
                        setTestStatus('error');
                        setErrorMessage(error.response?.data?.detail || error.message || `An unexpected error occurred while loading the test for '${field}'.`);
                    }
                });
        } else {
            setTestStatus('error');
            setErrorMessage("Test field parameter is missing in the URL.");
        }

        return () => {
            abortController.abort();
        };
    }, [field, isAuthenticated, userId, userName, router]);


    const handleAnswerChange = (questionId, selectedOptionId) => {
        setAnswers(prevAnswers => ({
            ...prevAnswers,
            [questionId]: selectedOptionId
        }));
    };

    const handleSubmitTest = async () => {
        if (!questionSet || !questionSet.id) {
            setErrorMessage("Cannot submit test: Question set information is missing.");
            return;
        }

        const answeredQuestionIds = Object.keys(answers);
        const allQuestionsAnswered = questions.length > 0 && questions.every(q => answeredQuestionIds.includes(String(q.id)));

        if (questions.length === 0 || answeredQuestionIds.length !== questions.length || !allQuestionsAnswered) {
             const unansweredQuestions = questions.filter(q => !answeredQuestionIds.includes(String(q.id))).map(q => q.question_text);
             setErrorMessage(`Please answer all ${questions.length} questions before submitting. You have answered ${answeredQuestionIds.length}. Unanswered: ${unansweredQuestions.map((text, i) => `Q${questions.findIndex(q => q.question_text === text) + 1}`).join(', ')}.`);
            return;
        }


        if (!userId || !userName) {
            setErrorMessage("User information missing. Cannot submit test.");
            return;
        }


        setTestStatus('submitting');
        setErrorMessage('');

        const submissionPayload = {
            test_id: questionSet.id,
            student_id: userId,
            student_name: userName,
            answers: answers
        };


        try {
            const response = await apiClient.post('/submit_test_seperate', submissionPayload);
            const resultData = response.data;

            setTestStatus('submitted');
            setErrorMessage(`Test submitted successfully! Your score: ${resultData.score}/${resultData.total_questions}`);

            const testResultId = resultData.test_result_id;

            if (testResultId) {
                router.push(`/resultok/${testResultId}`);
            } else {
                 console.error("Submission successful, but the backend did not return a test_result_id.");
                 setErrorMessage("Test submitted, but failed to get result details. Please check your results later.");
                 setTimeout(() => { router.push('/results'); }, 2000);
            }


        } catch (error) {
            setTestStatus('error');
            setErrorMessage(`Submission failed: ${error.response?.data?.detail || error.message || "An unexpected error occurred during submission."}`);
        }
    };

    const fixedButtonToolbarHeight = '80px';
    const navbarHeight = '70px';


    if (testStatus === 'loading') {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4">
                <div className="text-center">
                    <p className="text-2xl font-semibold text-gray-700">Loading test for <span className="text-blue-600">{field}</span>...</p>
                    {errorMessage && <p className="text-red-600 mt-4 text-lg">{errorMessage}</p>}
                    <div className="mt-6 w-12 h-12 border-4 border-blue-500 border-t-transparent border-solid rounded-full animate-spin mx-auto"></div>
                </div>
            </div>
        );
    }

    if (testStatus === 'error') {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4">
                <div className="text-center bg-white p-8 rounded-lg shadow-md">
                    <p className="text-red-600 text-xl font-semibold mb-6">{errorMessage || `Failed to load the test for ${field}.`}</p>
                    <button
                        onClick={() => router.push('/')}
                        className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-md transition duration-300 ease-in-out focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-50"
                    >
                        Back to Home
                    </button>
                </div>
            </div>
        );
    }

    if (testStatus === 'submitting') {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4">
                <div className="text-center">
                    <p className="text-2xl font-semibold text-blue-600">Submitting your test...</p>
                    <div className="mt-6 w-12 h-12 border-4 border-green-500 border-t-transparent border-solid rounded-full animate-spin mx-auto"></div>
                </div>
            </div>
        );
    }

    if (testStatus === 'submitted') {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4">
                <div className="text-center bg-white p-8 rounded-lg shadow-md">
                    <p className="text-green-600 text-xl font-semibold">{errorMessage}</p>
                </div>
            </div>
        );
    }


    if (testStatus === 'active' && questionSet && questions.length > 0) {
        const isSubmitEnabled = Object.keys(answers).length === questions.length;

        return (
            <div className="min-h-screen bg-gray-100 pb-[fixedButtonToolbarHeight]">
                <div className="container mx-auto max-w-3xl bg-white p-6 rounded-lg shadow-xl"
                     style={{
                          paddingBottom: fixedButtonToolbarHeight,
                          paddingTop: navbarHeight,
                     }}>
                    <h1 className="text-3xl font-bold text-gray-800 mb-8 text-center">{field} Mock Test</h1>
                    {errorMessage && <p className="text-red-600 mb-8 text-center text-lg">{errorMessage}</p>}

                    {questions.map((question, index) => (
                        <div key={question.id} className="mb-10 pb-6 border-b border-gray-200 last:border-b-0">
                            <p className="text-xl font-semibold text-gray-900 mb-4">Question {index + 1}: {question.question_text}</p>

                            <div className="space-y-4">
                                {question.options.map((option) => (
                                    <div
                                        key={option.id}
                                        className={`flex items-center p-4 border rounded-md transition duration-200 ease-in-out cursor-pointer
                                            ${answers[question.id] === option.id
                                                ? 'border-blue-500 bg-blue-50 shadow'
                                                : 'border-gray-300 hover:border-blue-400'
                                            }`}
                                        onClick={() => handleAnswerChange(question.id, option.id)}
                                    >
                                        <input
                                            type="radio"
                                            id={`q${question.id}-opt${option.id}`}
                                            name={`question-${question.id}`}
                                            value={option.id}
                                            checked={answers[question.id] === option.id}
                                            onChange={() => handleAnswerChange(question.id, option.id)}
                                            disabled={testStatus === 'submitting'}
                                            className="mr-4 text-blue-600 focus:ring-blue-500 h-5 w-5"
                                        />
                                        <label htmlFor={`q${question.id}-opt${option.id}`} className="text-base text-gray-700 cursor-pointer flex-grow">
                                            {option.text}
                                        </label>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>

                 <div style={{
                    position: 'fixed',
                    bottom: 0,
                    left: 0,
                    width: '100%',
                    backgroundColor: '#ffffff',
                    padding: '15px 20px',
                    boxShadow: '0 -2px 10px rgba(0,0,0,0.1)',
                    zIndex: 1000,
                    display: 'flex',
                    justifyContent: 'center',
                    gap: '20px'
                }}>
                    <button
                        onClick={handleSubmitTest}
                        disabled={!isSubmitEnabled || testStatus !== 'active'}
                        className={`py-3 px-8 text-lg font-semibold rounded-md transition duration-300 ease-in-out focus:outline-none focus:ring-2 focus:ring-opacity-50
                            ${isSubmitEnabled && testStatus === 'active'
                                ? 'bg-green-600 hover:bg-green-700 text-white focus:ring-green-500'
                                : 'bg-gray-300 text-gray-600 cursor-not-allowed opacity-70'
                            }`}
                    >
                        Submit Test ({Object.keys(answers).length}/{questions.length} answered)
                    </button>

                    <button
                        onClick={() => router.push('/')}
                        disabled={testStatus === 'submitting'}
                        className={`py-3 px-8 text-lg font-semibold rounded-md transition duration-300 ease-in-out focus:outline-none focus:ring-2 focus:ring-opacity-50
                            ${testStatus !== 'submitting'
                                ? 'bg-gray-200 hover:bg-gray-300 text-gray-800 focus:ring-gray-400'
                                : 'bg-gray-300 text-gray-600 cursor-not-allowed opacity-70'
                            }`}
                    >
                        Back to Home
                    </button>
                </div>

            </div>
        );
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4">
            <div className="text-center bg-white p-8 rounded-lg shadow-md">
                <p className="text-red-600 text-xl font-semibold mb-6">An unexpected state occurred. Please try again.</p>
                {errorMessage && <p className="text-red-600 mb-6">{errorMessage}</p>}
                <button
                    onClick={() => router.push('/')}
                    className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-md transition duration-300 ease-in-out focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-50"
                >
                    Back to Home
                </button>
            </div>
        </div>
    );
}
