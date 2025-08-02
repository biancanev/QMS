// Role hierarchy and permissions
const ROLES = {
  ADMIN: {
    level: 5,
    permissions: ['*'] // Admin can do everything
  },
  QUALITY_MANAGER: {
    level: 4,
    permissions: [
      'document:read', 'document:create', 'document:edit', 'document:approve',
      'document:review', 'document:delete', 'user:read'
    ]
  },
  ENGINEER: {
    level: 3,
    permissions: [
      'document:read', 'document:create', 'document:edit', 'document:review'
    ]
  },
  TECHNICIAN: {
    level: 2,
    permissions: [
      'document:read'
    ]
  },
  VIEWER: {
    level: 1,
    permissions: [
      'document:read'
    ]
  }
};

// Check if user has permission
function hasPermission(userRole, permission) {
  const role = ROLES[userRole];
  if (!role) return false;
  
  // Admin has all permissions
  if (role.permissions.includes('*')) return true;
  
  return role.permissions.includes(permission);
}

// Check if user can access document based on department and confidentiality
function canAccessDocument(user, document) {
  // Admin can access everything
  if (user.role === 'ADMIN') return true;
  
  // Check department restriction
  if (document.departmentRestriction && 
      document.departmentRestriction !== user.department) {
    return false;
  }
  
  // Check confidentiality level
  const confidentialityAccess = {
    'PUBLIC': ['ADMIN', 'QUALITY_MANAGER', 'ENGINEER', 'TECHNICIAN', 'VIEWER'],
    'INTERNAL': ['ADMIN', 'QUALITY_MANAGER', 'ENGINEER', 'TECHNICIAN'],
    'CONFIDENTIAL': ['ADMIN', 'QUALITY_MANAGER', 'ENGINEER'],
    'RESTRICTED': ['ADMIN', 'QUALITY_MANAGER']
  };
  
  const allowedRoles = confidentialityAccess[document.confidentialityLevel] || [];
  return allowedRoles.includes(user.role);
}

// Check if user can modify document
function canModifyDocument(user, document) {
  // Admin can modify anything
  if (user.role === 'ADMIN') return true;
  
  // Document creator can modify their own drafts
  if (document.createdBy === user.id && document.status === 'DRAFT') {
    return true;
  }
  
  // Quality managers can modify documents in review
  if (user.role === 'QUALITY_MANAGER' && document.status === 'REVIEW') {
    return true;
  }
  
  return false;
}

// Check if user can approve document
function canApproveDocument(user, document) {
  // Only Quality Managers and Admins can approve
  if (!['ADMIN', 'QUALITY_MANAGER'].includes(user.role)) {
    return false;
  }
  
  // Document must be in review status
  if (document.status !== 'REVIEW') {
    return false;
  }
  
  // Creator cannot approve their own document (separation of duties)
  if (document.createdBy === user.id) {
    return false;
  }
  
  return true;
}

module.exports = {
  ROLES,
  hasPermission,
  canAccessDocument,
  canModifyDocument,
  canApproveDocument
};