// controllers/commentController.js
// FIXED: Changed all userId references to user

import Comment from '../models/Comment.js';
import Post from '../models/Post.js';
import mongoose from 'mongoose';

export const addComment = async (req, res) => {
  try {
    const { postId, text, parentComment } = req.body;

    if (!postId || !text || text.trim().length === 0) {
      return res.status(400).json({ message: 'Post ID and comment text are required' });
    }

    const post = await Post.findById(postId);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    if (parentComment) {
      const parentCommentExists = await Comment.findById(parentComment);
      if (!parentCommentExists) {
        return res.status(404).json({ message: 'Parent comment not found' });
      }
    }

    const comment = await Comment.create({
      postId,
      text: text.trim(),
      parentComment: parentComment || null,
      user: req.user._id,  // ← FIXED: Changed from userId
    });

    const populatedComment = await Comment.findById(comment._id)
      .populate('user', 'name email role')  // ← FIXED
      .lean();

    res.status(201).json(populatedComment);
  } catch (err) {
    console.error('Error adding comment:', err);
    res.status(500).json({ message: 'Failed to add comment', error: err.message });
  }
};

export const getComments = async (req, res) => {
  try {
    const { postId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(postId)) {
      return res.status(400).json({ message: 'Invalid post ID' });
    }

    const comments = await Comment.find({ postId })
      .populate('user', 'name email role')  // ← FIXED
      .sort({ createdAt: -1 })
      .lean();

    const commentMap = {};
    const topLevelComments = [];

    comments.forEach(comment => {
      comment.replies = [];
      commentMap[comment._id] = comment;
    });

    comments.forEach(comment => {
      if (comment.parentComment) {
        const parent = commentMap[comment.parentComment];
        if (parent) {
          parent.replies.push(comment);
        }
      } else {
        topLevelComments.push(comment);
      }
    });

    topLevelComments.forEach(comment => {
      if (comment.replies.length > 0) {
        comment.replies.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
      }
    });

    res.status(200).json(topLevelComments);
  } catch (err) {
    console.error('Error fetching comments:', err);
    res.status(500).json({ message: 'Failed to fetch comments', error: err.message });
  }
};

export const getCommentById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid comment ID' });
    }

    const comment = await Comment.findById(id)
      .populate('user', 'name email role')  // ← FIXED
      .populate('parentComment')
      .lean();

    if (!comment) {
      return res.status(404).json({ message: 'Comment not found' });
    }

    res.status(200).json(comment);
  } catch (err) {
    console.error('Error fetching comment:', err);
    res.status(500).json({ message: 'Failed to fetch comment', error: err.message });
  }
};

export const updateComment = async (req, res) => {
  try {
    const { id } = req.params;
    const { text } = req.body;

    if (!text || text.trim().length === 0) {
      return res.status(400).json({ message: 'Comment text is required' });
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid comment ID' });
    }

    const comment = await Comment.findById(id);

    if (!comment) {
      return res.status(404).json({ message: 'Comment not found' });
    }

    // FIXED: Changed from userId to user
    if (comment.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You can only edit your own comments' });
    }

    comment.text = text.trim();
    comment.isEdited = true;
    await comment.save();

    const updatedComment = await Comment.findById(comment._id)
      .populate('user', 'name email role')  // ← FIXED
      .lean();

    res.status(200).json(updatedComment);
  } catch (err) {
    console.error('Error updating comment:', err);
    res.status(500).json({ message: 'Failed to update comment', error: err.message });
  }
};

export const deleteComment = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid comment ID' });
    }

    const comment = await Comment.findById(id);

    if (!comment) {
      return res.status(404).json({ message: 'Comment not found' });
    }

    // FIXED: Changed from userId to user
    const isAuthor = comment.user.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin' || req.user.role === 'superadmin';

    if (!isAuthor && !isAdmin) {
      return res.status(403).json({ message: 'You can only delete your own comments' });
    }

    await Comment.deleteMany({ 
      $or: [
        { _id: id },
        { parentComment: id }
      ]
    });

    res.status(200).json({ message: 'Comment deleted successfully' });
  } catch (err) {
    console.error('Error deleting comment:', err);
    res.status(500).json({ message: 'Failed to delete comment', error: err.message });
  }
};

export const getCommentCount = async (req, res) => {
  try {
    const { postId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(postId)) {
      return res.status(400).json({ message: 'Invalid post ID' });
    }

    const count = await Comment.countDocuments({ postId });

    res.status(200).json({ count });
  } catch (err) {
    console.error('Error getting comment count:', err);
    res.status(500).json({ message: 'Failed to get comment count', error: err.message });
  }
};