const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');
const bcrypt = require('bcryptjs');

const User = sequelize.define('User', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  
  firstName: {
    type: DataTypes.STRING,
    allowNull: false,
    validate: {
      len: [1, 50],
      notEmpty: true
    }
  },
  
  lastName: {
    type: DataTypes.STRING,
    allowNull: false,
    validate: {
      len: [1, 50],
      notEmpty: true
    }
  },
  
  email: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
    validate: {
      isEmail: true,
      notEmpty: true
    }
  },
  
  password: {
    type: DataTypes.STRING,
    allowNull: false,
    validate: {
      len: [8, 255],
      notEmpty: true
    }
  },
  
  role: {
    type: DataTypes.ENUM(
      'ADMIN',
      'QUALITY_MANAGER',
      'ENGINEER',
      'TECHNICIAN',
      'VIEWER'
    ),
    defaultValue: 'VIEWER',
    allowNull: false
  },
  
  status: {
    type: DataTypes.ENUM('ACTIVE', 'INACTIVE', 'PENDING'),
    defaultValue: 'PENDING',
    allowNull: false
  },
  
  department: {
    type: DataTypes.STRING,
    validate: {
      len: [0, 100]
    }
  },
  
  jobTitle: {
    type: DataTypes.STRING,
    validate: {
      len: [0, 100]
    }
  },
  
  lastLogin: {
    type: DataTypes.DATE
  },
  
  passwordChangedAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  },
  
  loginAttempts: {
    type: DataTypes.INTEGER,
    defaultValue: 0
  },
  
  lockedUntil: {
    type: DataTypes.DATE
  }
  
}, {
  timestamps: true,
  tableName: 'users',
  hooks: {
    beforeCreate: async (user) => {
      if (user.password) {
        user.password = await bcrypt.hash(user.password, 12);
      }
    },
    
    beforeUpdate: async (user) => {
      if (user.changed('password')) {
        user.password = await bcrypt.hash(user.password, 12);
        user.passwordChangedAt = new Date();
      }
    }
  }
});

// Add instance methods
User.prototype.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

User.prototype.isAccountLocked = function() {
  return !!(this.lockedUntil && this.lockedUntil > Date.now());
};

User.prototype.getFullName = function() {
  return `${this.firstName} ${this.lastName}`;
};

// Add class method
User.findByEmail = function(email) {
  return this.findOne({ where: { email: email.toLowerCase() } });
};

module.exports = User;