const express = require('express');
const router = express.Router();

console.log('Loading full auth routes...');

// Import dependencies
const authController = require('../controllers/authController');
const { authenticate, authorize } = require('../middleware/auth');

console.log('Auth controller methods available:', {
  register: typeof authController.register,
  login: typeof authController.login,
  getMe: typeof authController.getMe,
  updateProfile: typeof authController.updateProfile,
  changePassword: typeof authController.changePassword
});

// Public routes (no authentication required)
router.post('/register', authController.register);
router.post('/login', authController.login);

// GET route for testing (shows available endpoints)
router.get('/', (req, res) => {
  res.json({ 
    message: 'QMS Authentication API',
    availableEndpoints: {
      'POST /register': 'Register new user',
      'POST /login': 'User login',
      'GET /me': 'Get current user profile (requires auth)',
      'PUT /profile': 'Update user profile (requires auth)',
      'PUT /change-password': 'Change password (requires auth)',
      'GET /users': 'List all users (admin only)'
    },
    status: 'fully operational'
  });
});

// Protected routes (authentication required)
router.get('/me', authenticate, authController.getMe);
router.put('/profile', authenticate, authController.updateProfile);
router.put('/change-password', authenticate, authController.changePassword);

// Admin-only routes
router.get('/users', authenticate, authorize('ADMIN'), async (req, res) => {
  try {
    const User = require('../models/user');
    const users = await User.findAll({
      attributes: { exclude: ['password'] },
      order: [['createdAt', 'DESC']]
    });
    
    res.json({ 
      users,
      total: users.length
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ error: 'Failed to retrieve users' });
  }
});

console.log('Full auth routes loaded successfully');
module.exports = router;