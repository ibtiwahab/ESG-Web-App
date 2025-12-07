// src/pages/dashboard/SubmitReview.jsx
import React, { useState } from 'react';
import { FaStar, FaTimes } from 'react-icons/fa';
import API from '../../api';
import { toast } from 'react-toastify';
import { useNavigate } from 'react-router-dom';

const SubmitReview = ({ businessId, businessName, onClose, onSuccess }) => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    rating: 0,
    title: '',
    comment: '',
    categories: {
      communication: 0,
      transparency: 0,
      professionalism: 0,
      responsiveness: 0
    }
  });
  const [hoveredRating, setHoveredRating] = useState(0);
  const [hoveredCategory, setHoveredCategory] = useState({ category: null, rating: 0 });
  const [submitting, setSubmitting] = useState(false);

  const handleRatingClick = (rating) => {
    setFormData(prev => ({ ...prev, rating }));
  };

  const handleCategoryRating = (category, rating) => {
    setFormData(prev => ({
      ...prev,
      categories: {
        ...prev.categories,
        [category]: rating
      }
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (formData.rating === 0) {
      toast.error('Please provide an overall rating');
      return;
    }

    if (!formData.title.trim()) {
      toast.error('Please provide a review title');
      return;
    }

    if (!formData.comment.trim()) {
      toast.error('Please write a review');
      return;
    }

    if (formData.comment.trim().length < 50) {
      toast.error('Review must be at least 50 characters');
      return;
    }

    try {
      setSubmitting(true);
      await API.post('/reviews/create', {
        businessId,
        ...formData
      });

      toast.success('Review submitted successfully! It will be reviewed by admins.');

      if (onSuccess) {
        onSuccess();
      }

      if (onClose) {
        onClose();
      } else {
        navigate('/dashboard/investor');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit review');
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const renderStars = (currentRating, onHover, onLeave, onClick, activeRating) => {
    return (
      <div className="flex items-center space-x-1">
        {[1, 2, 3, 4, 5].map(star => (
          <FaStar
            key={star}
            className={`cursor-pointer text-2xl transition-colors ${
              star <= (activeRating || currentRating)
                ? 'text-yellow-400'
                : 'text-gray-300'
            }`}
            onMouseEnter={() => onHover && onHover(star)}
            onMouseLeave={() => onLeave && onLeave()}
            onClick={() => onClick(star)}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-2xl p-6 max-w-2xl w-full max-h-screen overflow-y-auto">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-2xl font-bold text-gray-800">Write a Review</h2>
          {onClose && (
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <FaTimes size={24} />
            </button>
          )}
        </div>
        
        <p className="text-gray-600 mb-6">Share your experience with {businessName}</p>

        <form onSubmit={handleSubmit}>
          {/* Overall Rating */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Overall Rating <span className="text-red-500">*</span>
            </label>
            {renderStars(
              formData.rating,
              setHoveredRating,
              () => setHoveredRating(0),
              handleRatingClick,
              hoveredRating
            )}
            {formData.rating > 0 && (
              <p className="text-sm text-gray-500 mt-1">{formData.rating} out of 5 stars</p>
            )}
          </div>

          {/* Review Title */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Review Title <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={formData.title}
              onChange={e => setFormData(prev => ({ ...prev, title: e.target.value }))}
              className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Summarize your experience"
              maxLength={200}
            />
            <p className="text-xs text-gray-500 mt-1">{formData.title.length}/200 characters</p>
          </div>

          {/* Review Comment */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Your Review <span className="text-red-500">*</span>
            </label>
            <textarea
              value={formData.comment}
              onChange={e => setFormData(prev => ({ ...prev, comment: e.target.value }))}
              className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              rows="6"
              placeholder="Share details about your experience with this business..."
              maxLength={2000}
            />
            <p className="text-xs text-gray-500 mt-1">
              {formData.comment.length}/2000 characters (minimum 50)
            </p>
          </div>

          {/* Category Ratings */}
          <div className="mb-6">
            <h3 className="text-sm font-medium text-gray-700 mb-3">
              Rate Specific Aspects (Optional)
            </h3>
            <div className="space-y-4">
              {Object.entries({
                communication: 'Communication',
                transparency: 'Transparency',
                professionalism: 'Professionalism',
                responsiveness: 'Responsiveness'
              }).map(([key, label]) => (
                <div key={key}>
                  <label className="block text-sm text-gray-600 mb-1">{label}</label>
                  {renderStars(
                    formData.categories[key],
                    rating => setHoveredCategory({ category: key, rating }),
                    () => setHoveredCategory({ category: null, rating: 0 }),
                    rating => handleCategoryRating(key, rating),
                    hoveredCategory.category === key ? hoveredCategory.rating : 0
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Review Guidelines */}
          <div className="mb-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
            <h4 className="font-semibold text-blue-800 mb-2">Review Guidelines</h4>
            <ul className="text-sm text-blue-700 space-y-1">
              <li>• Be honest and constructive in your feedback</li>
              <li>• Focus on your actual experience with the business</li>
              <li>• Avoid offensive language or personal attacks</li>
              <li>• All reviews are subject to admin approval</li>
            </ul>
          </div>

          {/* Action Buttons */}
          <div className="flex space-x-3">
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 bg-blue-600 text-white py-3 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {submitting ? 'Submitting...' : 'Submit Review'}
            </button>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                className="px-6 bg-gray-200 text-gray-700 py-3 rounded-lg font-medium hover:bg-gray-300 disabled:opacity-50 transition-colors"
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};

export default SubmitReview;