// controllers/messageController.js
// Complete messaging controller with encryption, auto-reply, and conversation management

import Message from '../models/Message.js';
import Conversation from '../models/Conversation.js';
import Post from '../models/Post.js';
import User from '../models/User.js';
import { createNotification } from './notificationController.js';

// Get or create conversation
export const getOrCreateConversation = async (req, res) => {
  const { businessId } = req.body;
  
  try {
    // Verify business exists and is approved
    const business = await Post.findOne({ 
      _id: businessId, 
      status: 'approved' 
    }).populate('createdBy', 'name email');
    
    if (!business) {
      return res.status(404).json({ message: 'Business not found or not approved' });
    }
    
    // Investors can only message business owners
    if (req.user.role !== 'investor') {
      return res.status(403).json({ message: 'Only investors can initiate conversations' });
    }
    
    // Check if conversation already exists
    let conversation = await Conversation.findOne({
      business: businessId,
      investor: req.user._id
    }).populate('investor', 'name email')
      .populate('businessOwner', 'name email')
      .populate('business', 'title businessName');
    
    // Create new conversation if it doesn't exist
    if (!conversation) {
      conversation = await Conversation.create({
        business: businessId,
        investor: req.user._id,
        businessOwner: business.createdBy._id
      });
      
      // Populate the new conversation
      conversation = await Conversation.findById(conversation._id)
        .populate('investor', 'name email')
        .populate('businessOwner', 'name email')
        .populate('business', 'title businessName');
      
      // Send notification to business owner
      await createNotification({
        recipient: business.createdBy._id,
        type: 'new_interest',
        title: 'New Investor Interest',
        message: `${req.user.name} is interested in ${business.title || business.businessName}`,
        relatedPost: businessId,
        relatedConversation: conversation._id,
        relatedUser: req.user._id,
        actionUrl: `/dashboard/messages/${conversation._id}`
      });
    }
    
    res.status(200).json(conversation);
  } catch (err) {
    console.error('Error in getOrCreateConversation:', err);
    res.status(500).json({ 
      message: 'Failed to get conversation', 
      error: err.message 
    });
  }
};

// Get all conversations for current user
export const getUserConversations = async (req, res) => {
  try {
    const query = req.user.role === 'investor' 
      ? { investor: req.user._id }
      : { businessOwner: req.user._id };
    
    const conversations = await Conversation.find(query)
      .populate('investor', 'name email')
      .populate('businessOwner', 'name email')
      .populate('business', 'title businessName industry')
      .sort({ 'lastMessage.timestamp': -1, updatedAt: -1 });
    
    res.status(200).json(conversations);
  } catch (err) {
    console.error('Error fetching conversations:', err);
    res.status(500).json({ 
      message: 'Failed to fetch conversations', 
      error: err.message 
    });
  }
};

// Send message
export const sendMessage = async (req, res) => {
  const { conversationId, content } = req.body;
  
  try {
    // Validate input
    if (!content || !content.trim()) {
      return res.status(400).json({ message: 'Message content is required' });
    }
    
    // Find conversation
    const conversation = await Conversation.findById(conversationId)
      .populate('businessOwner', 'name email');
    
    if (!conversation) {
      return res.status(404).json({ message: 'Conversation not found' });
    }
    
    // Verify user is part of this conversation
    const isInvestor = conversation.investor.toString() === req.user._id.toString();
    const isBusinessOwner = conversation.businessOwner._id.toString() === req.user._id.toString();
    
    if (!isInvestor && !isBusinessOwner) {
      return res.status(403).json({ message: 'Not authorized to send messages in this conversation' });
    }
    
    // Determine recipient
    const recipientId = isInvestor 
      ? conversation.businessOwner._id 
      : conversation.investor;
    
    // Encrypt message
    const { encryptedContent, iv } = Message.encryptMessage(content.trim());
    
    // Create message
    const message = await Message.create({
      conversation: conversationId,
      sender: req.user._id,
      recipient: recipientId,
      business: conversation.business,
      encryptedContent,
      iv
    });
    
    // Update conversation
    conversation.lastMessage = {
      encryptedContent,
      iv,
      sender: req.user._id,
      timestamp: new Date()
    };
    
    // Update unread count for recipient
    if (isInvestor) {
      conversation.unreadCount.businessOwner += 1;
    } else {
      conversation.unreadCount.investor += 1;
    }
    
    await conversation.save();
    
    // Send notification to recipient
    await createNotification({
      recipient: recipientId,
      type: 'new_message',
      title: 'New Message',
      message: `You have a new message from ${req.user.name}`,
      relatedConversation: conversationId,
      relatedUser: req.user._id,
      actionUrl: `/dashboard/messages/${conversationId}`
    });
    
    // Send auto-reply if business owner hasn't sent auto-reply yet
    if (isInvestor && conversation.autoReplyEnabled && !conversation.autoReplySent) {
      const autoReplyContent = `Thank you for your interest! I've received your message and will respond within 24 hours.`;
      const { encryptedContent: autoEncrypted, iv: autoIv } = Message.encryptMessage(autoReplyContent);
      
      const autoReply = await Message.create({
        conversation: conversationId,
        sender: recipientId,
        recipient: req.user._id,
        business: conversation.business,
        encryptedContent: autoEncrypted,
        iv: autoIv,
        isAutoReply: true
      });
      
      conversation.autoReplySent = true;
      await conversation.save();
      
      // Return both messages
      const populatedMessage = await Message.findById(message._id)
        .populate('sender', 'name email')
        .populate('recipient', 'name email');
      
      const populatedAutoReply = await Message.findById(autoReply._id)
        .populate('sender', 'name email')
        .populate('recipient', 'name email');
      
      return res.status(201).json({
        message: populatedMessage,
        autoReply: populatedAutoReply
      });
    }
    
    // Populate and return message
    const populatedMessage = await Message.findById(message._id)
      .populate('sender', 'name email')
      .populate('recipient', 'name email');
    
    res.status(201).json({ message: populatedMessage });
  } catch (err) {
    console.error('Error sending message:', err);
    res.status(500).json({ 
      message: 'Failed to send message', 
      error: err.message 
    });
  }
};

// Get messages for a conversation
export const getConversationMessages = async (req, res) => {
  const { conversationId } = req.params;
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 50;
  const skip = (page - 1) * limit;
  
  try {
    // Find conversation and verify access
    const conversation = await Conversation.findById(conversationId);
    
    if (!conversation) {
      return res.status(404).json({ message: 'Conversation not found' });
    }
    
    // Verify user is part of this conversation
    const isInvestor = conversation.investor.toString() === req.user._id.toString();
    const isBusinessOwner = conversation.businessOwner.toString() === req.user._id.toString();
    
    if (!isInvestor && !isBusinessOwner) {
      return res.status(403).json({ message: 'Not authorized to view this conversation' });
    }
    
    // Get messages (excluding deleted by current user)
    const messages = await Message.find({
      conversation: conversationId,
      deletedBy: { $ne: req.user._id }
    })
      .populate('sender', 'name email')
      .populate('recipient', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);
    
    // Decrypt messages
    const decryptedMessages = messages.map(msg => {
      const messageObj = msg.toObject();
      try {
        messageObj.content = msg.decrypt();
        delete messageObj.encryptedContent;
        delete messageObj.iv;
      } catch (err) {
        console.error('Failed to decrypt message:', err);
        messageObj.content = '[Unable to decrypt message]';
      }
      return messageObj;
    });
    
    // Mark messages as read
    await Message.updateMany(
      {
        conversation: conversationId,
        recipient: req.user._id,
        isRead: false
      },
      {
        $set: { isRead: true, readAt: new Date() }
      }
    );
    
    // Reset unread count
    if (isInvestor) {
      conversation.unreadCount.investor = 0;
    } else {
      conversation.unreadCount.businessOwner = 0;
    }
    await conversation.save();
    
    // Get total count
    const total = await Message.countDocuments({
      conversation: conversationId,
      deletedBy: { $ne: req.user._id }
    });
    
    res.status(200).json({
      messages: decryptedMessages.reverse(), // Return in chronological order
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (err) {
    console.error('Error fetching messages:', err);
    res.status(500).json({ 
      message: 'Failed to fetch messages', 
      error: err.message 
    });
  }
};

// Mark conversation as read
export const markConversationAsRead = async (req, res) => {
  const { conversationId } = req.params;
  
  try {
    const conversation = await Conversation.findById(conversationId);
    
    if (!conversation) {
      return res.status(404).json({ message: 'Conversation not found' });
    }
    
    // Update unread messages
    await Message.updateMany(
      {
        conversation: conversationId,
        recipient: req.user._id,
        isRead: false
      },
      {
        $set: { isRead: true, readAt: new Date() }
      }
    );
    
    // Reset unread count
    const isInvestor = conversation.investor.toString() === req.user._id.toString();
    if (isInvestor) {
      conversation.unreadCount.investor = 0;
    } else {
      conversation.unreadCount.businessOwner = 0;
    }
    
    await conversation.save();
    
    res.status(200).json({ message: 'Conversation marked as read' });
  } catch (err) {
    console.error('Error marking conversation as read:', err);
    res.status(500).json({ 
      message: 'Failed to mark conversation as read', 
      error: err.message 
    });
  }
};

// Delete message (soft delete)
export const deleteMessage = async (req, res) => {
  const { messageId } = req.params;
  
  try {
    const message = await Message.findById(messageId);
    
    if (!message) {
      return res.status(404).json({ message: 'Message not found' });
    }
    
    // Verify user is sender
    if (message.sender.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to delete this message' });
    }
    
    // Add user to deletedBy array
    if (!message.deletedBy.includes(req.user._id)) {
      message.deletedBy.push(req.user._id);
      await message.save();
    }
    
    res.status(200).json({ message: 'Message deleted successfully' });
  } catch (err) {
    console.error('Error deleting message:', err);
    res.status(500).json({ 
      message: 'Failed to delete message', 
      error: err.message 
    });
  }
};

// Archive conversation
export const archiveConversation = async (req, res) => {
  const { conversationId } = req.params;
  
  try {
    const conversation = await Conversation.findById(conversationId);
    
    if (!conversation) {
      return res.status(404).json({ message: 'Conversation not found' });
    }
    
    // Verify user is part of conversation
    const isInvestor = conversation.investor.toString() === req.user._id.toString();
    const isBusinessOwner = conversation.businessOwner.toString() === req.user._id.toString();
    
    if (!isInvestor && !isBusinessOwner) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    
    conversation.status = 'archived';
    await conversation.save();
    
    res.status(200).json({ message: 'Conversation archived successfully' });
  } catch (err) {
    console.error('Error archiving conversation:', err);
    res.status(500).json({ 
      message: 'Failed to archive conversation', 
      error: err.message 
    });
  }
};

// Get unread message count
export const getUnreadCount = async (req, res) => {
  try {
    const query = req.user.role === 'investor'
      ? { investor: req.user._id }
      : { businessOwner: req.user._id };
    
    const conversations = await Conversation.find(query);
    
    const totalUnread = conversations.reduce((sum, conv) => {
      return sum + (req.user.role === 'investor' 
        ? conv.unreadCount.investor 
        : conv.unreadCount.businessOwner);
    }, 0);
    
    res.status(200).json({ unreadCount: totalUnread });
  } catch (err) {
    console.error('Error getting unread count:', err);
    res.status(500).json({ 
      message: 'Failed to get unread count', 
      error: err.message 
    });
  }
};