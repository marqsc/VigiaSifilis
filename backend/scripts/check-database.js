require('dotenv').config();

const pool = require('../src/config/database');

async function checkDatabase() {
  try {
    await pool.query('SELECT 1');
    console.log('Database connection successful.');
  } catch (error) {
    console.error(`Database connection failed: ${error.message}`);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

checkDatabase();
