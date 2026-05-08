const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');
const User = require('../models/User');

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key-recycai';

// Middleware to verify JWT
const auth = (req, res, next) => {
  const token = req.header('Authorization')?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ error: 'Access denied. No token provided.' });

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    res.status(400).json({ error: 'Invalid token.' });
  }
};

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, securityQuestion, securityAnswer } = req.body;
    
    if (!email) {
      return res.status(400).json({ error: 'Email or Mobile number is required' });
    }

    const cleanInput = email.trim();
    const isMobile = /^\+?\d{10,14}$/.test(cleanInput.replace(/[- ]/g, ''));
    const mobileNumber = cleanInput.replace(/[- ]/g, '');

    let query = isMobile ? { mobile: mobileNumber } : { email: cleanInput };

    // Check if user exists
    let user = await User.findOne(query);
    if (user) return res.status(400).json({ error: 'User already exists' });

    // Hash password and security answer (if provided)
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    
    let hashedAnswer;
    if (securityAnswer) {
      hashedAnswer = await bcrypt.hash(securityAnswer.trim().toLowerCase(), salt);
    }

    // Create user
    user = new User({ 
      name, 
      password: hashedPassword,
      securityQuestion,
      securityAnswer: hashedAnswer,
      ...(isMobile ? { mobile: mobileNumber, email: `${mobileNumber}@mobile.local` } : { email: cleanInput })
    });
    await user.save();

    // Create JWT
    const token = jwt.sign({ id: user._id }, JWT_SECRET, { expiresIn: '7d' });
    
    res.json({ token, user: { id: user._id, name: user.name, email: user.email, mobile: user.mobile } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email) {
      return res.status(400).json({ error: 'Email or Mobile number is required' });
    }

    const cleanInput = email.trim();
    const isMobile = /^\+?\d{10,14}$/.test(cleanInput.replace(/[- ]/g, ''));
    const mobileNumber = cleanInput.replace(/[- ]/g, '');

    let query = isMobile ? { mobile: mobileNumber } : { email: cleanInput };

    // Check if user exists
    const user = await User.findOne(query);
    if (!user) return res.status(400).json({ error: 'Invalid credentials' });

    // Validate password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ error: 'Invalid credentials' });

    // Create JWT
    const token = jwt.sign({ id: user._id }, JWT_SECRET, { expiresIn: '7d' });
    
    res.json({ token, user: { id: user._id, name: user.name, email: user.email, mobile: user.mobile } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/auth/google
router.post('/google', async (req, res) => {
  try {
    const { credential } = req.body;
    const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;

    if (!GOOGLE_CLIENT_ID) {
      return res.status(500).json({ error: 'Google Client ID not configured on server.' });
    }

    const client = new OAuth2Client(GOOGLE_CLIENT_ID);
    
    // Verify the Google token
    const ticket = await client.verifyIdToken({
      idToken: credential,
      audience: GOOGLE_CLIENT_ID,
    });
    
    const payload = ticket.getPayload();
    const { email, name } = payload;

    // Check if user already exists
    let user = await User.findOne({ email });

    if (!user) {
      // Create a new user if they don't exist
      // Generate a random secure password since they use Google to log in
      const randomPassword = Math.random().toString(36).slice(-12) + Math.random().toString(36).slice(-12);
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(randomPassword, salt);

      user = new User({ 
        name, 
        email, 
        password: hashedPassword 
      });
      await user.save();
    }

    // Create our own JWT payload
    const token = jwt.sign({ id: user._id }, JWT_SECRET, { expiresIn: '7d' });
    
    // Return our token and user object, just like normal login
    res.json({ token, user: { id: user._id, name: user.name, email: user.email, mobile: user.mobile } });

  } catch (err) {
    console.error("Google Auth Error:", err);
    res.status(401).json({ error: 'Invalid Google credential' });
  }
});

// GET /api/auth/me
router.get('/me', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = { router, auth, JWT_SECRET };

// POST /api/auth/get-security-question
router.post('/get-security-question', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: 'Email or Mobile number is required' });

    const cleanInput = email.trim();
    const isMobile = /^\+?\d{10,14}$/.test(cleanInput.replace(/[- ]/g, ''));
    const mobileNumber = cleanInput.replace(/[- ]/g, '');
    let query = isMobile ? { mobile: mobileNumber } : { email: cleanInput };

    const user = await User.findOne(query);
    if (!user) return res.status(400).json({ error: 'User not found. Please check the ID.' });
    if (!user.securityQuestion) return res.status(400).json({ error: 'No security question set for this account. Please use Google Login if you registered with Google.' });

    res.json({ securityQuestion: user.securityQuestion });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/auth/reset-password-security
router.post('/reset-password-security', async (req, res) => {
  try {
    const { email, securityAnswer, newPassword } = req.body;
    if (!email || !securityAnswer || !newPassword) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    const cleanInput = email.trim();
    const isMobile = /^\+?\d{10,14}$/.test(cleanInput.replace(/[- ]/g, ''));
    const mobileNumber = cleanInput.replace(/[- ]/g, '');
    let query = isMobile ? { mobile: mobileNumber } : { email: cleanInput };

    const user = await User.findOne(query);
    if (!user) return res.status(400).json({ error: 'User not found' });
    if (!user.securityAnswer) return res.status(400).json({ error: 'No security question set' });

    const isMatch = await bcrypt.compare(securityAnswer.trim().toLowerCase(), user.securityAnswer);
    if (!isMatch) return res.status(400).json({ error: 'Incorrect security answer. Please try again.' });

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);
    
    user.password = hashedPassword;
    await user.save();

    res.json({ message: 'Password reset successfully!' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
