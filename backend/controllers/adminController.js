import User from '../models/User.js';
import Post from '../models/Post.js';
import bcrypt from 'bcryptjs';

export const createAdmin = async (req, res) => {
  const { name, email, password } = req.body;

  try {
    const existing = await User.findOne({ email });
    if (existing) return res.status(400).json({ message: 'Admin already exists' });

    const hash = await bcrypt.hash(password, 10);
    const newAdmin = await User.create({ name, email, password: hash, role: 'admin' });

    res.status(201).json(newAdmin);
  } catch (err) {
    res.status(500).json({ message: 'Failed to create admin', error: err.message });
  }
};

export const getAdmins = async (req, res) => {
  try {
    const admins = await User.find({ role: 'admin' }).select('-password');
    res.status(200).json(admins);
  } catch (err) {
    res.status(500).json({ message: 'Failed to get admins', error: err.message });
  }
};

export const deleteAdmin = async (req, res) => {
  try {
    const admin = await User.findById(req.params.id);
    if (!admin || admin.role !== 'admin') {
      return res.status(404).json({ message: 'Admin not found' });
    }
    await admin.deleteOne();
    res.status(200).json({ message: 'Admin deleted' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete admin', error: err.message });
  }
};

// OPTIONAL: ESG Summary endpoint (alternative to postController implementation)
// This can be used if you prefer to have ESG admin endpoints in adminController
export const getESGSummary = async (req, res) => {
  try {
    const approvedPosts = await Post.find({ 
      status: 'approved',
      'esgScore.total': { $gt: 0 }  // Only include posts with ESG scores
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
    
    // Calculate averages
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
    res.status(500).json({ 
      message: 'Failed to get ESG summary', 
      error: err.message 
    });
  }
};