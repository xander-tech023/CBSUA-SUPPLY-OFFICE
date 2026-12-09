const path = require('node:path');
require('dotenv').config({ path: path.join(process.cwd(), '.env'), quiet: true });

const { initializeDatabase } = require('../database');

initializeDatabase().then(async pool => {
  await pool.end();
  console.log('Database schema and initial accounts are ready.');
}).catch(error => {
  console.error('Database bootstrap failed.', error);
  process.exitCode = 1;
});
