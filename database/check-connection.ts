const mysql = require('mysql2/promise');
const path = require('node:path');
require('dotenv').config({ path: path.join(process.cwd(), '.env'), quiet: true });
const { getDatabaseConnectionConfig } = require('../database');

async function checkConnection() {
  const databaseUrlConfigured = Boolean(process.env.DATABASE_URL?.trim());
  const { host, port, databaseName, connectionOptions } = getDatabaseConnectionConfig();
  if (!connectionOptions.user) {
    throw new Error('DB_USER or DATABASE_URL is missing. Configure the MySQL account used by this application.');
  }
  if (!databaseUrlConfigured
    && process.env.DB_PASSWORD === undefined
    && process.env.DB_PASSWORD_CONFIGURED !== '1') {
    throw new Error('DB_PASSWORD is missing. Enter the MySQL password, or leave it blank only if the account has no password.');
  }

  const connection = await mysql.createConnection({
    ...connectionOptions,
    database: databaseName
  });
  try {
    await connection.query('SELECT 1');
    const [accounts] = await connection.execute(
      `SELECT role, password_hash, is_active
         FROM users
        WHERE role IN ('admin', 'staff')
        ORDER BY id`
    );
    const admin = accounts.find(account => account.role === 'admin');
    const staff = accounts.find(account => account.role === 'staff');
    if ((admin && !Number(admin.is_active)) || (staff && !Number(staff.is_active))) {
      throw new Error('The first admin or staff account is inactive. Enable it in the database before starting the API.');
    }
    return {
      host,
      port,
      database: databaseName,
      adminPasswordRequired: !admin || !admin.password_hash,
      staffPasswordRequired: !staff || !staff.password_hash
    };
  } finally {
    await connection.end();
  }
}

checkConnection().then(connection => {
  console.log(JSON.stringify(connection));
}).catch(error => {
  console.error(`MySQL connection check failed: ${error.message}`);
  process.exitCode = 1;
});
