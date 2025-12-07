import express from 'express';
import {
  createPost,
  getAllPosts,
  getPostById,
  getPendingPosts,
  reviewPost,
  getOwnPosts,
  getReviewHistory,
  deletePost,
  updatePost,
  getESGSummary
} from '../controllers/postController.js';
import { protect, authorizeRoles } from '../middleware/authMiddleware.js';
import { upload } from '../config/cloudinaryConfig.js';

const router = express.Router();

// Public routes (no authentication required)
router.get('/', getAllPosts);
router.get('/:id', getPostById);

// ESG routes (can be public or protected based on your needs)
router.get('/admin/esg/summary', getESGSummary);

// CRITICAL FIX: Apply protect middleware FIRST, then authorize, then upload
// The order MUST be: protect → authorizeRoles → upload → controller

// Business owner routes - CORRECT ORDER
router.post('/create', 
  protect,                                      // 1. Authenticate user
  authorizeRoles('business_owner'),             // 2. Check role
  upload.single('image'),                       // 3. Handle file upload
  createPost                                    // 4. Create post
);

router.get('/user/posts', 
  protect,                                      // Must be authenticated
  getOwnPosts
);

router.delete('/:id', 
  protect,                                      // Must be authenticated
  authorizeRoles('business_owner'),             // Must be business owner
  deletePost
);

router.put('/:id', 
  protect,                                      // 1. Authenticate
  authorizeRoles('business_owner'),             // 2. Authorize
  upload.single('image'),                       // 3. Upload
  updatePost                                    // 4. Update
);

// Admin routes
router.get('/admin/pending', 
  protect,                                      // Must be authenticated
  authorizeRoles('admin', 'superadmin'),        // Must be admin
  getPendingPosts
);

router.put('/admin/review/:id', 
  protect,                                      // Must be authenticated
  authorizeRoles('admin', 'superadmin'),        // Must be admin
  reviewPost
);

// Super admin routes
router.get('/admin/history', 
  protect,                                      // Must be authenticated
  authorizeRoles('superadmin'),                 // Must be superadmin
  getReviewHistory
);

export default router;