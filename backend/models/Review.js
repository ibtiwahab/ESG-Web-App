// models/Review.js
// Business review system with multi-category ratings and admin moderation

import mongoose from 'mongoose';

const ReviewSchema = new mongoose.Schema({
  business: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Post',
    required: true,
    index: true
  },
  investor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  // Review content
  rating: {
    type: Number,
    required: true,
    min: 1,
    max: 5
  },
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200
  },
  comment: {
    type: String,
    required: true,
    trim: true,
    maxlength: 2000
  },
  // Review categories
  categories: {
    communication: { type: Number, min: 1, max: 5 },
    transparency: { type: Number, min: 1, max: 5 },
    professionalism: { type: Number, min: 1, max: 5 },
    responsiveness: { type: Number, min: 1, max: 5 }
  },
  // Review status
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending'
  },
  rejectionReason: String,
  // Admin actions
  reviewedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  reviewedAt: Date,
  // Helpful votes (for future feature)
  helpfulVotes: {
    type: Number,
    default: 0
  },
  // Flag for inappropriate content
  flagged: {
    type: Boolean,
    default: false
  },
  flagReason: String
}, { 
  timestamps: true 
});

// One review per investor per business
ReviewSchema.index({ investor: 1, business: 1 }, { unique: true });
ReviewSchema.index({ business: 1, status: 1, createdAt: -1 });
ReviewSchema.index({ status: 1, createdAt: -1 });

// Virtual for average category rating
ReviewSchema.virtual('averageCategoryRating').get(function() {
  const categories = this.categories;
  if (!categories) return null;
  
  const ratings = [
    categories.communication,
    categories.transparency,
    categories.professionalism,
    categories.responsiveness
  ].filter(r => r !== undefined && r !== null);
  
  if (ratings.length === 0) return null;
  
  return (ratings.reduce((sum, r) => sum + r, 0) / ratings.length).toFixed(1);
});

ReviewSchema.set('toJSON', { virtuals: true });
ReviewSchema.set('toObject', { virtuals: true });

export default mongoose.model('Review', ReviewSchema);