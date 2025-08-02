const { Sequelize } = require('sequelize');
require('dotenv').config();

// Force string conversion and validate
const dbConfig = {
  host: String(process.env.DB_HOST || 'localhost'),
  port: parseInt(process.env.DB_PORT || '5432'),
  database: String(process.env.DB_NAME || ''),
  username: String(process.env.DB_USER || ''),
  password: String(process.env.DB_PASS || ''),
};

console.log('Database config validation:');
console.log('Host:', dbConfig.host);
console.log('Port:', dbConfig.port);
console.log('Database:', dbConfig.database);
console.log('Username:', dbConfig.username);
console.log('Password type:', typeof dbConfig.password);
console.log('Password length:', dbConfig.password.length);

// Validate required fields
if (!dbConfig.database || !dbConfig.username || !dbConfig.password) {
  console.error('Missing required database configuration');
  process.exit(1);
}

const sequelize = new Sequelize(dbConfig.database, dbConfig.username, dbConfig.password, {
  host: dbConfig.host,
  port: dbConfig.port,
  dialect: 'postgres',
  logging: process.env.NODE_ENV === 'development' ? console.log : false,
  pool: {
    max: 5,
    min: 0,
    acquire: 30000,
    idle: 10000
  }
});

module.exports = { sequelize };