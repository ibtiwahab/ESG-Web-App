// src/pages/dashboard/ReviewsManagement.jsx
import React, { useState, useEffect } from 'react';
import { FaCheck, FaTimes, FaTrash, FaStar, FaFlag } from 'react-icons/fa';
import API from '../../api';
import { toast } from 'react-toastify';

const ReviewsManagement = () => {
  const [pendingReviews, setReviews] = useState([]);
  const [selectedReview, setSelectedReview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');

  useEffect(() => {
    fetchPendingReviews();
  }, []);

  const fetchPendingReviews = async () => {
    try {
      setLoading(true);
      const res = await API.get('/reviews/pending');
      setReviews(res.data);
    } catch (err) {
      toast.error('Failed to load pending reviews');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (reviewId) => {
    if (!window.confirm('Approve this review?')) return;

    try {
      setActionLoading(reviewId);
      await API.put(`/reviews/${reviewId}/action`, { action: 'approve' });
      toast.success('Review approved successfully');
      setReviews(reviews => reviews.filter(r => r._id !== reviewId));
      setSelectedReview(null);
    } catch (err) {
      toast.error('Failed to approve review');
      console.error(err);
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async (reviewId) => {
    if (!rejectionReason.trim()) {
      toast.error('Please provide a rejection reason');
      return;
    }

    try {
      setActionLoading(reviewId);
      await API.put(`/reviews/${reviewId}/action`, {
        action: 'reject',
        rejectionReason: rejectionReason.trim()
      });
      toast.success('Review rejected');
      setReviews(reviews => reviews.filter(r => r._id !== reviewId));
      setSelectedReview(null);
      setRejectionReason('');
    } catch (err) {
      toast.error('Failed to reject review');
      console.error(err);
    } finally {
      setActionLoading(null);
    }
  };

  const handleDelete = async (reviewId) => {
    if (!window.confirm('Delete this review permanently?')) return;

    try {
      setActionLoading(reviewId);
      await API.delete(`/reviews/${reviewId}`);
      toast.success('Review deleted successfully');
      setReviews(reviews => reviews.filter(r => r._id !== reviewId));
      setSelectedReview(null);
    } catch (err) {
      toast.error('Failed to delete review');
      console.error(err);
    } finally {
      setActionLoading(null);
    }
  };

  const renderStars = (rating) => {
    return (
      <div className="flex items-center">
        {[1, 2, 3, 4, 5].map(star => (
          <FaStar
            key={star}
            className={`${star <= rating ? 'text-yellow-400' : 'text-gray-300'} text-sm`}
          />
        ))}
        <span className="ml-2 text-sm text-gray-600 font-medium">{rating.toFixed(1)}</span>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto px-4">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-800">Manage Reviews</h1>
          <p className="text-gray-600 mt-1">Review and moderate business reviews</p>
        </div>

        {pendingReviews.length === 0 ? (
          <div className="bg-white rounded-lg shadow-md p-8 text-center">
            <FaStar className="mx-auto h-16 w-16 text-gray-400 mb-4" />
            <p className="text-gray-500 text-lg">No pending reviews</p>
            <p className="text-gray-400 mt-2">All reviews have been processed</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6">
            {pendingReviews.map(review => (
              <div
                key={review._id}
                className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow"
              >
                <div className="p-6">
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex-1">
                      <h3 className="text-xl font-semibold text-gray-800 mb-2">
                        {review.title}
                      </h3>
                      <div className="flex items-center space-x-4 text-sm text-gray-600 mb-2 flex-wrap">
                        <span className="flex items-center">
                          <strong className="mr-1">By:</strong> {review.investor?.name || 'Unknown'}
                        </span>
                        <span>•</span>
                        <span className="flex items-center">
                          <strong className="mr-1">Business:</strong> {review.business?.title || review.business?.businessName}
                        </span>
                        <span>•</span>
                        <span>{new Date(review.createdAt).toLocaleDateString()}</span>
                      </div>
                      {renderStars(review.rating)}
                    </div>
                    {review.flagged && (
                      <div className="flex items-center text-red-600 text-sm bg-red-50 px-3 py-1 rounded-full">
                        <FaFlag className="mr-1" />
                        Flagged
                      </div>
                    )}
                  </div>

                  <div className="mb-4 p-4 bg-gray-50 rounded-lg">
                    <p className="text-gray-700 whitespace-pre-line">{review.comment}</p>
                  </div>

                  {/* Category Ratings */}
                  {review.categories && Object.keys(review.categories).length > 0 && (
                    <div className="mb-4 p-4 bg-blue-50 rounded-lg border border-blue-100">
                      <h4 className="font-semibold text-gray-700 mb-3">Category Ratings</h4>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {Object.entries(review.categories).map(([key, value]) => (
                          value && (
                            <div key={key}>
                              <p className="text-sm text-gray-600 capitalize mb-1">{key}</p>
                              {renderStars(value)}
                            </div>
                          )
                        ))}
                      </div>
                    </div>
                  )}

                  {selectedReview === review._id && (
                    <div className="mb-4">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Rejection Reason (required to reject)
                      </label>
                      <textarea
                        value={rejectionReason}
                        onChange={e => setRejectionReason(e.target.value)}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        rows="3"
                        placeholder="Enter reason for rejection..."
                      />
                    </div>
                  )}

                  <div className="flex space-x-3">
                    <button
                      onClick={() => handleApprove(review._id)}
                      disabled={actionLoading === review._id}
                      className="flex items-center bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 disabled:opacity-50 transition-colors"
                    >
                      <FaCheck className="mr-2" />
                      Approve
                    </button>

                    <button
                      onClick={() => {
                        if (selectedReview === review._id) {
                          handleReject(review._id);
                        } else {
                          setSelectedReview(review._id);
                          setRejectionReason('');
                        }
                      }}
                      disabled={actionLoading === review._id}
                      className="flex items-center bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 disabled:opacity-50 transition-colors"
                    >
                      <FaTimes className="mr-2" />
                      {selectedReview === review._id ? 'Confirm Reject' : 'Reject'}
                    </button>

                    <button
                      onClick={() => handleDelete(review._id)}
                      disabled={actionLoading === review._id}
                      className="flex items-center bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 disabled:opacity-50 transition-colors"
                    >
                      <FaTrash className="mr-2" />
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ReviewsManagement;