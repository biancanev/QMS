const express = require('express');
const router = express.Router();

console.log('Loading main routes...');

// Basic API info route
router.get('/', (req, res) => {
  res.json({ 
    message: 'QMS API v1.0',
    timestamp: new Date().toISOString(),
    status: 'running',
    availableRoutes: {
      '/auth': 'Authentication endpoints',
      '/documents': 'Document management endpoints'
    }
  });
});

// Import and mount auth routes with detailed error handling
try {
  console.log('Attempting to import auth routes...');
  const authRoutes = require('./auth');
  console.log('Auth routes imported, type:', typeof authRoutes);
  
  router.use('/auth', authRoutes);
  console.log('✅ Auth routes mounted at /api/v1/auth');
} catch (error) {
  console.error('❌ Failed to load auth routes:');
  console.error('Error message:', error.message);
  console.error('Stack trace:', error.stack);
}

// Import and mount document routes
try {
  console.log('Attempting to import document routes...');
  const documentRoutes = require('./documents');
  console.log('Document routes imported, type:', typeof documentRoutes);
  
  router.use('/documents', documentRoutes);
  console.log('✅ Document routes mounted at /api/v1/documents');
} catch (error) {
  console.error('❌ Failed to load document routes:');
  console.error('Error message:', error.message);
  console.error('Stack trace:', error.stack);
}

console.log('Main routes setup complete');
module.exports = router;