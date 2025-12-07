// routes/messageRoutes.js
// FIXED: Corrected route paths for consistency

import express from 'express';
import {
  getOrCreateConversation,
  getUserConversations,
  sendMessage,
  getConversationMessages,
  markConversationAsRead,
  deleteMessage,
  archiveConversation,
  getUnreadCount
} from '../controllers/messageController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

// Conversation routes
router.post('/conversations/create', getOrCreateConversation);
router.get('/conversations', getUserConversations);

// Message routes
router.post('/send', sendMessage);
router.get('/conversation/:conversationId', getConversationMessages);  // FIXED
router.put('/conversation/:conversationId/read', markConversationAsRead);  // FIXED
router.put('/conversation/:conversationId/archive', archiveConversation);  // FIXED
router.delete('/message/:messageId', deleteMessage);
router.get('/unread/count', getUnreadCount);

export default router;