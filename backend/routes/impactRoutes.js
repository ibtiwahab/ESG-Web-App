import express from 'express';
import { protect, authorizeRoles } from '../middleware/authMiddleware.js';
import { 
  getImpactData, 
  exportImpactData, 
  getImpactAnalytics,
  createImpactRecord,
  syncImpactRecords 
} from '../controllers/impactController.js';

const router = express.Router();

// All routes require authentication
router.use(protect);

/**
 * GET /api/impact
 * Get impact data based on user role
 * - business_owner: sees only their businesses
 * - investor: sees approved businesses
 * - admin/superadmin: sees all
 */
router.get('/', 
  authorizeRoles('business_owner', 'investor', 'admin', 'superadmin'), 
  getImpactData
);

/**
 * GET /api/impact/export?format=csv|json
 * Export impact data in CSV or JSON format
 * - business_owner: exports only their businesses
 * - investor: exports approved businesses
 * - admin/superadmin: exports all
 */
router.get('/export', 
  authorizeRoles('business_owner', 'investor', 'admin', 'superadmin'), 
  exportImpactData
);

/**
 * GET /api/impact/analytics
 * Get aggregated analytics and trend data
 * - business_owner: analytics for their businesses
 * - investor: analytics for approved businesses
 * - admin/superadmin: analytics for all
 */
router.get('/analytics', 
  authorizeRoles('business_owner', 'investor', 'admin', 'superadmin'), 
  getImpactAnalytics
);

/**
 * POST /api/impact
 * Create a new impact record
 * - Only admins and business owners (for their own businesses) can create
 */
router.post('/', 
  authorizeRoles('business_owner', 'admin', 'superadmin'), 
  createImpactRecord
);

/**
 * POST /api/impact/sync
 * Sync impact records from approved posts
 * - Only admins can trigger sync
 */
router.post('/sync', 
  authorizeRoles('admin', 'superadmin'), 
  syncImpactRecords
);

export default router;