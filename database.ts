const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const fs = require('node:fs');
const path = require('node:path');

const officeNames = [
  'Accounting Office',
  'Admission Office',
  'Alumni Office',
  'Auxiliary Office',
  'Budget Office',
  'Bids and Awards Committee Office',
  'Business Affairs Unit',
  'Campus PIO',
  "Cashier's Office",
  'College of Engineering',
  'College of Information Technology',
  'Clinic / Infirmary',
  'College of Criminology',
  'College of Education',
  'Commission on Audit',
  'College of Industrial Technology',
  'Curriculum and Instruction Division',
  'Disaster Risk Readiness Management Office',
  'Environmental Science and Agroforestry Program',
  'Extension Services Unit',
  'Gender and Development Office',
  'General Administration and Support Services',
  'Guidance and Counseling Unit',
  'Human Resource Management Office',
  'Informations and Communications Technology Office',
  'Industry Linkages and Development Office',
  'Institutional Planning and Development Office',
  'Library',
  'Motorpool',
  'Office of Campus Administrator',
  'Office of the Student Affairs and Services',
  'Physical Plant and Development Office',
  'Publication Office',
  'Quality Assurance Office',
  'Reading Center',
  "Record's Office",
  "Registrar's Office",
  'Research and Development Center',
  'ROTC / NSTP Office',
  'Sentro ng Wika, Kultura at Sining',
  'Supply Office',
  'UMIS'
];

async function initializeSchema(pool) {
  const schema = fs.readFileSync(path.join(process.cwd(), 'database', 'schema.sql'), 'utf8');
  for (const statement of schema.split(/;\s*(?:\r?\n|$)/).map(value => value.trim()).filter(Boolean)) {
    if (/^(CREATE DATABASE|USE)\b/i.test(statement)) continue;
    await pool.query(statement);
  }
  await ensureLegacyCampusBudgetQuarterLimitsOptional(pool);
  await ensureOfficeQuotaQuarterLimits(pool);
  await synchronizeOfficeDirectory(pool);
}

function getDatabaseConnectionConfig() {
  if (process.env.DB_SSL && !['0', '1'].includes(process.env.DB_SSL)) {
    throw new Error('DB_SSL must be set to 1 to enable TLS or 0 to disable it.');
  }

  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (databaseUrl) {
    let url;
    try {
      url = new URL(databaseUrl);
    } catch {
      throw new Error('DATABASE_URL must be a valid MySQL connection URL.');
    }
    if (!['mysql:', 'mariadb:'].includes(url.protocol)) {
      throw new Error('DATABASE_URL must use the mysql:// or mariadb:// scheme.');
    }

    const databaseName = decodeURIComponent(url.pathname.replace(/^\/+/, ''));
    const user = decodeURIComponent(url.username);
    if (!databaseName || !user) {
      throw new Error('DATABASE_URL must include a database name and username.');
    }
    const sslMode = url.searchParams.get('ssl-mode')?.toUpperCase();
    const supportedSslModes = ['DISABLED', 'PREFERRED', 'REQUIRED', 'VERIFY_CA', 'VERIFY_IDENTITY'];
    if (sslMode && !supportedSslModes.includes(sslMode)) {
      throw new Error('DATABASE_URL contains an unsupported ssl-mode.');
    }
    const sslEnabled = sslMode ? sslMode !== 'DISABLED' : process.env.DB_SSL === '1';

    return {
      databaseName,
      host: url.hostname,
      port: Number(url.port) || 3306,
      connectionOptions: {
        host: url.hostname,
        port: Number(url.port) || 3306,
        user,
        password: decodeURIComponent(url.password),
        connectTimeout: 10000,
        ssl: sslEnabled
          ? {
            rejectUnauthorized: true,
            ca: process.env.DB_SSL_CA || undefined,
            servername: url.hostname
          }
          : undefined
      }
    };
  }

  const sslEnabled = process.env.DB_SSL === '1';
  return {
    databaseName: process.env.DB_NAME || 'cbsua_supply_office',
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT) || 3306,
    connectionOptions: {
      host: process.env.DB_HOST || '127.0.0.1',
      port: Number(process.env.DB_PORT) || 3306,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD || '',
      connectTimeout: 5000,
      ssl: sslEnabled
        ? {
          rejectUnauthorized: true,
          ca: process.env.DB_SSL_CA || undefined,
          servername: process.env.DB_HOST || '127.0.0.1'
        }
        : undefined
    }
  };
}

async function ensureOfficeQuotaQuarterLimits(pool) {
  const quarterColumns = [1, 2, 3, 4].map(quarter => `q${quarter}_limit`);
  const nullableColumns: string[] = [];
  for (const column of quarterColumns) {
    const [columns] = await pool.query(
      'SHOW COLUMNS FROM office_item_request_quotas LIKE ?',
      [column]
    );
    if (!columns.length) {
      await pool.query(
        `ALTER TABLE office_item_request_quotas ADD COLUMN ${column} INT UNSIGNED NULL DEFAULT NULL`
      );
      nullableColumns.push(column);
    } else if (columns[0].Null === 'YES') {
      nullableColumns.push(column);
    }
  }

  if (nullableColumns.length) {
    await pool.query(
      `UPDATE office_item_request_quotas
          SET q1_limit = COALESCE(q1_limit, FLOOR(annual_limit / 4) + (1 <= MOD(annual_limit, 4))),
              q2_limit = COALESCE(q2_limit, FLOOR(annual_limit / 4) + (2 <= MOD(annual_limit, 4))),
              q3_limit = COALESCE(q3_limit, FLOOR(annual_limit / 4) + (3 <= MOD(annual_limit, 4))),
              q4_limit = COALESCE(q4_limit, FLOOR(annual_limit / 4) + (4 <= MOD(annual_limit, 4)))`
    );
    for (const column of nullableColumns) {
      await pool.query(
        `ALTER TABLE office_item_request_quotas MODIFY COLUMN ${column} INT UNSIGNED NOT NULL`
      );
    }
  }
}

async function ensureLegacyCampusBudgetQuarterLimitsOptional(pool) {
  for (const quarter of [1, 2, 3, 4]) {
    const column = `q${quarter}_limit`;
    const [columns] = await pool.query(
      'SHOW COLUMNS FROM item_annual_request_budgets LIKE ?',
      [column]
    );
    if (columns.length && columns[0].Null === 'NO') {
      await pool.query(
        `ALTER TABLE item_annual_request_budgets MODIFY COLUMN ${column} INT UNSIGNED NULL DEFAULT NULL`
      );
    }
  }
}

async function synchronizeOfficeDirectory(pool) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [existingOffices] = await connection.query('SELECT id FROM offices ORDER BY id');
    for (const office of existingOffices) {
      await connection.query(
        'UPDATE offices SET office_code = ? WHERE id = ?',
        [`TMP-${office.id}`, office.id]
      );
    }

    for (const [index, name] of officeNames.entries()) {
      await connection.query(
        'INSERT IGNORE INTO offices (office_code, name, is_active) VALUES (?, ?, 1)',
        [`TMP-NEW-${index + 1}`, name]
      );
    }

    const [offices] = await connection.query('SELECT id, name FROM offices ORDER BY id');
    for (const office of offices) {
      const officeIndex = officeNames.indexOf(office.name);
      const officeCode = officeIndex === -1
        ? `LEGACY-${office.id}`
        : `OFF-${String(officeIndex + 1).padStart(3, '0')}`;
      await connection.query('UPDATE offices SET office_code = ? WHERE id = ?', [
        officeCode,
        office.id
      ]);
    }
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function seedSampleOfficeAllocations(pool) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [yearRows] = await connection.query('SELECT YEAR(CURRENT_DATE()) AS allocation_year');
    const allocationYear = Number(yearRows[0].allocation_year);
    const placeholders = officeNames.map(() => '?').join(', ');
    const [officeRows] = await connection.query(
      `SELECT id, name FROM offices WHERE is_active = 1 AND name IN (${placeholders})`,
      officeNames
    );
    const officeByName = new Map<string, { id: number; name: string }>(
      officeRows.map(office => [office.name, office] as [string, { id: number; name: string }])
    );
    const offices = officeNames
      .map(name => officeByName.get(name))
      .filter((office): office is { id: number; name: string } => Boolean(office));
    if (offices.length !== officeNames.length) {
      throw new Error('Sample allocations require every configured office to be active in the database.');
    }
    const [admins] = await connection.query(
      "SELECT id FROM users WHERE role = 'admin' AND is_active = 1 ORDER BY id LIMIT 1"
    );
    if (!admins[0]) throw new Error('An active administrator is required to seed sample allocations.');

    const minimumAnnualPerOffice = 4;
    const minimumCampusStock = offices.length * minimumAnnualPerOffice;
    const [items] = await connection.query(
      `SELECT id, item_code, name, unit, FLOOR(quantity_on_hand) AS stock
         FROM inventory_items
        WHERE is_active = 1 AND quantity_on_hand >= ?
        ORDER BY name, item_code`,
      [minimumCampusStock]
    );
    const seeded: Array<{
      itemCode: string;
      itemName: string;
      stock: number;
      officeCount: number;
      minimumAnnualPerOffice: number;
      remainder: number;
    }> = [];
    const skipped: Array<{ itemCode: string; reason: string }> = [];

    for (const item of items) {
      const [existing] = await connection.query(
        `SELECT
           (SELECT COUNT(*) FROM item_annual_request_budgets
             WHERE item_id = ? AND allocation_year = ?) AS budget_count,
           (SELECT COUNT(*) FROM office_item_request_quotas
             WHERE item_id = ? AND allocation_year = ?) AS quota_count,
           (SELECT COUNT(*) FROM stock_requests
             WHERE item_id = ? AND YEAR(created_at) = ?
               AND status NOT IN ('Rejected', 'Cancelled')) AS request_count`,
        [item.id, allocationYear, item.id, allocationYear, item.id, allocationYear]
      );
      if (Number(existing[0].budget_count) || Number(existing[0].quota_count)
        || Number(existing[0].request_count)) {
        skipped.push({ itemCode: item.item_code, reason: 'Existing budget, allocation, or active request' });
        continue;
      }

      const stock = Number(item.stock);
      const baseAllocation = Math.floor(stock / offices.length);
      const remainder = stock % offices.length;
      if (baseAllocation < minimumAnnualPerOffice) continue;

      await connection.query(
        `INSERT INTO item_annual_request_budgets
          (item_id, allocation_year, annual_limit, updated_by)
         VALUES (?, ?, ?, ?)`,
        [item.id, allocationYear, stock, admins[0].id]
      );
      for (const [index, office] of offices.entries()) {
        const annualLimit = baseAllocation + (index < remainder ? 1 : 0);
        await connection.query(
          `INSERT INTO office_item_request_quotas
            (office_id, item_id, allocation_year, annual_limit,
             q1_limit, q2_limit, q3_limit, q4_limit, updated_by)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            office.id,
            item.id,
            allocationYear,
            annualLimit,
            ...[1, 2, 3, 4].map(quarter =>
              Math.floor(annualLimit / 4) + (quarter <= annualLimit % 4 ? 1 : 0)),
            admins[0].id
          ]
        );
      }
      seeded.push({
        itemCode: item.item_code,
        itemName: item.name,
        stock,
        officeCount: offices.length,
        minimumAnnualPerOffice: baseAllocation,
        remainder
      });
    }

    await connection.commit();
    return { allocationYear, officeCount: offices.length, seeded, skipped };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

function getPassword(name) {
  const password = process.env[name];
  if (!password || password.length < 12 || password.length > 64
    || Buffer.byteLength(password, 'utf8') > 72
    || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    throw new Error(`${name} must be set to a 12-64 character password containing at least one letter and one number.`);
  }
  return password;
}

async function configureAccount(pool, role, envName, username, firstName, surname, position) {
  const [accounts] = await pool.query(
    'SELECT id, username, password_hash, position, is_active FROM users WHERE role = ? ORDER BY id LIMIT 1',
    [role]
  );
  const account = accounts[0];
  if (account) {
    if (!account.is_active) {
      throw new Error(`The existing ${role} account is inactive. Enable it in the database before starting the API.`);
    }
    if (!account.position) {
      await pool.query('UPDATE users SET position = ? WHERE id = ?', [position, account.id]);
    }
    if (account.password_hash) return;
    const passwordHash = await bcrypt.hash(getPassword(envName), 12);
    await pool.query('UPDATE users SET password_hash = ?, must_change_password = 0 WHERE id = ?', [
      passwordHash,
      account.id
    ]);
    console.log(`Configured the existing ${role} account "${account.username}" from ${envName}.`);
    return;
  }

  const passwordHash = await bcrypt.hash(getPassword(envName), 12);
  const [offices] = await pool.query('SELECT id FROM offices WHERE name = ? LIMIT 1', ['Supply Office']);
  await pool.query(
    `INSERT INTO users
      (username, password_hash, role, first_name, surname, position, office_id, must_change_password, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?, 0, 1)`,
    [
      username,
      passwordHash,
      role,
      firstName,
      surname,
      position,
      offices[0]?.id || null
    ]
  );
  console.log(`Created the initial ${role} account "${username}" using ${envName}.`);
}

async function initializeDatabase(options: { bootstrap?: boolean } = {}) {
  const bootstrap = options.bootstrap !== false;
  const databaseUrlConfigured = Boolean(process.env.DATABASE_URL?.trim());
  const { databaseName, host, port, connectionOptions } = getDatabaseConnectionConfig();
  if (!/^[A-Za-z0-9_]+$/.test(databaseName)) {
    throw new Error('The database name may contain only letters, numbers, and underscores.');
  }

  if (!connectionOptions.user) {
    throw new Error('Set DB_USER or DATABASE_URL to the configured MySQL account.');
  }
  if (!databaseUrlConfigured
    && process.env.DB_PASSWORD === undefined
    && process.env.DB_PASSWORD_CONFIGURED !== '1') {
    throw new Error('Set DB_PASSWORD to the MariaDB account password; use an empty value only if that account has no password.');
  }
  if (bootstrap && !databaseUrlConfigured) {
    const connection = await mysql.createConnection(connectionOptions);
    try {
      await connection.query(
        `CREATE DATABASE IF NOT EXISTS ${connection.escapeId(databaseName)} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
      );
    } finally {
      await connection.end();
    }
  }

  const hasConfiguredLimit = Boolean(process.env.DB_CONNECTION_LIMIT);
  const connectionLimit = hasConfiguredLimit
    ? Number(process.env.DB_CONNECTION_LIMIT)
    : 10;
  if (!Number.isInteger(connectionLimit) || connectionLimit < 1 || connectionLimit > 20) {
    throw new Error('DB_CONNECTION_LIMIT must be a whole number between 1 and 20.');
  }
  const queueLimit = Math.min(connectionLimit * 10, 100);
  const pool = mysql.createPool({
    ...connectionOptions,
    database: databaseName,
    waitForConnections: true,
    connectionLimit,
    queueLimit,
    dateStrings: true,
    decimalNumbers: true
  });

  try {
    if (!bootstrap) {
      await pool.query('SELECT 1');
      return pool;
    }
    console.log(`Connecting to MySQL at ${host}:${port}/${databaseName}.`);
    await initializeSchema(pool);
    await pool.query(`CREATE TABLE IF NOT EXISTS record_sequences (
      sequence_key VARCHAR(80) NOT NULL,
      next_value BIGINT UNSIGNED NOT NULL DEFAULT 0,
      PRIMARY KEY (sequence_key)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);

    const [userAvatarColumns] = await pool.query(
      "SHOW COLUMNS FROM users LIKE 'avatar_data'"
    );
    if (userAvatarColumns.length === 0) {
      await pool.query('ALTER TABLE users ADD COLUMN avatar_data LONGTEXT NULL AFTER email');
    }

    const [supplierLogoColumns] = await pool.query(
      "SHOW COLUMNS FROM suppliers LIKE 'logo_data'"
    );
    if (supplierLogoColumns.length === 0) {
      await pool.query('ALTER TABLE suppliers ADD COLUMN logo_data LONGTEXT NULL AFTER address');
    }

    const [attachmentColumns] = await pool.query(
      "SHOW COLUMNS FROM stock_receipts LIKE 'attachment_name'"
    );
    if (attachmentColumns.length === 0) {
      await pool.query('ALTER TABLE stock_receipts ADD COLUMN attachment_name VARCHAR(255) NULL AFTER remarks');
    }

    const [initialQuantityColumns] = await pool.query(
      "SHOW COLUMNS FROM inventory_items LIKE 'initial_quantity'"
    );
    if (initialQuantityColumns.length === 0) {
      await pool.query(
        'ALTER TABLE inventory_items ADD COLUMN initial_quantity DECIMAL(12,2) NOT NULL DEFAULT 0.00 AFTER quantity_on_hand'
      );
      await pool.query(
        `UPDATE inventory_items i
         LEFT JOIN (
           SELECT item_id, MIN(id) AS movement_id
             FROM stock_movements
            WHERE movement_type = 'Opening'
            GROUP BY item_id
         ) first_opening ON first_opening.item_id = i.id
         LEFT JOIN stock_movements opening ON opening.id = first_opening.movement_id
          SET i.initial_quantity = COALESCE(opening.quantity_after, i.quantity_on_hand)`
      );
    }

    await configureAccount(pool, 'admin', 'ADMIN_PASSWORD', process.env.ADMIN_USERNAME || 'admin',
      'Supply Office', 'Administrator', 'Head, Supply Office');
    await configureAccount(pool, 'staff', 'STAFF_PASSWORD', process.env.STAFF_USERNAME || 'staff',
      'Supply Office', 'Staff', 'Supply Staff Officer');

    await pool.query('SELECT 1');
    return pool;
  } catch (error) {
    await pool.end();
    throw error;
  }
}

module.exports = {
  getDatabaseConnectionConfig,
  initializeDatabase,
  seedSampleOfficeAllocations
};
