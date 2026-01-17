'use client'
import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation'; 
import apiClient from '@/lib/api';

function QuestionEditor() {
    const params = useParams(); 
    const field = params.field;
    const router = useRouter(); 

    const [questions, setQuestions] = useState([]); 
    const [isLoading, setIsLoading] = useState(false); // Loading specifically for generation
    const [isSaving, setIsSaving] = useState(false); // Loading specifically for saving
    const [error, setError] = useState(null); // Error specific to fetch/save operations
    const [statusMessage, setStatusMessage] = useState(''); // Success/info message


    const handleGenerate = async () => {
        if (!field) {
             setError('Missing field parameter in URL.');
             return;
        }
        setIsLoading(true);
        setError(null); // Clear previous errors
        setStatusMessage('Generating questions...');
        setQuestions([]); // Clear previous questions

        try {
            const response = await apiClient.post(`/generate_questions_for_review/${field}`);
            const generatedQuestions = response.data;

            setQuestions(generatedQuestions);
            setStatusMessage(`Generated ${generatedQuestions.length} questions for review.`);
        } catch (err) {
            setError(err.response?.data?.detail || err.message || 'Failed to generate questions.');
            setStatusMessage(''); // Clear status message on error
        } finally {
            setIsLoading(false); // End loading
        }
    };

    // Function to handle changes in question fields (Unchanged)
    const handleQuestionChange = (index, field, value) => {
        const updatedQuestions = [...questions];
        updatedQuestions[index] = { ...updatedQuestions[index], [field]: value };
        setQuestions(updatedQuestions);
    };

    const handleOptionChange = (qIndex, oIndex, value) => {
        const updatedQuestions = [...questions];
        // Assuming options are objects with { id, text }
        updatedQuestions[qIndex].options[oIndex] = { ...updatedQuestions[qIndex].options[oIndex], text: value };
        setQuestions(updatedQuestions);
    };

     const handleCorrectAnswerChange = (qIndex, correctOptionId) => {
         const updatedQuestions = [...questions];
         updatedQuestions[qIndex] = { ...updatedQuestions[qIndex], correct_option_id: correctOptionId };
         setQuestions(updatedQuestions);
     };


    // Function to save the edited questions
    // This will now use apiClient
    const handleSave = async () => {
        if (!field) {
             setError('Missing field parameter in URL.');
             return;
        }
        if (questions.length === 0) {
             setError('No questions to save.');
             return;
        }

        setIsSaving(true);
        setError(null); // Clear previous errors
        setStatusMessage('Saving questions...');

        try {
            const payload = {
                field: field,
                questions: questions // Send the current state
            };
            const response = await apiClient.post('/question_sets', payload);

            // Axios puts the response body in response.data
            const result = response.data;

            setStatusMessage(`Question set saved successfully! ID: ${result.question_set_id}`);
        } catch (err) {
            setError(err.response?.data?.detail || err.message || 'Failed to save questions.');
            setStatusMessage(''); // Clear status message on error
        } finally {
            setIsSaving(false); // End saving
        }
    };

    // --- Render Logic ---
    return (
        <div className="container mx-auto p-4"> {/* Added basic container styling */}
            <h1 className="text-2xl font-bold mb-4">Edit Questions for {field}</h1>

            <div className="mb-4"> {/* Added margin below buttons */}
                <button
                    onClick={handleGenerate}
                    disabled={isLoading || isSaving}
                    className={`bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded ${isLoading || isSaving ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                    {isLoading ? 'Generating...' : 'Generate New Questions'}
                </button>
                <button
                    onClick={handleSave}
                    disabled={isSaving || isLoading || questions.length === 0}
                    className={`bg-green-500 hover:bg-green-700 text-white font-bold py-2 px-4 rounded ml-4 ${isSaving || isLoading || questions.length === 0 ? 'opacity-50 cursor-not-allowed' : ''}`} 
                >
                    {isSaving ? 'Saving...' : 'Save Question Set'}
                </button>
            </div>


            {/* Display Status/Error messages */}
            {statusMessage && <p className="text-green-600 mb-4">{statusMessage}</p>} {/* Added green color and margin */}
            {error && <p className="text-red-600 mb-4">Error: {error}</p>} {/* Added red color and margin */}


            {/* Questions List for Editing */}
            {questions.length > 0 && (
                <div className="mt-6"> {/* Added margin top */}
                    <h2 className="text-xl font-semibold mb-4">Review and Edit ({questions.length} Questions)</h2> {/* Increased bottom margin */}
                    {questions.map((q, qIndex) => (
                        <div key={q.id || qIndex} className="border border-gray-300 p-6 mb-6 rounded-lg shadow-sm"> 
                             <div className="mb-4"> {/* Margin for question text area */}
                                <label className="block text-gray-700 font-medium mb-2">
                                    Question {qIndex + 1}:
                                </label>
                                <textarea
                                    value={q.question_text}
                                    onChange={(e) => handleQuestionChange(qIndex, 'question_text', e.target.value)}
                                    rows={3}
                                    className="form-textarea w-full px-3 py-2 text-gray-700 border rounded-lg focus:outline-none focus:border-blue-500" 
                                />
                             </div>

                            <p className="block text-gray-700 font-medium mb-3">Options: (Select Correct Answer)</p> {/* Styled options label */}
                            {q.options.map((opt, oIndex) => (
                                <div key={opt.id || oIndex} className="flex items-center mb-3 last:mb-0"> 
                                    <input
                                        type="radio"
                                        name={`correct_answer_${q.id || qIndex}`}
                                        checked={q.correct_option_id === opt.id}
                                        onChange={() => handleCorrectAnswerChange(qIndex, opt.id)}
                                        className="form-radio h-5 w-5 text-blue-600" 
                                    />
                                     <label className="ml-2 flex-grow"> {/* Label wraps input for text */}
                                        <input
                                            type="text"
                                            value={opt.text}
                                            onChange={(e) => handleOptionChange(qIndex, oIndex, e.target.value)}
                                            className="form-input w-full px-3 py-2 text-gray-700 border rounded-lg focus:outline-none focus:border-blue-500" 
                                        />
                                     </label>
                                </div>
                            ))}
                            <small className="block text-gray-600 mt-4"> {/* Styled small text */}
                                Subject: {q.subject}, Source: {q.source || 'N/A'}
                            </small>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

export default QuestionEditor;