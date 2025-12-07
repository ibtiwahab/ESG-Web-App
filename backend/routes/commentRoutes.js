import express from 'express';
import {
  addComment,
  getComments,
  getCommentById,
  updateComment,
  deleteComment,
  getCommentCount
} from '../controllers/commentController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// Public routes
router.get('/:postId', getComments); // Get all comments for a post
router.get('/single/:id', getCommentById); // Get a single comment by ID
router.get('/count/:postId', getCommentCount); // Get comment count for a post

// Protected routes (require authentication)
router.post('/', protect, addComment); // Add a new comment or reply
router.put('/:id', protect, updateComment); // Update a comment (author only)
router.delete('/:id', protect, deleteComment); // Delete a comment (author or admin)

export default router;