const { sequelize } = require('./database');

const syncDatabase = async () => {
  try {
    await sequelize.authenticate();
    console.log('Database connection established.');
    
    // Import models and associations
    const { User, Document } = require('../models');
    
    console.log('Models and associations imported.');
    
    // Sync all models with associations
    await sequelize.sync({ force: false, alter: true });
    
    console.log('✅ All tables created/verified with foreign key relationships.');
    
    // Show table information
    const tableNames = await sequelize.getQueryInterface().showAllTables();
    console.log('Tables in database:', tableNames);
    
  } catch (error) {
    console.error('Database sync failed:', error);
  }
};

// Run if called directly
if (require.main === module) {
  syncDatabase();
}

module.exports = syncDatabase;