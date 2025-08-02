const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Document = sequelize.define('Document', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  
  // Document identification
  documentNumber: {
    type: DataTypes.STRING,
    unique: true,
    allowNull: false,
  },
  
  title: {
    type: DataTypes.STRING,
    allowNull: false
  },
  
  description: {
    type: DataTypes.TEXT
  },
  
  // Document classification
  documentType: {
    type: DataTypes.ENUM(
      'SOP', 'WI', 'POLICY', 'FORM', 'SPEC', 'DRAWING', 'MANUAL', 'OTHER'
    ),
    allowNull: false
  },
  
  category: {
    type: DataTypes.STRING,
  },
  
  // Version control
  version: {
    type: DataTypes.STRING,
    defaultValue: '1.0',
    allowNull: false
  },
  
  // Document status workflow
  status: {
    type: DataTypes.ENUM(
      'DRAFT', 'REVIEW', 'APPROVED', 'OBSOLETE', 'ARCHIVED'
    ),
    defaultValue: 'DRAFT',
    allowNull: false
  },
  
  // File information
  fileName: {
    type: DataTypes.STRING,
    allowNull: false
  },
  
  filePath: {
    type: DataTypes.STRING,
    allowNull: false
  },
  
  fileSize: {
    type: DataTypes.INTEGER
  },
  
  mimeType: {
    type: DataTypes.STRING
  },
  
  // Workflow dates
  effectiveDate: {
    type: DataTypes.DATE
  },
  
  reviewDate: {
    type: DataTypes.DATE
  },
  
  expirationDate: {
    type: DataTypes.DATE
  },
  
  // User relationships - these will reference the User model
  createdBy: {
    type: DataTypes.UUID,
    allowNull: false, // Now required since we have authentication
    references: {
      model: 'users',
      key: 'id'
    }
  },
  
  reviewedBy: {
    type: DataTypes.UUID,
    references: {
      model: 'users', 
      key: 'id'
    }
  },
  
  approvedBy: {
    type: DataTypes.UUID,
    references: {
      model: 'users',
      key: 'id'
    }
  },
  
  // Approval details
  reviewedAt: {
    type: DataTypes.DATE
  },
  
  approvedAt: {
    type: DataTypes.DATE
  },
  
  reviewComments: {
    type: DataTypes.TEXT
  },
  
  approvalComments: {
    type: DataTypes.TEXT
  },
  
  // Access control
  departmentRestriction: {
    type: DataTypes.STRING, // Restrict access to specific department
  },
  
  confidentialityLevel: {
    type: DataTypes.ENUM('PUBLIC', 'INTERNAL', 'CONFIDENTIAL', 'RESTRICTED'),
    defaultValue: 'INTERNAL'
  },
  
  // Metadata
  tags: {
    type: DataTypes.ARRAY(DataTypes.STRING),
    defaultValue: []
  }
  
}, {
  timestamps: true,
  tableName: 'documents'
});

module.exports = Document;