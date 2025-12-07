// models/Message.js
import mongoose from 'mongoose';
import crypto from 'crypto';

const MessageSchema = new mongoose.Schema({
  conversation: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Conversation',
    required: true,
    index: true
  },
  sender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  recipient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  business: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Post',
    required: true
  },
  encryptedContent: {
    type: String,
    required: true
  },
  iv: {
    type: String,
    required: true
  },
  isRead: {
    type: Boolean,
    default: false
  },
  isAutoReply: {
    type: Boolean,
    default: false
  },
  readAt: Date,
  deletedBy: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }]
}, { 
  timestamps: true 
});

MessageSchema.index({ conversation: 1, createdAt: -1 });
MessageSchema.index({ sender: 1, recipient: 1 });
MessageSchema.index({ recipient: 1, isRead: 1 });

MessageSchema.statics.encryptMessage = function(text) {
  const algorithm = 'aes-256-cbc';
  const key = Buffer.from(process.env.MESSAGE_ENCRYPTION_KEY || crypto.randomBytes(32).toString('hex').slice(0, 32), 'utf8');
  const iv = crypto.randomBytes(16);
  
  const cipher = crypto.createCipheriv(algorithm, key, iv);
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  
  return {
    encryptedContent: encrypted,
    iv: iv.toString('hex')
  };
};

MessageSchema.statics.decryptMessage = function(encryptedContent, ivHex) {
  const algorithm = 'aes-256-cbc';
  const key = Buffer.from(process.env.MESSAGE_ENCRYPTION_KEY || crypto.randomBytes(32).toString('hex').slice(0, 32), 'utf8');
  const iv = Buffer.from(ivHex, 'hex');
  
  const decipher = crypto.createDecipheriv(algorithm, key, iv);
  let decrypted = decipher.update(encryptedContent, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  
  return decrypted;
};

MessageSchema.methods.decrypt = function() {
  return MessageSchema.statics.decryptMessage(this.encryptedContent, this.iv);
};

export default mongoose.model('Message', MessageSchema);