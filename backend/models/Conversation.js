// models/Conversation.js
import mongoose from 'mongoose';

const ConversationSchema = new mongoose.Schema({
  business: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Post',
    required: true
  },
  investor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  businessOwner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  lastMessage: {
    encryptedContent: String,
    iv: String,
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    timestamp: Date
  },
  status: {
    type: String,
    enum: ['active', 'archived', 'blocked'],
    default: 'active'
  },
  autoReplyEnabled: {
    type: Boolean,
    default: true
  },
  autoReplySent: {
    type: Boolean,
    default: false
  },
  unreadCount: {
    investor: { type: Number, default: 0 },
    businessOwner: { type: Number, default: 0 }
  }
}, { 
  timestamps: true 
});

ConversationSchema.index({ investor: 1, business: 1 }, { unique: true });
ConversationSchema.index({ businessOwner: 1, status: 1 });

export default mongoose.model('Conversation', ConversationSchema);