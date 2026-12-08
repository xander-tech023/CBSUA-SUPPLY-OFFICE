const mysql = require('mysql2/promise');

async function checkConnection() {
  const host = process.env.DB_HOST || '127.0.0.1';
  const port = Number(process.env.DB_PORT) || 3306;
  const database = process.env.DB_NAME || 'cbsua_supply_office';
  const user = process.env.DB_USER;
  if (!user) {
    throw new Error('DB_USER is missing. Enter the MariaDB username used by your Workbench connection.');
  }
  if (process.env.DB_PASSWORD === undefined && process.env.DB_PASSWORD_CONFIGURED !== '1') {
    throw new Error('DB_PASSWORD is missing. Enter the MySQL password, or leave it blank only if the account has no password.');
  }

  const connection = await mysql.createConnection({
    host,
    port,
    database,
    user,
    password: process.env.DB_PASSWORD || ''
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
      database,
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
