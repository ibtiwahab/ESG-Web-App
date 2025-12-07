import Post from '../models/Post.js';
import User from '../models/User.js';
import mongoose from 'mongoose';
import { deleteImage } from '../config/cloudinaryConfig.js';

// ESG Score Calculation Function
const calculateESGScore = (post) => {
  const industryFactor = ["Renewable Energy", "Technology", "Education"].includes(post.industry) ? 1 : 
                         ["Construction", "Manufacturing"].includes(post.industry) ? 0.5 : 0.7;
  const investmentSustainability = post.investmentNeeded > 2000000 ? 1 : 
                                   post.investmentNeeded > 500000 ? 0.8 : 0.6;
  const locationFactor = /green|eco|sustainable/i.test(post.location) ? 1 : 
                        /urban|city/i.test(post.location) ? 0.7 : 0.5;

  const E = (industryFactor * 0.5 + investmentSustainability * 0.3 + locationFactor * 0.2) * 10;

  const employmentFactor = post.employees >= 100 ? 1 : 
                          post.employees >= 50 ? 0.8 : 0.6;
  const diversityFactor = post.femaleEmployeesRatio >= 0.4 ? 1 : 
                         post.femaleEmployeesRatio >= 0.25 ? 0.8 : 0.5;
  const communityImpact = post.hasCSR ? 1 : 0.6;
  const S = (employmentFactor * 0.4 + diversityFactor * 0.3 + communityImpact * 0.3) * 10;

  const complianceFactor = post.isRegistered ? 1 : 0.6;
  const transparencyFactor = post.hasPublicReporting ? 1 : 0.7;
  const ethicsFactor = post.hasEthicsPolicy ? 1 : 0.6;
  const G = (complianceFactor * 0.4 + transparencyFactor * 0.4 + ethicsFactor * 0.2) * 10;

  const total = ((E * 0.4) + (S * 0.35) + (G * 0.25)) / 10;
  
  return { 
    E: +E.toFixed(1), 
    S: +S.toFixed(1), 
    G: +G.toFixed(1), 
    total: +total.toFixed(1) 
  };
};

// Create a new post with image upload
export const createPost = async (req, res) => {
  try {
    console.log('📝 [CreatePost] Request received');
    console.log('📝 [CreatePost] Body:', req.body);
    console.log('📝 [CreatePost] File:', req.file ? 'Yes' : 'No');
    console.log('📝 [CreatePost] User:', req.user ? req.user._id : 'UNDEFINED');

    // CRITICAL: Validate req.user exists
    if (!req.user || !req.user._id) {
      console.error('❌ [CreatePost] req.user is undefined or missing _id');
      return res.status(401).json({ 
        message: 'Authentication failed',
        hint: 'User not authenticated. Please log in again.',
        debug: {
          hasUser: !!req.user,
          hasUserId: !!(req.user && req.user._id)
        }
      });
    }

    const { title, businessName, description, industry, location, investmentNeeded } = req.body;
    
    // Validate required fields
    if (!title && !businessName) {
      console.error('❌ [CreatePost] Missing business name');
      return res.status(400).json({ message: 'Business name is required' });
    }
    
    if (!description) {
      console.error('❌ [CreatePost] Missing description');
      return res.status(400).json({ message: 'Description is required' });
    }
    
    if (!industry) {
      console.error('❌ [CreatePost] Missing industry');
      return res.status(400).json({ message: 'Industry is required' });
    }
    
    // Prepare image data if file was uploaded
    let imageData = { url: '', publicId: '' };
    
    if (req.file) {
      console.log('✅ [CreatePost] Image uploaded:', req.file.path);
      imageData = {
        url: req.file.path,
        publicId: req.file.filename
      };
    }

    console.log('✅ [CreatePost] Creating post with user ID:', req.user._id);

    const newPost = await Post.create({
      title: title || businessName,
      businessName: businessName || title,
      description,
      industry,
      location: location || '',
      investmentNeeded: parseInt(investmentNeeded, 10) || 0,
      image: imageData,
      createdBy: req.user._id,
      status: 'pending'
    });
    
    console.log('✅ [CreatePost] Post created successfully:', newPost._id);
    res.status(201).json(newPost);
  } catch (err) {
    console.error('❌ [CreatePost] Error:', err.message);
    console.error('❌ [CreatePost] Stack:', err.stack);
    
    // If error occurs and file was uploaded, delete it from Cloudinary
    if (req.file && req.file.filename) {
      try {
        await deleteImage(req.file.filename);
        console.log('🗑️ [CreatePost] Deleted uploaded image due to error');
      } catch (deleteErr) {
        console.error('❌ [CreatePost] Error deleting uploaded image:', deleteErr.message);
      }
    }
    
    res.status(500).json({ 
      message: 'Failed to create post', 
      error: err.message,
      details: process.env.NODE_ENV === 'development' ? err.stack : undefined
    });
  }
};

// Get all posts
export const getAllPosts = async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const skip = (page - 1) * limit;

  try {
    const posts = await Post.find({ status: 'approved' })
      .populate('createdBy', 'name email role')
      .populate('approvedBy', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);
    
    const total = await Post.countDocuments({ status: 'approved' });
    
    res.status(200).json({
      posts,
      totalPages: Math.ceil(total / limit),
      currentPage: page
    });
  } catch (err) {
    console.error('Error fetching posts:', err);
    res.status(500).json({ message: 'Failed to get posts', error: err.message });
  }
};

// Get post by ID
export const getPostById = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id)
      .populate('createdBy', 'name email role')
      .populate('approvedBy', 'name email');
    
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }
    
    res.status(200).json(post);
  } catch (err) {
    console.error('Error fetching post:', err);
    res.status(500).json({ message: 'Failed to get post', error: err.message });
  }
};

// Get pending posts for admin approval
export const getPendingPosts = async (req, res) => {
  try {
    const posts = await Post.find({ status: 'pending' })
      .populate('createdBy', 'name email role')
      .sort({ createdAt: -1 });
    
    res.status(200).json(posts);
  } catch (err) {
    console.error('Error fetching pending posts:', err);
    res.status(500).json({ message: 'Failed to get pending posts', error: err.message });
  }
};

// Approve or reject post
export const reviewPost = async (req, res) => {
  const { status, rejectionReason, esgScore } = req.body;
  
  try {
    // Validate req.user
    if (!req.user || !req.user._id) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    if (status !== 'approved' && status !== 'rejected') {
      return res.status(400).json({ message: 'Invalid status' });
    }
    
    const post = await Post.findById(req.params.id);
    
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }
    
    if (post.status !== 'pending') {
      return res.status(400).json({ message: 'Post has already been reviewed' });
    }
    
    post.status = status;
    post.approvedBy = req.user._id;
    
    if (status === 'approved') {
      const finalEsgScore = esgScore || calculateESGScore(post);
      post.esgScore = finalEsgScore;
    }
    
    if (status === 'rejected' && rejectionReason) {
      post.rejectionReason = rejectionReason;
    }
    
    await post.save();
    
    const populatedPost = await Post.findById(post._id)
      .populate('createdBy', 'name email role')
      .populate('approvedBy', 'name email');
    
    res.status(200).json(populatedPost);
  } catch (err) {
    console.error('Error reviewing post:', err);
    res.status(500).json({ message: 'Failed to review post', error: err.message });
  }
};

// Get own posts
export const getOwnPosts = async (req, res) => {
  try {
    // Validate req.user
    if (!req.user || !req.user._id) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const posts = await Post.find({ createdBy: req.user._id })
      .populate('approvedBy', 'name email')
      .sort({ createdAt: -1 });
    
    res.status(200).json(posts);
  } catch (err) {
    console.error('Error fetching own posts:', err);
    res.status(500).json({ message: 'Failed to get posts', error: err.message });
  }
};

// Get review history
export const getReviewHistory = async (req, res) => {
  try {
    const posts = await Post.find({ status: { $ne: 'pending' } })
      .populate('createdBy', 'name email role')
      .populate('approvedBy', 'name email')
      .sort({ updatedAt: -1 });
    
    res.status(200).json(posts);
  } catch (err) {
    console.error('Error fetching review history:', err);
    res.status(500).json({ message: 'Failed to get review history', error: err.message });
  }
};

// Delete a post
export const deletePost = async (req, res) => {
  try {
    // Validate req.user
    if (!req.user || !req.user._id) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const post = await Post.findById(req.params.id);
    
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }
    
    if (post.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ 
        message: 'You are not authorized to delete this post' 
      });
    }
    
    if (post.status === 'approved') {
      return res.status(400).json({ 
        message: 'Approved posts cannot be deleted' 
      });
    }
    
    // Delete image from Cloudinary if exists
    if (post.image && post.image.publicId) {
      try {
        await deleteImage(post.image.publicId);
      } catch (err) {
        console.error('Error deleting image:', err);
      }
    }
    
    await Post.findByIdAndDelete(req.params.id);
    
    res.status(200).json({ message: 'Post deleted successfully' });
  } catch (err) {
    console.error('Error deleting post:', err);
    res.status(500).json({ 
      message: 'Failed to delete post', 
      error: err.message 
    });
  }
};

// Update a post
export const updatePost = async (req, res) => {
  try {
    // Validate req.user
    if (!req.user || !req.user._id) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const post = await Post.findById(req.params.id);
    
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }
    
    if (post.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ 
        message: 'You are not authorized to update this post' 
      });
    }
    
    if (post.status === 'approved') {
      return res.status(400).json({ 
        message: 'Approved posts cannot be edited. Please contact support.' 
      });
    }
    
    const { title, businessName, description, industry, location, investmentNeeded } = req.body;
    
    post.title = title || businessName;
    post.businessName = businessName || title;
    post.description = description;
    post.industry = industry;
    post.location = location;
    post.investmentNeeded = investmentNeeded;
    
    // Handle image update if new file uploaded
    if (req.file) {
      // Delete old image if exists
      if (post.image && post.image.publicId) {
        try {
          await deleteImage(post.image.publicId);
        } catch (err) {
          console.error('Error deleting old image:', err);
        }
      }
      
      // Set new image
      post.image = {
        url: req.file.path,
        publicId: req.file.filename
      };
    }
    
    post.status = 'pending';
    post.rejectionReason = '';
    post.approvedBy = null;
    
    const updatedPost = await post.save();
    
    res.status(200).json(updatedPost);
  } catch (err) {
    console.error('Error updating post:', err);
    
    // If error occurs and new file was uploaded, delete it
    if (req.file && req.file.filename) {
      try {
        await deleteImage(req.file.filename);
      } catch (deleteErr) {
        console.error('Error deleting uploaded image:', deleteErr);
      }
    }
    
    res.status(500).json({ 
      message: 'Failed to update post', 
      error: err.message 
    });
  }
};

// Get ESG Summary
export const getESGSummary = async (req, res) => {
  try {
    const approvedPosts = await Post.find({ 
      status: 'approved',
      'esgScore.total': { $gt: 0 }
    });
    
    if (approvedPosts.length === 0) {
      return res.status(200).json({
        count: 0,
        averageE: 0,
        averageS: 0,
        averageG: 0,
        averageTotal: 0
      });
    }
    
    const sumE = approvedPosts.reduce((sum, post) => sum + (post.esgScore.E || 0), 0);
    const sumS = approvedPosts.reduce((sum, post) => sum + (post.esgScore.S || 0), 0);
    const sumG = approvedPosts.reduce((sum, post) => sum + (post.esgScore.G || 0), 0);
    const sumTotal = approvedPosts.reduce((sum, post) => sum + (post.esgScore.total || 0), 0);
    
    const count = approvedPosts.length;
    
    res.status(200).json({
      count,
      averageE: +(sumE / count).toFixed(1),
      averageS: +(sumS / count).toFixed(1),
      averageG: +(sumG / count).toFixed(1),
      averageTotal: +(sumTotal / count).toFixed(1)
    });
  } catch (err) {
    console.error('Error fetching ESG summary:', err);
    res.status(500).json({ 
      message: 'Failed to get ESG summary', 
      error: err.message 
    });
  }
};