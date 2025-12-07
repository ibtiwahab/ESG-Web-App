// routes/investorRoutes.js - FINAL FIX with correct DELETE route
import express from 'express';
import {
  getSavedBusinesses,
  saveBusiness,
  removeSavedBusiness,
  checkSaved,
  getInterests,
  expressInterest,
  checkInterest,
  getInterestAnalytics,
  getBusinessInterestCount,
  updateInterestStatus
} from '../controllers/investorController.js';
import { protect, authorizeRoles } from '../middleware/authMiddleware.js';

const router = express.Router();

// All routes are protected and require investor role
router.use(protect);
router.use(authorizeRoles('investor'));

// Saved businesses routes
router.get('/saved', getSavedBusinesses);
router.post('/saved', saveBusiness);
router.delete('/saved/:businessId', removeSavedBusiness); // ← FIXED: Use businessId parameter
router.get('/saved/check/:businessId', checkSaved);

// Interest routes
router.get('/interests', getInterests);
router.post('/interests', expressInterest);
router.get('/interests/check/:businessId', checkInterest); // CRITICAL FOR REVIEWS
router.patch('/interests/:id/status', updateInterestStatus);

// Analytics routes
router.get('/analytics', getInterestAnalytics);
router.get('/analytics/business/:businessId', getBusinessInterestCount);

export default router;