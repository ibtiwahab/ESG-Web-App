// routes/reviewRoutes.js
import express from 'express';
import {
  createReview,
  getBusinessReviews,
  getPendingReviews,
  reviewAction,
  deleteReview,
  getMyReviews,
  flagReview,
  getReviewHistory
} from '../controllers/reviewController.js';
import { protect, adminOnly } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/business/:businessId', getBusinessReviews);

router.use(protect);

router.post('/create', createReview);
router.get('/my-reviews', getMyReviews);
router.put('/:reviewId/flag', flagReview);

router.get('/pending', adminOnly, getPendingReviews);
router.get('/history', adminOnly, getReviewHistory);
router.put('/:reviewId/action', adminOnly, reviewAction);
router.delete('/:reviewId', adminOnly, deleteReview);

export default router;