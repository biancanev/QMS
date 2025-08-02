const jwt = require('jsonwebtoken');
const User = require('../models/user');

console.log('Loading auth middleware...');

// Role permissions defined directly in this file
const PERMISSIONS = {
  ADMIN: ['*'],
  QUALITY_MANAGER: ['document:read', 'document:create', 'document:edit', 'document:approve', 'document:review', 'document:delete', 'user:read'],
  ENGINEER: ['document:read', 'document:create', 'document:edit', 'document:review'],
  TECHNICIAN: ['document:read'],
  VIEWER: ['document:read']
};

// Check if user has permission
function hasPermission(userRole, permission) {
  const rolePermissions = PERMISSIONS[userRole];
  if (!rolePermissions) return false;
  if (rolePermissions.includes('*')) return true;
  return rolePermissions.includes(permission);
}

// Authenticate middleware
async function authenticate(req, res, next) {
  try {
    let token;
    
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }
    
    if (!token) {
      return res.status(401).json({
        error: 'Access denied. Authentication required.'
      });
    }
    
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    const user = await User.findByPk(decoded.userId, {
      attributes: { exclude: ['password'] }
    });
    
    if (!user) {
      return res.status(401).json({
        error: 'Token is not valid. User not found.'
      });
    }
    
    if (user.status !== 'ACTIVE') {
      return res.status(401).json({
        error: 'Account is not active.'
      });
    }
    
    req.user = user;
    next();
    
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ error: 'Invalid token.' });
    }
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expired.' });
    }
    
    console.error('Auth error:', error);
    res.status(500).json({ error: 'Authentication failed.' });
  }
}

// Authorize middleware
function authorize(...roles) {
  return function(req, res, next) {
    if (!req.user) {
      return res.status(401).json({
        error: 'Authentication required.'
      });
    }
    
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        error: `Access denied. Required role: ${roles.join(' or ')}`
      });
    }
    
    next();
  };
}

// Require permission middleware
function requirePermission(permission) {
  return function(req, res, next) {
    if (!req.user) {
      return res.status(401).json({
        error: 'Authentication required.'
      });
    }
    
    if (!hasPermission(req.user.role, permission)) {
      return res.status(403).json({
        error: `Access denied. Required permission: ${permission}`
      });
    }
    
    next();
  };
}

// Optional auth middleware
async function optionalAuth(req, res, next) {
  try {
    let token;
    
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }
    
    if (token) {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findByPk(decoded.userId, {
        attributes: { exclude: ['password'] }
      });
      
      if (user && user.status === 'ACTIVE') {
        req.user = user;
      }
    }
    
    next();
    
  } catch (error) {
    next();
  }
}

console.log('Auth middleware functions created');
console.log('authenticate:', typeof authenticate);
console.log('authorize:', typeof authorize);
console.log('requirePermission:', typeof requirePermission);
console.log('optionalAuth:', typeof optionalAuth);

module.exports = {
  authenticate,
  authorize,
  requirePermission,
  optionalAuth,
  PERMISSIONS
};