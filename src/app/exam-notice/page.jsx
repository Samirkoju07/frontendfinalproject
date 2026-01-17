'use client';
import { useState, useEffect, useCallback } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import apiClient from '@/lib/api';
import { selectUserRole, selectIsAuthenticated } from '@/lib/features/authSlice'; // Adjust path
import { format } from 'date-fns';
import PropTypes from 'prop-types';

export default function ExamNoticePage() {
    const [notices, setNotices] = useState([]); // Initialize as empty array
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null); // Initialize as null
    const [showModal, setShowModal] = useState(false);
    // currentNotice will now store the object with _id, not id
    const [currentNotice, setCurrentNotice] = useState(null); // For editing, starts as null

    const userRole = useSelector(selectUserRole);
    const isAuthenticated = useSelector(selectIsAuthenticated);
    const isAdmin = userRole === 'admin';

    const dispatch = useDispatch(); // Standard dispatch hook

    const fetchNotices = useCallback(async () => {
        setIsLoading(true);
        setError(null);
        try {
            const response = await apiClient.get('/exam-notices');
            setNotices(response.data || []);
        } catch (err) {
            setError(err.response?.data?.detail || err.message || 'Failed to load exam notices.');
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchNotices();
    }, [fetchNotices]);

    // handleDelete receives the ID string (which will now be _id)
    const handleDelete = async (noticeIdToDelete) => { // Renamed parameter for clarity
        if (!isAdmin) return;
        if (!confirm('Are you sure you want to delete this notice?')) return;

        try {
            // Use the ID string passed in (which is now the _id string)
            await apiClient.delete(`/exam-notices/${noticeIdToDelete}`);
             // Filter based on the _id string
            setNotices(prevNotices => prevNotices.filter(n => n._id !== noticeIdToDelete));
            alert('Notice deleted successfully.');
        } catch (err) {
            alert(err.response?.data?.detail || err.message || 'Failed to delete notice.');
        }
    };

    const handleAdd = () => {
        if (!isAdmin) return;
        setCurrentNotice(null); // Null indicates adding a new notice
        setShowModal(true);
    };

    // handleEdit receives the full notice object (which has _id)
    const handleEdit = (notice) => {
        if (!isAdmin) return;
        setCurrentNotice(notice); // Store the object with _id
        setShowModal(true);
    };

    const handleCloseModal = () => {
        setShowModal(false);
        setCurrentNotice(null); // Clear current notice on close
    };

    const handleFormSubmit = async (formData) => {
        if (!isAdmin) return;

        let scheduleISO;
        try {
            const localDateTime = new Date(formData.schedule + ':00');
            if (isNaN(localDateTime.getTime())) {
                throw new Error("Invalid date/time format");
            }
            scheduleISO = localDateTime.toISOString();
        } catch (dateError) {
            alert("Invalid date/time value provided.");
            return;
        }

        const payload = {
            name: formData.name,
            schedule: scheduleISO,
            location: formData.location,
            description: formData.description || null,
        };

        try {
            if (currentNotice) {
                await apiClient.put(`/exam-notices/${currentNotice._id}`, payload);
                alert('Notice updated successfully.');
            } else {
                await apiClient.post('/exam-notices', payload);
                alert('Notice added successfully.');
            }
            handleCloseModal();
            fetchNotices(); // Refresh list
        } catch (err) {
            alert(err.response?.data?.detail || err.message || 'Failed to save notice.');
        }
    };

    const formatDateTime = (isoString) => {
        try {
             const date = new Date(isoString);
             if (isNaN(date)) return "Invalid Date";
             return format(date, "PPPp"); 
        } catch(e) {
             console.error("Date formatting error:", e);
            return "Invalid Date";
        }
    }

    return (
        <div className="container mx-auto px-4 py-8 min-h-screen bg-gray-50">
            <h1 className="text-3xl md:text-4xl font-bold text-blue-700 mb-6 text-center">Exam Notices</h1>

            {isAdmin && (
                <div className="text-center mb-6">
                    <button
                        onClick={handleAdd}
                        className="bg-green-600 text-white px-5 py-2 rounded shadow hover:bg-green-700 transition"
                    >
                        + Add New Notice
                    </button>
                </div>
            )}

            {isLoading && <p className="text-center text-gray-600">Loading notices...</p>}
            {error && <p className="text-center text-red-600 bg-red-100 p-3 rounded">{error}</p>}

            {!isLoading && !error && notices.length === 0 && (
                <p className="text-center text-gray-500">No exam notices found.</p>
            )}

            {!isLoading && !error && notices.length > 0 && (
                <div className="space-y-4 max-w-4xl mx-auto">
                    {notices.map((notice) => (
                        // === CHANGE 1: Use notice._id for the key ===
                        <div key={notice._id} className="bg-white p-5 rounded-lg shadow-md border border-gray-200 relative">
                            <h2 className="text-xl font-semibold text-blue-800 mb-2">{notice.name}</h2>
                            <p className="text-gray-700 mb-1">
                                <span className="font-medium">Schedule:</span> {formatDateTime(notice.schedule)}
                            </p>
                            <p className="text-gray-700 mb-1">
                                <span className="font-medium">Location:</span> {notice.location}
                            </p>
                            {notice.description && (
                                <p className="text-gray-600 mt-2 text-sm">
                                    <span className="font-medium">Details:</span> {notice.description}
                                </p>
                            )}
                            {/* Assuming updated_at is also sent from backend */}
                            <p className="text-xs text-gray-400 mt-3">
                                Last Updated: {formatDateTime(notice.updated_at)}
                            </p>
                            {isAdmin && (
                                <div className="absolute top-3 right-3 flex space-x-2">
                                    {/* handleEdit is called with the full notice object, which is correct */}
                                    <button
                                        onClick={() => handleEdit(notice)}
                                        className="text-sm bg-yellow-500 text-white px-3 py-1 rounded hover:bg-yellow-600 transition"
                                        // Use notice.name or other prop for aria-label
                                        aria-label={`Edit notice ${notice.name}`}
                                    >
                                        Edit
                                    </button>
                                     {/* === CHANGE 2: Pass notice._id to handleDelete === */}
                                    <button
                                        onClick={() => handleDelete(notice._id)}
                                        className="text-sm bg-red-600 text-white px-3 py-1 rounded hover:bg-red-700 transition"
                                         // Use notice.name or other prop for aria-label
                                        aria-label={`Delete notice ${notice.name}`}
                                    >
                                        Delete
                                    </button>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}
             {/* NoticeModal component likely needs updates too if it uses 'notice.id' */}
            {showModal && (
                <NoticeModal
                    notice={currentNotice} // Pass the object which has _id
                    onClose={handleCloseModal}
                    onSubmit={handleFormSubmit}
                />
            )}
        </div>
    );
}

// You also need to update NoticeModal if it references notice.id
function NoticeModal({ notice, onClose, onSubmit }) {
    // Initialize form data from notice (which now has _id)
    const [formData, setFormData] = useState({
        // If notice is null (add mode), default to empty
        name: notice?.name || '',
         // Format schedule from ISO string to datetime-local input format
        schedule: notice?.schedule ? format(new Date(notice.schedule), "yyyy-MM-dd'T'HH:mm") : '',
        location: notice?.location || '',
        description: notice?.description || '',
    });
    const [isSubmitting, setIsSubmitting] = useState(false);

    // No change needed here
    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    // No change needed here, onSubmit is called with formData
    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        // onSubmit function (in parent) receives formData and handles API call
        await onSubmit(formData);
        setIsSubmitting(false);
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex justify-center items-center z-50 p-4">
            <div className="bg-white p-6 rounded-lg shadow-xl w-full max-w-lg relative">
                <button
                    onClick={onClose}
                    className="absolute top-3 right-3 text-gray-500 hover:text-gray-800 text-2xl font-bold"
                    aria-label="Close modal"
                >
                    &times;
                </button>
                <h3 className="text-2xl font-semibold mb-5 text-center text-blue-700">
                    {notice ? 'Edit Exam Notice' : 'Add New Exam Notice'}
                </h3>
                <form onSubmit={handleSubmit} className="space-y-4">
                    {/* ... form fields using formData ... */}
                     <div>
                        <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">Exam Name</label>
                        <input type="text" id="name" name="name" value={formData.name} onChange={handleChange} required className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"/>
                    </div>
                    <div>
                        <label htmlFor="schedule" className="block text-sm font-medium text-gray-700 mb-1">Schedule (Date and Time)</label>
                        <input type="datetime-local" id="schedule" name="schedule" value={formData.schedule} onChange={handleChange} required className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"/>
                        <p className="text-xs text-gray-500 mt-1">Enter time in your local timezone. It will be stored in UTC.</p>
                    </div>
                    <div>
                        <label htmlFor="location" className="block text-sm font-medium text-gray-700 mb-1">Location</label>
                        <input type="text" id="location" name="location" value={formData.location} onChange={handleChange} required className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"/>
                    </div>
                    <div>
                        <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">Description (Optional)</label>
                        <textarea id="description" name="description" value={formData.description} onChange={handleChange} rows={3} className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"/>
                    </div>
                    <div className="flex justify-end space-x-3 pt-3">
                        <button type="button" onClick={onClose} disabled={isSubmitting} className="px-4 py-2 bg-gray-300 text-gray-800 rounded hover:bg-gray-400 transition disabled:opacity-50">
                            Cancel
                        </button>
                        <button type="submit" disabled={isSubmitting} className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition disabled:opacity-50">
                            {isSubmitting ? 'Saving...' : (notice ? 'Update Notice' : 'Add Notice')}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

NoticeModal.propTypes = {
     // notice can be null, but if present, it will have _id
    notice: PropTypes.shape({
        _id: PropTypes.string, // Expecting _id string from backend
        name: PropTypes.string,
        schedule: PropTypes.string,
        location: PropTypes.string,
        description: PropTypes.string,
         // Add other fields like created_at, updated_at if needed
    }),
    onClose: PropTypes.func.isRequired,
    onSubmit: PropTypes.func.isRequired,
};