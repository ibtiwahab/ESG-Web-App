// controllers/reviewController.js - PART 1
import Review from '../models/Review.js';
import Post from '../models/Post.js';
import Interest from '../models/Interest.js';
import User from '../models/User.js';
import { createNotification } from './notificationController.js';

export const createReview = async (req, res) => {
  const { businessId, rating, title, comment, categories } = req.body;
  
  try {
    if (req.user.role !== 'investor') {
      return res.status(403).json({ message: 'Only investors can submit reviews' });
    }
    
    const business = await Post.findOne({ _id: businessId, status: 'approved' })
      .populate('createdBy', 'name email');
    
    if (!business) {
      return res.status(404).json({ message: 'Business not found or not approved' });
    }
    
    const hasInterest = await Interest.findOne({
      investor: req.user._id,
      business: businessId
    });
    
    if (!hasInterest) {
      return res.status(403).json({ 
        message: 'You can only review businesses you have expressed interest in' 
      });
    }
    
    const existingReview = await Review.findOne({
      investor: req.user._id,
      business: businessId
    });
    
    if (existingReview) {
      return res.status(400).json({ message: 'You have already reviewed this business' });
    }
    
    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({ message: 'Rating must be between 1 and 5' });
    }
    
    const review = await Review.create({
      business: businessId,
      investor: req.user._id,
      rating,
      title: title.trim(),
      comment: comment.trim(),
      categories: categories || {},
      status: 'pending'
    });
    
    const admins = await User.find({ role: { $in: ['admin', 'superadmin'] } });
    
    for (const admin of admins) {
      await createNotification({
        recipient: admin._id,
        type: 'new_review',
        title: 'New Review Submitted',
        message: `${req.user.name} submitted a review for ${business.title || business.businessName}`,
        relatedPost: businessId,
        relatedUser: req.user._id,
        actionUrl: `/dashboard/pending-reviews`
      });
    }
    
    const populatedReview = await Review.findById(review._id)
      .populate('investor', 'name email')
      .populate('business', 'title businessName');
    
    res.status(201).json(populatedReview);
  } catch (err) {
    console.error('Error creating review:', err);
    res.status(500).json({ message: 'Failed to create review', error: err.message });
  }
};

export const getBusinessReviews = async (req, res) => {
  const { businessId } = req.params;
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const skip = (page - 1) * limit;
  
  try {
    const reviews = await Review.find({ business: businessId, status: 'approved' })
      .populate('investor', 'name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);
    
    const total = await Review.countDocuments({ business: businessId, status: 'approved' });
    
    const stats = await Review.aggregate([
      { $match: { business: businessId, status: 'approved' } },
      {
        $group: {
          _id: null,
          averageRating: { $avg: '$rating' },
          totalReviews: { $sum: 1 },
          ratings: {
            $push: {
              communication: '$categories.communication',
              transparency: '$categories.transparency',
              professionalism: '$categories.professionalism',
              responsiveness: '$categories.responsiveness'
            }
          }
        }
      }
    ]);
    
    const reviewStats = stats.length > 0 ? {
      averageRating: parseFloat(stats[0].averageRating.toFixed(1)),
      totalReviews: stats[0].totalReviews,
      categoryAverages: {
        communication: calculateCategoryAverage(stats[0].ratings, 'communication'),
        transparency: calculateCategoryAverage(stats[0].ratings, 'transparency'),
        professionalism: calculateCategoryAverage(stats[0].ratings, 'professionalism'),
        responsiveness: calculateCategoryAverage(stats[0].ratings, 'responsiveness')
      }
    } : {
      averageRating: 0,
      totalReviews: 0,
      categoryAverages: {}
    };
    
    res.status(200).json({
      reviews,
      stats: reviewStats,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (err) {
    console.error('Error fetching business reviews:', err);
    res.status(500).json({ message: 'Failed to fetch reviews', error: err.message });
  }
};

const calculateCategoryAverage = (ratings, category) => {
  const values = ratings.map(r => r[category]).filter(v => v !== undefined && v !== null);
  if (values.length === 0) return null;
  return parseFloat((values.reduce((sum, v) => sum + v, 0) / values.length).toFixed(1));
};

// PART 2 continues...
export const getPendingReviews = async (req, res) => {
  try {
    if (!['admin', 'superadmin'].includes(req.user.role)) {
      return res.status(403).json({ message: 'Access denied. Admin privileges required.' });
    }
    
    const reviews = await Review.find({ status: 'pending' })
      .populate('investor', 'name email')
      .populate('business', 'title businessName')
      .populate('reviewedBy', 'name email')
      .sort({ createdAt: -1 });
    
    res.status(200).json(reviews);
  } catch (err) {
    console.error('Error fetching pending reviews:', err);
    res.status(500).json({ message: 'Failed to fetch pending reviews', error: err.message });
  }
};

export const reviewAction = async (req, res) => {
  const { reviewId } = req.params;
  const { action, rejectionReason } = req.body;
  
  try {
    if (!['admin', 'superadmin'].includes(req.user.role)) {
      return res.status(403).json({ message: 'Access denied. Admin privileges required.' });
    }
    
    if (!['approve', 'reject'].includes(action)) {
      return res.status(400).json({ message: 'Invalid action. Must be "approve" or "reject"' });
    }
    
    const review = await Review.findById(reviewId)
      .populate('investor', 'name email')
      .populate('business', 'title businessName');
    
    if (!review) {
      return res.status(404).json({ message: 'Review not found' });
    }
    
    if (review.status !== 'pending') {
      return res.status(400).json({ message: 'Review has already been reviewed' });
    }
    
    review.status = action === 'approve' ? 'approved' : 'rejected';
    review.reviewedBy = req.user._id;
    review.reviewedAt = new Date();
    
    if (action === 'reject' && rejectionReason) {
      review.rejectionReason = rejectionReason;
    }
    
    await review.save();
    
    await createNotification({
      recipient: review.investor._id,
      type: action === 'approve' ? 'review_approved' : 'review_rejected',
      title: action === 'approve' ? 'Review Approved' : 'Review Rejected',
      message: action === 'approve' 
        ? `Your review for ${review.business.title || review.business.businessName} has been approved`
        : `Your review for ${review.business.title || review.business.businessName} was rejected${rejectionReason ? `: ${rejectionReason}` : ''}`,
      relatedPost: review.business._id,
      actionUrl: `/post/${review.business._id}`
    });
    
    const populatedReview = await Review.findById(review._id)
      .populate('investor', 'name email')
      .populate('business', 'title businessName')
      .populate('reviewedBy', 'name email');
    
    res.status(200).json(populatedReview);
  } catch (err) {
    console.error('Error reviewing review:', err);
    res.status(500).json({ message: 'Failed to process review action', error: err.message });
  }
};

export const deleteReview = async (req, res) => {
  const { reviewId } = req.params;
  
  try {
    if (!['admin', 'superadmin'].includes(req.user.role)) {
      return res.status(403).json({ message: 'Access denied. Admin privileges required.' });
    }
    
    const review = await Review.findByIdAndDelete(reviewId);
    
    if (!review) {
      return res.status(404).json({ message: 'Review not found' });
    }
    
    res.status(200).json({ message: 'Review deleted successfully' });
  } catch (err) {
    console.error('Error deleting review:', err);
    res.status(500).json({ message: 'Failed to delete review', error: err.message });
  }
};

export const getMyReviews = async (req, res) => {
  try {
    if (req.user.role !== 'investor') {
      return res.status(403).json({ message: 'Only investors can view their reviews' });
    }
    
    const reviews = await Review.find({ investor: req.user._id })
      .populate('business', 'title businessName industry')
      .populate('reviewedBy', 'name email')
      .sort({ createdAt: -1 });
    
    res.status(200).json(reviews);
  } catch (err) {
    console.error('Error fetching user reviews:', err);
    res.status(500).json({ message: 'Failed to fetch your reviews', error: err.message });
  }
};

export const flagReview = async (req, res) => {
  const { reviewId } = req.params;
  const { reason } = req.body;
  
  try {
    const review = await Review.findById(reviewId);
    
    if (!review) {
      return res.status(404).json({ message: 'Review not found' });
    }
    
    review.flagged = true;
    review.flagReason = reason || 'Flagged by user';
    await review.save();
    
    const admins = await User.find({ role: { $in: ['admin', 'superadmin'] } });
    
    for (const admin of admins) {
      await createNotification({
        recipient: admin._id,
        type: 'new_review',
        title: 'Review Flagged',
        message: `A review has been flagged for inappropriate content`,
        relatedPost: review.business,
        actionUrl: `/dashboard/pending-reviews`
      });
    }
    
    res.status(200).json({ message: 'Review flagged successfully' });
  } catch (err) {
    console.error('Error flagging review:', err);
    res.status(500).json({ message: 'Failed to flag review', error: err.message });
  }
};

export const getReviewHistory = async (req, res) => {
  try {
    if (!['admin', 'superadmin'].includes(req.user.role)) {
      return res.status(403).json({ message: 'Access denied. Admin privileges required.' });
    }
    
    const reviews = await Review.find({ status: { $in: ['approved', 'rejected'] } })
      .populate('investor', 'name email')
      .populate('business', 'title businessName')
      .populate('reviewedBy', 'name email')
      .sort({ reviewedAt: -1 });
    
    res.status(200).json(reviews);
  } catch (err) {
    console.error('Error fetching review history:', err);
    res.status(500).json({ message: 'Failed to fetch review history', error: err.message });
  }
};