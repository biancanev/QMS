const jwt = require('jsonwebtoken');
const validator = require('validator');

// Import User model with error handling
let User;
try {
  User = require('../models/user');
  console.log('User model imported successfully in authController');
} catch (error) {
  console.error('Failed to import User model:', error.message);
  throw error;
}

// Generate JWT token
const generateToken = (userId) => {
  return jwt.sign(
    { userId },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

// Send response with token
const sendTokenResponse = (user, statusCode, res, message = '') => {
  const token = generateToken(user.id);
  
  const userResponse = {
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    role: user.role,
    status: user.status,
    department: user.department,
    jobTitle: user.jobTitle,
    lastLogin: user.lastLogin
  };
  
  res.status(statusCode).json({
    success: true,
    message,
    token,
    user: userResponse
  });
};

const authController = {
  
  async register(req, res) {
    try {
      const {
        firstName,
        lastName,
        email,
        password,
        confirmPassword,
        role,
        department,
        jobTitle
      } = req.body;
      
      // Basic validation
      if (!firstName || !lastName || !email || !password) {
        return res.status(400).json({
          error: 'Please provide firstName, lastName, email, and password'
        });
      }
      
      if (password !== confirmPassword) {
        return res.status(400).json({
          error: 'Passwords do not match'
        });
      }
      
      if (!validator.isEmail(email)) {
        return res.status(400).json({
          error: 'Please provide a valid email address'
        });
      }
      
      if (password.length < 8) {
        return res.status(400).json({
          error: 'Password must be at least 8 characters long'
        });
      }
      
      // Check if user already exists
      const existingUser = await User.findOne({ 
        where: { email: email.toLowerCase() } 
      });
      
      if (existingUser) {
        return res.status(409).json({
          error: 'User with this email already exists'
        });
      }
      
      // Create user
      const user = await User.create({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.toLowerCase().trim(),
        password,
        role: role || 'VIEWER',
        department: department?.trim(),
        jobTitle: jobTitle?.trim(),
        status: 'ACTIVE'
      });
      
      console.log('User registered successfully:', user.email);
      sendTokenResponse(user, 201, res, 'User registered successfully');
      
    } catch (error) {
      console.error('Registration error:', error);
      
      if (error.name === 'SequelizeValidationError') {
        const messages = error.errors.map(err => err.message);
        return res.status(400).json({ error: messages.join(', ') });
      }
      
      res.status(500).json({ error: 'Registration failed' });
    }
  },
  
  async login(req, res) {
    try {
      const { email, password } = req.body;
      
      if (!email || !password) {
        return res.status(400).json({
          error: 'Please provide email and password'
        });
      }
      
      // Find user by email
      const user = await User.findOne({ 
        where: { email: email.toLowerCase() } 
      });
      
      if (!user) {
        return res.status(401).json({
          error: 'Invalid email or password'
        });
      }
      
      if (user.status !== 'ACTIVE') {
        return res.status(401).json({
          error: 'Account is not active'
        });
      }
      
      // Verify password
      const isPasswordValid = await user.comparePassword(password);
      if (!isPasswordValid) {
        return res.status(401).json({
          error: 'Invalid email or password'
        });
      }
      
      // Update last login
      await user.update({
        loginAttempts: 0,
        lockedUntil: null,
        lastLogin: new Date()
      });
      
      console.log('User logged in successfully:', user.email);
      sendTokenResponse(user, 200, res, 'Login successful');
      
    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({ error: 'Login failed' });
    }
  },
  
  async getMe(req, res) {
    try {
      res.json({ message: 'GetMe endpoint - auth middleware needed' });
    } catch (error) {
      console.error('GetMe error:', error);
      res.status(500).json({ error: 'Failed to get user' });
    }
  },
  
  async updateProfile(req, res) {
    try {
      res.json({ message: 'Update profile endpoint - auth middleware needed' });
    } catch (error) {
      console.error('Update profile error:', error);
      res.status(500).json({ error: 'Failed to update profile' });
    }
  },
  
  async changePassword(req, res) {
    try {
      res.json({ message: 'Change password endpoint - auth middleware needed' });
    } catch (error) {
      console.error('Change password error:', error);
      res.status(500).json({ error: 'Failed to change password' });
    }
  }
};

module.exports = authController;