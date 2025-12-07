import User from '../models/User.js';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';

const generateToken = (id) => {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not defined in environment variables');
  }
  
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });
};

export const register = async (req, res) => {
  const { name, email, password, role } = req.body;

  try {
    console.log('📝 [Register] Attempt:', { email, role });

    // Validate input
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Please provide all required fields' });
    }

    const exists = await User.findOne({ email });
    if (exists) {
      console.error('❌ [Register] User already exists:', email);
      return res.status(400).json({ message: 'User already exists' });
    }

    const hash = await bcrypt.hash(password, 10);
    const user = await User.create({ 
      name, 
      email, 
      password: hash, 
      role: role || 'investor' 
    });

    const token = generateToken(user._id);

    console.log('✅ [Register] User created:', {
      id: user._id,
      email: user.email,
      role: user.role
    });

    res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      token: token,
    });
  } catch (err) {
    console.error('❌ [Register] Error:', err.message);
    res.status(500).json({ 
      message: 'Server error during registration', 
      error: err.message 
    });
  }
};

export const login = async (req, res) => {
  const { email, password } = req.body;

  try {
    console.log('🔐 [Login] Attempt:', email);

    // Validate input
    if (!email || !password) {
      return res.status(400).json({ message: 'Please provide email and password' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      console.error('❌ [Login] User not found:', email);
      return res.status(400).json({ message: 'User not found' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      console.error('❌ [Login] Invalid password for:', email);
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const token = generateToken(user._id);

    console.log('✅ [Login] Success:', {
      id: user._id,
      email: user.email,
      role: user.role,
      tokenLength: token.length
    });

    res.status(200).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      token: token,
    });
  } catch (err) {
    console.error('❌ [Login] Error:', err.message);
    res.status(500).json({ 
      message: 'Server error during login', 
      error: err.message 
    });
  }
};