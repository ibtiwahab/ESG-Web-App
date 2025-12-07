import jwt from 'jsonwebtoken';
import User from '../models/User.js';

export const protect = async (req, res, next) => {
  let token;

  // Extract token from Authorization header
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  // Check if token exists
  if (!token) {
    console.error('❌ [Auth] No token provided');
    return res.status(401).json({ 
      message: 'Not authorized, no token provided',
      hint: 'Please include Authorization: Bearer <token> header'
    });
  }

  try {
    // Verify JWT token
    console.log('🔐 [Auth] Verifying token...');
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    if (!decoded || !decoded.id) {
      console.error('❌ [Auth] Invalid token structure - no user ID');
      return res.status(401).json({ 
        message: 'Invalid token structure',
        hint: 'Token must contain user ID'
      });
    }

    console.log('✅ [Auth] Token verified, user ID:', decoded.id);

    // Fetch user from database
    req.user = await User.findById(decoded.id).select('-password');
    
    if (!req.user) {
      console.error('❌ [Auth] User not found in database for ID:', decoded.id);
      return res.status(401).json({ 
        message: 'User not found',
        hint: 'Token valid but user does not exist'
      });
    }

    console.log('✅ [Auth] User authenticated:', {
      id: req.user._id,
      email: req.user.email,
      role: req.user.role
    });

    next();
  } catch (err) {
    console.error('❌ [Auth] Token verification failed:', err.message);
    
    // Handle specific JWT errors
    if (err.name === 'JsonWebTokenError') {
      return res.status(401).json({ 
        message: 'Invalid token',
        error: err.message
      });
    }
    
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ 
        message: 'Token expired',
        error: 'Please log in again'
      });
    }

    // Generic error
    return res.status(401).json({ 
      message: 'Authentication failed',
      error: err.message
    });
  }
};

export const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    // Validate req.user exists
    if (!req.user) {
      console.error('❌ [Auth] authorizeRoles called but req.user is undefined');
      return res.status(401).json({ 
        message: 'Authentication required',
        hint: 'Protect middleware must run before authorizeRoles'
      });
    }

    // Check if user role is authorized
    if (!roles.includes(req.user.role)) {
      console.error('❌ [Auth] Access denied for role:', req.user.role, 'Required:', roles);
      return res.status(403).json({ 
        message: 'Access denied',
        required: roles,
        current: req.user.role
      });
    }

    console.log('✅ [Auth] Role authorized:', req.user.role);
    next();
  };
};

export const adminOnly = (req, res, next) => {
  // Validate req.user exists
  if (!req.user) {
    console.error('❌ [Auth] adminOnly called but req.user is undefined');
    return res.status(401).json({ 
      message: 'Authentication required'
    });
  }

  // Check if user role is 'admin' or 'superadmin'
  if (req.user.role !== 'admin' && req.user.role !== 'superadmin') {
    console.error('❌ [Auth] Admin access denied for role:', req.user.role);
    return res.status(403).json({ 
      message: 'Admin access denied',
      current: req.user.role
    });
  }

  console.log('✅ [Auth] Admin access granted:', req.user.role);
  next();
};