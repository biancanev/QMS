const { Client } = require('pg');

const client = new Client({
  host: 'localhost',
  port: 5432,
  database: 'qms_dev',
  user: 'qms_user',
  password: 'qms_password_2025',
});

async function testConnection() {
  try {
    console.log('Testing with hardcoded credentials...');
    await client.connect();
    console.log('✅ Hardcoded connection successful!');
    
    await client.end();
  } catch (error) {
    console.error('❌ Hardcoded connection failed:', error.message);
  }
}

testConnection();