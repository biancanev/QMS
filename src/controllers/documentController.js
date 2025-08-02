const { User, Document } = require('../models');
const { sequelize } = require('../config/database');
const { Op } = require('sequelize');
const { canAccessDocument, canModifyDocument, canApproveDocument } = require('../utils/permissions');
const path = require('path');
const fs = require('fs').promises;

// Helper function to generate document numbers
async function generateDocumentNumber(documentType) {
  const year = new Date().getFullYear();
  const prefix = documentType.toUpperCase();
  
  const latestDoc = await Document.findOne({
    where: {
      documentNumber: {
        [Op.like]: `${prefix}-${year}-%`
      }
    },
    order: [['documentNumber', 'DESC']]
  });
  
  let nextNumber = 1;
  if (latestDoc) {
    const lastNumber = parseInt(latestDoc.documentNumber.split('-')[2]);
    nextNumber = lastNumber + 1;
  }
  
  return `${prefix}-${year}-${nextNumber.toString().padStart(3, '0')}`;
}

const documentController = {

  // Get all documents with filtering, pagination, and access control
  async getAllDocuments(req, res) {
    try {
      const { 
        page = 1, 
        limit = 10, 
        documentType, 
        status, 
        category,
        search 
      } = req.query;
      
      const offset = (page - 1) * limit;
      
      // Build where clause for filtering
      const whereClause = {};
      if (documentType) whereClause.documentType = documentType;
      if (status) whereClause.status = status;
      if (category) whereClause.category = category;
      
      // Add search functionality
      if (search) {
        whereClause[Op.or] = [
          { title: { [Op.iLike]: `%${search}%` } },
          { description: { [Op.iLike]: `%${search}%` } },
          { documentNumber: { [Op.iLike]: `%${search}%` } }
        ];
      }
      
      // Apply department and confidentiality filters based on user access
      if (req.user.role !== 'ADMIN') {
        // Non-admin users are limited by department and confidentiality
        const accessFilters = [];
        
        // Department filter
        accessFilters.push({
          [Op.or]: [
            { departmentRestriction: null },
            { departmentRestriction: req.user.department }
          ]
        });
        
        // Confidentiality filter based on role
        const confidentialityAccess = {
          'QUALITY_MANAGER': ['PUBLIC', 'INTERNAL', 'CONFIDENTIAL', 'RESTRICTED'],
          'ENGINEER': ['PUBLIC', 'INTERNAL', 'CONFIDENTIAL'],
          'TECHNICIAN': ['PUBLIC', 'INTERNAL'],
          'VIEWER': ['PUBLIC', 'INTERNAL']
        };
        
        const allowedLevels = confidentialityAccess[req.user.role] || ['PUBLIC'];
        accessFilters.push({
          confidentialityLevel: { [Op.in]: allowedLevels }
        });
        
        whereClause[Op.and] = accessFilters;
      }
      
      const { count, rows } = await Document.findAndCountAll({
        where: whereClause,
        include: [
          {
            model: User,
            as: 'creator',
            attributes: ['id', 'firstName', 'lastName', 'email', 'role']
          },
          {
            model: User,
            as: 'reviewer',
            attributes: ['id', 'firstName', 'lastName', 'email', 'role'],
            required: false
          },
          {
            model: User,
            as: 'approver',
            attributes: ['id', 'firstName', 'lastName', 'email', 'role'],
            required: false
          }
        ],
        limit: parseInt(limit),
        offset: offset,
        order: [['createdAt', 'DESC']]
      });
      
      res.json({
        documents: rows,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(count / limit),
          totalDocuments: count,
          hasNext: page * limit < count,
          hasPrev: page > 1
        },
        userInfo: {
          role: req.user.role,
          department: req.user.department,
          accessLevel: req.user.role
        }
      });
      
    } catch (error) {
      console.error('Get documents error:', error);
      res.status(500).json({ error: 'Failed to retrieve documents' });
    }
  },
  
  // Get single document by ID with access control
  async getDocumentById(req, res) {
    try {
      const { id } = req.params;
      
      const document = await Document.findByPk(id, {
        include: [
          {
            model: User,
            as: 'creator',
            attributes: ['id', 'firstName', 'lastName', 'email', 'role', 'department']
          },
          {
            model: User,
            as: 'reviewer', 
            attributes: ['id', 'firstName', 'lastName', 'email', 'role'],
            required: false
          },
          {
            model: User,
            as: 'approver',
            attributes: ['id', 'firstName', 'lastName', 'email', 'role'],
            required: false
          }
        ]
      });
      
      if (!document) {
        return res.status(404).json({ error: 'Document not found' });
      }
      
      // Check if user can access this document
      if (!canAccessDocument(req.user, document)) {
        return res.status(403).json({ 
          error: 'Access denied. Insufficient permissions to view this document.',
          reason: 'Department restriction or confidentiality level'
        });
      }
      
      // Add user permissions for this document
      const permissions = {
        canRead: true, // If we got here, user can read
        canEdit: canModifyDocument(req.user, document),
        canApprove: canApproveDocument(req.user, document),
        canDelete: req.user.role === 'ADMIN' || (document.createdBy === req.user.id && document.status === 'DRAFT')
      };
      
      res.json({
        document,
        permissions,
        userInfo: {
          userId: req.user.id,
          role: req.user.role
        }
      });
      
    } catch (error) {
      console.error('Get document error:', error);
      res.status(500).json({ error: 'Failed to retrieve document' });
    }
  },
  
  // Create new document (authenticated users only)
  async createDocument(req, res) {
    try {
      console.log('Creating document by user:', req.user.email);
      
      const {
        title,
        description,
        documentType,
        category,
        effectiveDate,
        reviewDate,
        expirationDate,
        tags,
        departmentRestriction,
        confidentialityLevel
      } = req.body;
      
      // Generate document number
      const documentNumber = await generateDocumentNumber(documentType);
      
      // Handle file upload
      if (!req.file) {
        return res.status(400).json({ error: 'Document file is required' });
      }
      
      // Parse tags
      let parsedTags = [];
      if (tags) {
        try {
          parsedTags = JSON.parse(tags);
        } catch (e) {
          parsedTags = tags.split(',').map(tag => tag.trim()).filter(tag => tag);
        }
      }
      
      // Set confidentiality level based on user role (security check)
      let finalConfidentialityLevel = confidentialityLevel || 'INTERNAL';
      
      // Only Quality Managers and Admins can create RESTRICTED documents
      if (finalConfidentialityLevel === 'RESTRICTED' && 
          !['ADMIN', 'QUALITY_MANAGER'].includes(req.user.role)) {
        finalConfidentialityLevel = 'CONFIDENTIAL';
      }
      
      // Only Engineers and above can create CONFIDENTIAL documents
      if (finalConfidentialityLevel === 'CONFIDENTIAL' && 
          ['TECHNICIAN', 'VIEWER'].includes(req.user.role)) {
        finalConfidentialityLevel = 'INTERNAL';
      }
      
      const document = await Document.create({
        documentNumber,
        title,
        description: description || '',
        documentType,
        category: category || '',
        fileName: req.file.originalname,
        filePath: req.file.path,
        fileSize: req.file.size,
        mimeType: req.file.mimetype,
        effectiveDate: effectiveDate ? new Date(effectiveDate) : null,
        reviewDate: reviewDate ? new Date(reviewDate) : null,
        expirationDate: expirationDate ? new Date(expirationDate) : null,
        tags: parsedTags,
        createdBy: req.user.id, // Now properly tracked
        status: 'DRAFT',
        departmentRestriction: departmentRestriction || null,
        confidentialityLevel: finalConfidentialityLevel
      });
      
      // Fetch the created document with user info
      const createdDocument = await Document.findByPk(document.id, {
        include: [
          {
            model: User,
            as: 'creator',
            attributes: ['id', 'firstName', 'lastName', 'email', 'role']
          }
        ]
      });
      
      console.log('Document created successfully by:', req.user.email);
      
      res.status(201).json({
        message: 'Document created successfully',
        document: createdDocument,
        userInfo: {
          creator: req.user.firstName + ' ' + req.user.lastName,
          role: req.user.role
        }
      });
      
    } catch (error) {
      console.error('Create document error:', error);
      res.status(500).json({ error: 'Failed to create document: ' + error.message });
    }
  },
  
  // Update document status with proper authorization
  async updateDocumentStatus(req, res) {
    try {
      const { id } = req.params;
      const { status, comments } = req.body;
      
      const document = await Document.findByPk(id, {
        include: [
          {
            model: User,
            as: 'creator',
            attributes: ['id', 'firstName', 'lastName', 'email']
          }
        ]
      });
      
      if (!document) {
        return res.status(404).json({ error: 'Document not found' });
      }
      
      // Check access permissions
      if (!canAccessDocument(req.user, document)) {
        return res.status(403).json({ 
          error: 'Access denied. Cannot access this document.' 
        });
      }
      
      // Status transition validation with authorization
      const validTransitions = {
        'DRAFT': ['REVIEW', 'ARCHIVED'],
        'REVIEW': ['APPROVED', 'DRAFT'],
        'APPROVED': ['OBSOLETE', 'REVIEW'],
        'OBSOLETE': ['ARCHIVED'],
        'ARCHIVED': []
      };
      
      if (!validTransitions[document.status].includes(status)) {
        return res.status(400).json({ 
          error: `Cannot transition from ${document.status} to ${status}` 
        });
      }
      
      // Authorization checks for specific transitions
      if (status === 'REVIEW') {
        // Only creator or quality manager can submit for review
        if (document.createdBy !== req.user.id && 
            !['ADMIN', 'QUALITY_MANAGER'].includes(req.user.role)) {
          return res.status(403).json({
            error: 'Only the document creator or Quality Manager can submit for review'
          });
        }
      }
      
      if (status === 'APPROVED') {
        // Only quality managers can approve, and not their own documents
        if (!canApproveDocument(req.user, document)) {
          return res.status(403).json({
            error: 'Only Quality Managers can approve documents, and you cannot approve your own documents'
          });
        }
      }
      
      // Prepare update data
      const updateData = { status };
      
      if (status === 'REVIEW') {
        updateData.reviewedBy = req.user.id;
        updateData.reviewedAt = new Date();
        updateData.reviewComments = comments || null;
      }
      
      if (status === 'APPROVED') {
        updateData.approvedBy = req.user.id;
        updateData.approvedAt = new Date();
        updateData.approvalComments = comments || null;
        updateData.effectiveDate = new Date();
      }
      
      // Update document
      await document.update(updateData);
      
      // Fetch updated document with all user relationships
      const updatedDocument = await Document.findByPk(id, {
        include: [
          { model: User, as: 'creator', attributes: ['id', 'firstName', 'lastName', 'email', 'role'] },
          { model: User, as: 'reviewer', attributes: ['id', 'firstName', 'lastName', 'email', 'role'], required: false },
          { model: User, as: 'approver', attributes: ['id', 'firstName', 'lastName', 'email', 'role'], required: false }
        ]
      });
      
      res.json({
        message: `Document status updated to ${status}`,
        document: updatedDocument,
        actionBy: {
          user: req.user.firstName + ' ' + req.user.lastName,
          role: req.user.role,
          timestamp: new Date()
        }
      });
      
    } catch (error) {
      console.error('Update document status error:', error);
      res.status(500).json({ error: 'Failed to update document status' });
    }
  }
};

module.exports = documentController;