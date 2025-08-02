const User = require('./user');
const Document = require('./document');

// Define associations
User.hasMany(Document, { 
  foreignKey: 'createdBy', 
  as: 'createdDocuments' 
});

User.hasMany(Document, { 
  foreignKey: 'reviewedBy', 
  as: 'reviewedDocuments' 
});

User.hasMany(Document, { 
  foreignKey: 'approvedBy', 
  as: 'approvedDocuments' 
});

Document.belongsTo(User, { 
  foreignKey: 'createdBy', 
  as: 'creator' 
});

Document.belongsTo(User, { 
  foreignKey: 'reviewedBy', 
  as: 'reviewer' 
});

Document.belongsTo(User, { 
  foreignKey: 'approvedBy', 
  as: 'approver' 
});

module.exports = {
  User,
  Document
};