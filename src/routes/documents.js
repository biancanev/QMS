const express = require('express');
const router = express.Router();
const documentController = require('../controllers/documentController');
const { upload, handleUploadError } = require('../middleware/upload');
const { authenticate, authorize } = require('../middleware/auth');

console.log('Loading document routes...');

// All document routes require authentication
router.use(authenticate);

// GET /api/v1/documents - Get all documents
router.get('/', documentController.getAllDocuments);

// GET /api/v1/documents/types - Get document types
router.get('/types', (req, res) => {
  res.json({
    documentTypes: [
      { value: 'SOP', label: 'Standard Operating Procedure' },
      { value: 'WI', label: 'Work Instruction' },
      { value: 'POLICY', label: 'Company Policy' },
      { value: 'FORM', label: 'Forms and Templates' },
      { value: 'SPEC', label: 'Specification' },
      { value: 'DRAWING', label: 'Technical Drawing' },
      { value: 'MANUAL', label: 'Manual/Guide' },
      { value: 'OTHER', label: 'Other' }
    ],
    statuses: [
      { value: 'DRAFT', label: 'Draft' },
      { value: 'REVIEW', label: 'Under Review' },
      { value: 'APPROVED', label: 'Approved' },
      { value: 'OBSOLETE', label: 'Obsolete' },
      { value: 'ARCHIVED', label: 'Archived' }
    ],
    confidentialityLevels: [
      { value: 'PUBLIC', label: 'Public' },
      { value: 'INTERNAL', label: 'Internal Use' },
      { value: 'CONFIDENTIAL', label: 'Confidential' },
      { value: 'RESTRICTED', label: 'Restricted' }
    ],
    userInfo: {
      id: req.user.id,
      name: `${req.user.firstName} ${req.user.lastName}`,
      role: req.user.role,
      department: req.user.department,
      email: req.user.email
    }
  });
});

// GET /api/v1/documents/:id - Get specific document
router.get('/:id', documentController.getDocumentById);

// POST /api/v1/documents - Create document (Engineers and above)
router.post('/', 
  authorize('ADMIN', 'QUALITY_MANAGER', 'ENGINEER'),
  upload, 
  handleUploadError, 
  documentController.createDocument
);

// PUT /api/v1/documents/:id/status - Update document status
router.put('/:id/status', documentController.updateDocumentStatus);

// GET /api/v1/documents/:id/download - Download document
router.get('/:id/download', async (req, res) => {
  try {
    const { Document } = require('../models');
    
    const document = await Document.findByPk(req.params.id);
    
    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }
    
    // Basic access check
    if (req.user.role !== 'ADMIN' && 
        document.departmentRestriction && 
        document.departmentRestriction !== req.user.department) {
      return res.status(403).json({ 
        error: 'Access denied to this document.' 
      });
    }
    
    const fs = require('fs');
    if (!fs.existsSync(document.filePath)) {
      return res.status(404).json({ error: 'File not found' });
    }
    
    console.log(`Download: ${document.documentNumber} by ${req.user.email}`);
    
    res.setHeader('Content-Disposition', `attachment; filename="${document.fileName}"`);
    res.setHeader('Content-Type', document.mimeType);
    
    const fileStream = fs.createReadStream(document.filePath);
    fileStream.pipe(res);
    
  } catch (error) {
    console.error('Download error:', error);
    res.status(500).json({ error: 'Download failed' });
  }
});

// DELETE /api/v1/documents/:id - Archive document
router.delete('/:id', authorize('ADMIN', 'QUALITY_MANAGER'), async (req, res) => {
  try {
    const { Document } = require('../models');
    
    const document = await Document.findByPk(req.params.id);
    
    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }
    
    // Only admin or document creator can archive
    if (req.user.role !== 'ADMIN' && document.createdBy !== req.user.id) {
      return res.status(403).json({ 
        error: 'Access denied.' 
      });
    }
    
    await document.update({ status: 'ARCHIVED' });
    
    console.log(`Archived: ${document.documentNumber} by ${req.user.email}`);
    
    res.json({ 
      message: 'Document archived successfully',
      archivedBy: `${req.user.firstName} ${req.user.lastName}`
    });
    
  } catch (error) {
    console.error('Archive error:', error);
    res.status(500).json({ error: 'Archive failed' });
  }
});

console.log('Document routes loaded successfully');

module.exports = router;