// routes/passwordResetRoutes.js
import express from 'express';
import {
  requestPasswordReset,
  verifyResetCode,
  resetPassword
} from '../controllers/passwordResetController.js';

const router = express.Router();

// Request password reset - sends email with code
router.post('/request', requestPasswordReset);

// Verify the reset code
router.post('/verify', verifyResetCode);

// Reset password with verified token
router.post('/reset', resetPassword);

export default router;