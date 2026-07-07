import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { dbAdapter } from '../models/dbAdapter.js';
import { JWT_SECRET } from '../middleware/auth.js';

const router = express.Router();

// Generate Token helper
const generateToken = (user) => {
  const id = user.id || user._id;
  return jwt.sign({ id, role: user.role }, JWT_SECRET, {
    expiresIn: '30d'
  });
};

// @desc    Register a new user (Booker or Packer)
// @route   POST /api/auth/register
// @access  Public
router.post('/register', async (req, res) => {
  const { name, email, password, role } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ message: 'Please enter all fields' });
  }

  const userRole = role === 'packer' ? 'packer' : 'booker';

  try {
    // Check for existing user
    const userExists = await dbAdapter.findUserByEmail(email);
    if (userExists) {
      return res.status(400).json({ message: 'User already exists' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Save user
    const user = await dbAdapter.createUser({
      name,
      email,
      password: hashedPassword,
      role: userRole
    });

    res.status(201).json({
      _id: user._id || user.id,
      id: user.id || user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      token: generateToken(user)
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @desc    Authenticate user (Booker or Packer)
// @route   POST /api/auth/login
// @access  Public
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Please enter all fields' });
  }

  try {
    const user = await dbAdapter.findUserByEmail(email);
    if (!user) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    // Match password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    res.json({
      _id: user._id || user.id,
      id: user.id || user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      token: generateToken(user)
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;
