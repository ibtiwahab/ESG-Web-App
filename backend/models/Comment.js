// models/Comment.js
// FIXED: Changed userId to user for consistency with frontend

import mongoose from 'mongoose';

const commentSchema = new mongoose.Schema({
  postId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Post', 
    required: true,
    index: true
  },
  user: {  // ← FIXED: Changed from userId to user
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  text: { 
    type: String, 
    required: true,
    trim: true,
    minlength: 1,
    maxlength: 1000
  },
  parentComment: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Comment', 
    default: null 
  },
  isEdited: {
    type: Boolean,
    default: false
  }
}, { 
  timestamps: true
});

commentSchema.index({ parentComment: 1 });

commentSchema.virtual('repliesCount', {
  ref: 'Comment',
  localField: '_id',
  foreignField: 'parentComment',
  count: true
});

export default mongoose.model('Comment', commentSchema);