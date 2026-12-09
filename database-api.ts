const bcrypt = require('bcryptjs');
const crypto = require('node:crypto');
const nodemailer = require('nodemailer');

const SESSION_COOKIE = 'cbsua_supply_session';
const SEQUENCES_TABLE = 'record_sequences';

class ApiError extends Error {
  status: number;

  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function getErrorCode(error: unknown): string | undefined {
  if (typeof error !== 'object' || error === null || !('code' in error)) return undefined;
  return typeof error.code === 'string' ? error.code : undefined;
}

function route(handler) {
  return (request, response, next) => Promise.resolve(handler(request, response, next)).catch(next);
}

function createErrorHandler() {
  return (error, request, response, next) => {
    if (response.headersSent) return next(error);
    if (error instanceof Error && error.message === 'Queue limit reached.') {
      response.setHeader('Retry-After', '1');
      return response.status(503).json({
        error: 'The service is busy handling other requests. Please retry shortly.'
      });
    }
    if (getErrorCode(error) === 'ER_DUP_ENTRY') {
      return response.status(409).json({ error: 'A record with that code or name already exists.' });
    }
    if (['ER_NO_REFERENCED_ROW_2', 'ER_BAD_NULL_ERROR'].includes(getErrorCode(error) || '')) {
      return response.status(400).json({ error: 'The submitted record references missing or incomplete data.' });
    }
    const status = Number(error.status) || 500;
    if (status >= 500) console.error('Database API request failed.', error);
    return response.status(status).json({
      error: status >= 500 ? 'The database operation failed. Check the API log for details.' : error.message
    });
  };
}

function parseCookies(header = '') {
  return Object.fromEntries(header.split(';').map(part => {
    const separator = part.indexOf('=');
    if (separator < 0) return ['', ''];
    const key = part.slice(0, separator).trim();
    try {
      return [key, decodeURIComponent(part.slice(separator + 1).trim())];
    } catch {
      return [key, ''];
    }
  }).filter(([key]) => key));
}

function profileFromRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    username: row.username,
    firstName: row.first_name,
    middleName: row.middle_name || '',
    surname: row.surname,
    name: [row.first_name, row.middle_name, row.surname].filter(Boolean).join(' '),
    title: row.position || '',
    role: row.role,
    employeeId: row.employee_id || '',
    office: row.office || '',
    officeId: row.office_code || '',
    email: row.email || '',
    hasAvatar: Boolean(row.has_avatar)
  };
}

async function findSession(pool, request) {
  const token = parseCookies(request.headers.cookie)[SESSION_COOKIE];
  if (!token || !/^[a-f0-9]{64}$/i.test(token)) return null;
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  const [rows] = await pool.execute(
    `SELECT u.id, u.username, u.role, u.first_name, u.middle_name, u.surname, u.employee_id,
            u.position, u.email, u.avatar_data IS NOT NULL AS has_avatar,
            o.name AS office, o.office_code
       FROM user_sessions s
       JOIN users u ON u.id = s.user_id
       LEFT JOIN offices o ON o.id = u.office_id
      WHERE s.token_hash = ? AND s.expires_at > NOW() AND u.is_active = 1
      LIMIT 1`,
    [tokenHash]
  );
  return profileFromRow(rows[0]);
}

function requireAuth(pool) {
  return route(async (request, response, next) => {
    request.user = await findSession(pool, request);
    if (!request.user) throw new ApiError(401, 'Your session has expired. Please sign in again.');
    return next();
  });
}

function requireRoles(...roles) {
  return (request, response, next) => {
    if (!roles.includes(request.user?.role)) {
      return next(new ApiError(403, 'You do not have permission to perform this action.'));
    }
    return next();
  };
}

function issueCookie(response, request, token, maxAge, remember) {
  const secure = request.secure ? '; Secure' : '';
  const persistence = remember ? `; Max-Age=${maxAge}` : '';
  response.setHeader('Set-Cookie',
    `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax${persistence}${secure}`);
}

function clearCookie(response, request) {
  const secure = request.secure ? '; Secure' : '';
  response.setHeader('Set-Cookie', `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`);
}

function normaliseSupplyClassification(value) {
  const normalized = String(value || '').trim().toLowerCase().replace(/\s+item$/, '');
  const classifications = {
    consumable: 'Consumable',
    'semi-expendable': 'Semi-expendable',
    'fixed asset': 'Fixed Asset'
  };
  return classifications[normalized] || '';
}

function toDocumentType(value) {
  const type = String(value || '').toUpperCase();
  if (['RIS', 'ICS', 'PAR'].includes(type)) return type;
  throw new ApiError(400, 'Choose a valid document type.');
}

function dateOnly(value, label = 'Date') {
  const text = String(value || '').trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!match) throw new ApiError(400, `${label} must be a valid calendar date.`);
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  if (date.getUTCFullYear() !== Number(match[1])
    || date.getUTCMonth() !== Number(match[2]) - 1
    || date.getUTCDate() !== Number(match[3])) {
    throw new ApiError(400, `${label} must be a valid calendar date.`);
  }
  return text;
}

function optionalDate(value, label) {
  return value === null || value === undefined || value === '' ? null : dateOnly(value, label);
}

function numericValue(value: unknown, label: string, options?: { minimum?: number; allowEmpty?: false }): number;
function numericValue(value: unknown, label: string, options: { minimum?: number; allowEmpty: true }): number | null;
function numericValue(
  value: unknown,
  label: string,
  { minimum = 0, allowEmpty = false }: { minimum?: number; allowEmpty?: boolean } = {}
): number | null {
  if ((value === null || value === undefined || value === '') && allowEmpty) return null;
  const number = Number(value);
  if (!Number.isFinite(number) || number < minimum) {
    const requirement = minimum === 0
      ? 'zero or greater'
      : minimum < 1
        ? 'greater than zero'
        : `at least ${minimum}`;
    throw new ApiError(400, `${label} must be ${requirement}.`);
  }
  return number;
}

function requestedQuantity(value) {
  const quantity = Number.parseFloat(String(value || ''));
  if (!Number.isFinite(quantity) || quantity <= 0) {
    throw new ApiError(400, 'Enter a valid request quantity.');
  }
  return quantity;
}

function allocationInteger(value, label, { minimum = 0 } = {}) {
  if (value === null || value === undefined || String(value).trim() === '') {
    throw new ApiError(400, `${label} is required.`);
  }
  const number = Number(value);
  if (!Number.isSafeInteger(number) || number < minimum) {
    throw new ApiError(400, `${label} must be a whole number of at least ${minimum}.`);
  }
  return number;
}

function quarterlyAllocation(annualLimit, quarter) {
  const base = Math.floor(annualLimit / 4);
  const remainder = annualLimit % 4;
  return base + (quarter <= remainder ? 1 : 0);
}

function makeReference(prefix, year, month, number) {
  return `${prefix}-${year}-${month}-${String(number).padStart(3, '0')}`;
}

function makeYearCode(prefix, year, number) {
  return `${prefix}-${year}-${String(number).padStart(3, '0')}`;
}

async function withTransaction(pool, operation) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const result = await operation(connection);
    await connection.commit();
    return result;
  } catch (error) {
    try {
      await connection.rollback();
    } catch (rollbackError) {
      console.error('The database transaction could not be rolled back.', rollbackError);
    }
    throw error;
  } finally {
    connection.release();
  }
}

async function nextSequence(connection, key, minimum = 0) {
  await connection.execute(
    `INSERT INTO ${SEQUENCES_TABLE} (sequence_key, next_value) VALUES (?, 0)
     ON DUPLICATE KEY UPDATE sequence_key = VALUES(sequence_key)`,
    [key]
  );
  const [rows] = await connection.execute(
    `SELECT next_value FROM ${SEQUENCES_TABLE} WHERE sequence_key = ? FOR UPDATE`,
    [key]
  );
  const next = Math.max(Number(rows[0].next_value), minimum) + 1;
  await connection.execute(
    `UPDATE ${SEQUENCES_TABLE} SET next_value = ? WHERE sequence_key = ?`,
    [next, key]
  );
  return next;
}

async function nextCodeNumber(connection, key, table, column, prefix) {
  const [rows] = await connection.query(
    `SELECT COALESCE(MAX(CAST(SUBSTRING_INDEX(${column}, '-', -1) AS UNSIGNED)), 0) AS maximum
       FROM ${table} WHERE ${column} LIKE ?`,
    [`${prefix}%`]
  );
  return nextSequence(connection, key, Number(rows[0].maximum));
}

async function generatePropertyNumber(connection, requestDate) {
  const year = requestDate.slice(0, 4);
  const month = requestDate.slice(5, 7);
  const number = await nextCodeNumber(
    connection,
    `PAR-${year}-${month}`,
    'stock_requests',
    'property_number',
    `PAR-${year}-${month}-`
  );
  return makeReference('PAR', year, month, number);
}

async function insertCategory(connection, name) {
  const normalizedName = String(name || '').trim();
  if (normalizedName.length < 2 || normalizedName.length > 50) {
    throw new ApiError(400, 'Category names must contain 2-50 characters.');
  }
  const [existing] = await connection.execute(
    'SELECT id, category_code FROM item_categories WHERE LOWER(name) = LOWER(?) AND is_active = 1 LIMIT 1',
    [normalizedName]
  );
  if (existing[0]) return existing[0];
  const temporaryCode = `TMP-${crypto.randomBytes(8).toString('hex')}`;
  const [result] = await connection.execute(
    'INSERT INTO item_categories (category_code, name, is_active) VALUES (?, ?, 1)',
    [temporaryCode, normalizedName]
  );
  const categoryCode = `CAT-${String(result.insertId).padStart(3, '0')}`;
  await connection.execute('UPDATE item_categories SET category_code = ? WHERE id = ?', [
    categoryCode,
    result.insertId
  ]);
  return { id: result.insertId, category_code: categoryCode };
}

async function supplierIdByName(connection, name) {
  const supplierName = String(name || '').trim();
  if (!supplierName) throw new ApiError(400, 'Choose a valid active supplier.');
  const [rows] = await connection.execute(
    'SELECT id FROM suppliers WHERE name = ? AND is_active = 1 LIMIT 1',
    [supplierName]
  );
  if (!rows[0]) throw new ApiError(400, 'Choose a valid active supplier.');
  return rows[0].id;
}

async function officeByName(connection, name) {
  const officeName = String(name || '').trim();
  const [rows] = await connection.execute(
    'SELECT id, office_code, name FROM offices WHERE name = ? AND is_active = 1 LIMIT 1',
    [officeName]
  );
  if (!rows[0]) throw new ApiError(400, 'Choose a valid active office.');
  return rows[0];
}

async function getItemByCode(connection, code, lock = false) {
  const [rows] = await connection.execute(
    `SELECT id, item_code, name, unit, quantity_on_hand, minimum_quantity, expiry_date, supply_classification
       FROM inventory_items WHERE item_code = ? AND is_active = 1${lock ? ' FOR UPDATE' : ''}`,
    [String(code || '')]
  );
  if (!rows[0]) throw new ApiError(404, 'The inventory item could not be found.');
  return rows[0];
}

async function enforceOfficeItemQuota(connection, officeId, item, quantity, year, quarter, excludedRequestId = null) {
  const [quotaRows] = await connection.execute(
    `SELECT annual_limit, q1_limit, q2_limit, q3_limit, q4_limit
       FROM office_item_request_quotas
      WHERE office_id = ? AND item_id = ? AND allocation_year = ? FOR UPDATE`,
    [officeId, item.id, year]
  );
  if (!quotaRows[0]) {
    throw new ApiError(409, `No ${year} request allocation has been assigned to this office for ${item.name}.`);
  }

  const annualLimit = Number(quotaRows[0].annual_limit);
  const quarterLimit = Number(quotaRows[0][`q${quarter}_limit`]);
  const exclusion = excludedRequestId === null ? '' : ' AND id <> ?';
  const usageParameters = [quarter, officeId, item.id, year];
  if (excludedRequestId !== null) usageParameters.push(excludedRequestId);
  const [usageRows] = await connection.execute(
    `SELECT COALESCE(SUM(quantity), 0) AS annual_used,
            COALESCE(SUM(CASE WHEN QUARTER(created_at) = ? THEN quantity ELSE 0 END), 0) AS quarter_used
       FROM stock_requests
      WHERE office_id = ? AND item_id = ? AND YEAR(created_at) = ?
        AND status NOT IN ('Rejected', 'Cancelled')${exclusion}`,
    usageParameters
  );
  const annualUsed = Number(usageRows[0].annual_used);
  const quarterUsed = Number(usageRows[0].quarter_used);
  if (annualUsed + quantity > annualLimit) {
    throw new ApiError(409,
      `The annual allocation for ${item.name} is ${annualLimit} ${item.unit}; ${Math.max(0, annualLimit - annualUsed)} remain.`);
  }
  if (quarterUsed + quantity > quarterLimit) {
    throw new ApiError(409,
      `The Q${quarter} allocation for ${item.name} is ${quarterLimit} ${item.unit}; ${Math.max(0, quarterLimit - quarterUsed)} remain.`);
  }
}

async function setOfficeItemQuota(connection, record, user) {
  if (user.role !== 'admin') {
    throw new ApiError(403, 'Only administrators can assign office request allocations.');
  }
  const [calendarRows] = await connection.execute(
    'SELECT YEAR(CURRENT_DATE()) AS allocation_year'
  );
  const year = allocationInteger(record.year, 'Allocation year', { minimum: 2000 });
  if (year !== Number(calendarRows[0].allocation_year)) {
    throw new ApiError(400, 'Allocations can only be changed for the current year.');
  }
  const annualBudget = allocationInteger(
    record.annualBudget,
    'Campus PPMP quantity (Project Procurement Management Plan)'
  );
  const officeAnnualLimit = allocationInteger(record.officeAnnualLimit, 'Office annual allocation');
  const quarterLimits = Array.isArray(record.quarterLimits) && record.quarterLimits.length === 4
    ? record.quarterLimits.map((limit, index) => allocationInteger(limit, `Q${index + 1} allocation`))
    : [1, 2, 3, 4].map(quarter => quarterlyAllocation(officeAnnualLimit, quarter));
  if (quarterLimits.reduce((total, limit) => total + limit, 0) !== officeAnnualLimit) {
    throw new ApiError(400, 'Quarterly allocations must add up to the office annual allocation.');
  }
  if (officeAnnualLimit > annualBudget) {
    throw new ApiError(400, 'An office allocation cannot exceed the campus PPMP quantity.');
  }

  const item = await getItemByCode(connection, record.itemId, true);
  const [officeRows] = await connection.execute(
    'SELECT id, name FROM offices WHERE office_code = ? AND is_active = 1 FOR UPDATE',
    [String(record.officeId || '')]
  );
  if (!officeRows[0]) throw new ApiError(400, 'Choose a valid active office.');
  const office = officeRows[0];

  await connection.execute(
    `INSERT INTO item_annual_request_budgets (item_id, allocation_year, annual_limit, updated_by)
     VALUES (?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE annual_limit = VALUES(annual_limit), updated_by = VALUES(updated_by)`,
    [item.id, year, annualBudget, user.id]
  );
  const [budgetRows] = await connection.execute(
    `SELECT annual_limit FROM item_annual_request_budgets
      WHERE item_id = ? AND allocation_year = ? FOR UPDATE`,
    [item.id, year]
  );
  const [otherAllocationRows] = await connection.execute(
    `SELECT COALESCE(SUM(annual_limit), 0) AS allocated
       FROM office_item_request_quotas
      WHERE item_id = ? AND allocation_year = ? AND office_id <> ?`,
    [item.id, year, office.id]
  );
  const totalAllocated = Number(otherAllocationRows[0].allocated) + officeAnnualLimit;
  if (totalAllocated > Number(budgetRows[0].annual_limit)) {
    throw new ApiError(409,
      `This would allocate ${totalAllocated} ${item.unit}, exceeding the campus PPMP quantity of ${Number(budgetRows[0].annual_limit)}.`);
  }

  await connection.execute(
    `SELECT annual_limit FROM office_item_request_quotas
      WHERE office_id = ? AND item_id = ? AND allocation_year = ? FOR UPDATE`,
    [office.id, item.id, year]
  );
  await connection.execute(
    `INSERT INTO office_item_request_quotas
      (office_id, item_id, allocation_year, annual_limit, q1_limit, q2_limit, q3_limit, q4_limit, updated_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE annual_limit = VALUES(annual_limit),
       q1_limit = VALUES(q1_limit), q2_limit = VALUES(q2_limit),
       q3_limit = VALUES(q3_limit), q4_limit = VALUES(q4_limit),
       updated_by = VALUES(updated_by)`,
    [office.id, item.id, year, officeAnnualLimit, ...quarterLimits, user.id]
  );
  const [usageRows] = await connection.execute(
    `SELECT COALESCE(SUM(quantity), 0) AS annual_used,
            COALESCE(SUM(CASE WHEN QUARTER(created_at) = 1 THEN quantity ELSE 0 END), 0) AS q1_used,
            COALESCE(SUM(CASE WHEN QUARTER(created_at) = 2 THEN quantity ELSE 0 END), 0) AS q2_used,
            COALESCE(SUM(CASE WHEN QUARTER(created_at) = 3 THEN quantity ELSE 0 END), 0) AS q3_used,
            COALESCE(SUM(CASE WHEN QUARTER(created_at) = 4 THEN quantity ELSE 0 END), 0) AS q4_used
       FROM stock_requests
      WHERE office_id = ? AND item_id = ? AND YEAR(created_at) = ?
        AND status NOT IN ('Rejected', 'Cancelled')`,
    [office.id, item.id, year]
  );
  const usage = usageRows[0];
  if (Number(usage.annual_used) > officeAnnualLimit
    || [1, 2, 3, 4].some(quarter =>
      Number(usage[`q${quarter}_used`]) > quarterLimits[quarter - 1])) {
    throw new ApiError(409, 'The new allocation cannot be lower than requests already recorded for this office and item.');
  }
  return `${office.office_code}:${item.item_code}:${year}`;
}

async function saveCategory(connection, record) {
  const category = await insertCategory(connection, record.name);
  return category.category_code;
}

async function saveItem(connection, record, user) {
  const name = String(record.name || '').trim();
  const unit = String(record.unit || '').trim();
  if (!name || name.length > 200 || !unit || unit.length > 40) {
    throw new ApiError(400, 'Enter a valid item name and unit.');
  }
  const quantity = numericValue(record.quantity, 'Opening quantity');
  const minimum = numericValue(record.minimum, 'Minimum quantity');
  const category = await insertCategory(connection, record.category);
  const supplier = await supplierIdByName(connection, record.supplier);
  const classification = normaliseSupplyClassification(record.supplyClassification);
  if (!classification) throw new ApiError(400, 'Choose a valid supply classification.');
  const itemCode = `ITM-${String(await nextCodeNumber(
    connection, 'ITM', 'inventory_items', 'item_code', 'ITM-'
  )).padStart(3, '0')}`;

  const [result] = await connection.execute(
    `INSERT INTO inventory_items
      (item_code, name, description, category_id, supplier_id, supply_classification, unit,
       quantity_on_hand, initial_quantity, minimum_quantity, expiry_date, property_number, specifications,
       estimated_useful_life_years, unit_cost, date_acquired, created_by, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
    [
      itemCode, name, String(record.description || '').trim() || null, category?.id || null, supplier,
      classification, unit, quantity, quantity, minimum, optionalDate(record.expiry, 'Expiry date'),
      record.propertyNumber || null,
      record.specifications || null, numericValue(record.estimatedUsefulLifeYears, 'Useful life', { allowEmpty: true }),
      numericValue(record.unitCost, 'Unit cost', { allowEmpty: true }),
      optionalDate(record.dateAcquired, 'Acquisition date'), user.id
    ]
  );
  if (quantity > 0) {
    await connection.execute(
      `INSERT INTO stock_movements (item_id, movement_type, quantity_change, quantity_after, performed_by, notes)
       VALUES (?, 'Opening', ?, ?, ?, ?)`,
      [result.insertId, quantity, quantity, user.id, 'Opening inventory balance']
    );
  }
  return itemCode;
}

async function saveSupplier(connection, record) {
  const name = String(record.name || '').trim();
  const category = String(record.category || '').trim();
  const contact = String(record.contact || '').trim();
  const address = String(record.address || '').trim();
  const { phone, email } = validateSupplierContactDetails(record.phone, record.email);
  const logoData = validateSupplierLogo(record.logoData);
  if (!name || name.length > 150 || category.length > 150
    || !contact || contact.length > 150 || !address) {
    throw new ApiError(400, 'Enter a supplier name, contact person, and address within the allowed lengths.');
  }
  const supplierCode = `SUP-${String(await nextCodeNumber(
    connection, 'SUP', 'suppliers', 'supplier_code', 'SUP-'
  )).padStart(3, '0')}`;
  await connection.execute(
    `INSERT INTO suppliers (supplier_code, name, category, contact_person, phone, email, address, logo_data, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`,
    [supplierCode, name, category || null, contact, phone, email, address, logoData]
  );
  return supplierCode;
}

function validateSupplierLogo(value) {
  const logoData = String(value || '').trim();
  if (!logoData) return null;
  const match = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(logoData);
  if (!match) throw new ApiError(400, 'Choose a PNG, JPG, or WebP image for the supplier logo.');

  const image = Buffer.from(match[2], 'base64');
  if (image.length > 10 * 1024 * 1024 || image.toString('base64') !== match[2]) {
    throw new ApiError(400, 'The supplier logo must be a valid image no larger than 10 MB.');
  }
  const isPng = match[1] === 'png' && image.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'));
  const isJpeg = match[1] === 'jpeg' && image.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]));
  const isWebp = match[1] === 'webp' && image.length >= 12
    && image.toString('ascii', 0, 4) === 'RIFF'
    && image.toString('ascii', 8, 12) === 'WEBP';
  if (!isPng && !isJpeg && !isWebp) {
    throw new ApiError(400, 'The selected file does not match a supported image format.');
  }
  return logoData;
}

function validateSupplierContactDetails(phoneValue, emailValue) {
  const phone = String(phoneValue || '').trim();
  const email = String(emailValue || '').trim().toLowerCase();
  const emailPattern = /^[A-Z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[A-Z0-9!#$%&'*+/=?^_`{|}~-]+)*@(?:[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?\.)+[A-Z]{2,63}$/i;
  if (!/^09\d{9}$/.test(phone)) {
    throw new ApiError(400, 'Enter an 11-digit mobile number starting with 09.');
  }
  if (email.length > 254 || !emailPattern.test(email)) {
    throw new ApiError(400, 'Enter a valid email address with a public or institutional domain.');
  }
  return { phone, email };
}

async function saveRequest(connection, record, user) {
  const item = await getItemByCode(connection, record.itemId, true);
  const quantity = requestedQuantity(record.quantity);
  if (!Number.isSafeInteger(quantity)) {
    throw new ApiError(400, 'Enter a whole-number request quantity.');
  }
  if (user.role === 'end-user' && quantity > Number(item.quantity_on_hand)) {
    throw new ApiError(409, `Only ${Number(item.quantity_on_hand)} ${item.unit} are currently available.`);
  }
  const supply = normaliseSupplyClassification(record.supplyClassification);
  const documentType = toDocumentType(record.documentType);
  if (!supply || (documentType === 'RIS' && supply !== 'Consumable')
    || (documentType === 'ICS' && supply !== 'Semi-expendable')
    || (documentType === 'PAR' && supply !== 'Fixed Asset')) {
    throw new ApiError(400, 'The supply classification and document type do not match.');
  }
  if (normaliseSupplyClassification(item.supply_classification) !== supply) {
    throw new ApiError(400, 'The selected inventory item does not match the supply classification.');
  }
  const office = await officeByName(connection, user.role === 'end-user' ? user.office : record.office);
  const recipient = user.role === 'end-user' ? user.name : String(record.recipient || '').trim();
  const employeeId = user.role === 'end-user' ? user.employeeId : String(record.employeeId || '').trim().toUpperCase();
  if (!recipient || recipient.length > 150 || !/^[A-Z0-9-]{3,24}$/.test(employeeId)) {
    throw new ApiError(400, 'Enter a valid recipient name and employee ID.');
  }

  const requestDate = dateOnly(record.date, 'Request date');
  const [quotaPeriodRows] = await connection.execute(
    'SELECT YEAR(CURRENT_DATE()) AS allocation_year, QUARTER(CURRENT_DATE()) AS allocation_quarter'
  );
  await enforceOfficeItemQuota(
    connection, office.id, item, quantity,
    Number(quotaPeriodRows[0].allocation_year), Number(quotaPeriodRows[0].allocation_quarter)
  );
  const date = new Date(`${requestDate}T00:00:00Z`);
  const year = String(date.getUTCFullYear());
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');

  const requestNumber = await nextCodeNumber(
    connection, `REQ-${year}-${month}`, 'stock_requests', 'request_code', `REQ-${year}-${month}-`
  );
  const requestCode = makeReference('REQ', year, month, requestNumber);
  const classificationDetails = record.classificationDetails || {};
  const fundCluster = makeReference('FC', year, month, await nextCodeNumber(
    connection, `FC-${year}`, 'stock_requests', 'fund_cluster', `FC-${year}-`
  ));
  const enteredPurchaseOrderNumber = String(classificationDetails.purchaseOrderNumber || '').trim();
  const enteredIarNumber = String(classificationDetails.iarNumber || '').trim();
  if (enteredPurchaseOrderNumber.length > 80 || enteredIarNumber.length > 80) {
    throw new ApiError(400, 'P.O. and IAR numbers must be 80 characters or fewer.');
  }
  const purchaseOrderNumber = enteredPurchaseOrderNumber || makeReference('PO', year, month, await nextCodeNumber(
    connection, `PO-${year}`, 'stock_requests', 'purchase_order_number', `PO-${year}-`
  ));
  const iarNumber = enteredIarNumber || makeReference('IAR', year, month, await nextCodeNumber(
    connection, `IAR-${year}`, 'stock_requests', 'iar_number', `IAR-${year}-`
  ));
  const propertyNumber = documentType === 'PAR'
    ? await generatePropertyNumber(connection, requestDate)
    : null;
  const [result] = await connection.execute(
    `INSERT INTO stock_requests
      (request_code, request_date, office_id, requester_id, recipient_name, recipient_employee_id,
       item_id, quantity, supply_classification, document_type, fund_cluster, specifications,
       estimated_useful_life_years, unit_cost, supplier_name, delivery_receipt_date,
       purchase_order_number, purchase_order_date, iar_number, iar_date, property_number,
       date_acquired, amount, status, remarks)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending', ?)`,
    [
      requestCode, requestDate, office.id, user.id, recipient, employeeId, item.id, quantity, supply,
      documentType, fundCluster, classificationDetails.specifications || null,
      numericValue(classificationDetails.estimatedUsefulLifeYears, 'Useful life', { minimum: 1, allowEmpty: true }),
      numericValue(classificationDetails.unitCost, 'Unit cost', { allowEmpty: true }),
      classificationDetails.supplier || null,
      optionalDate(classificationDetails.deliveryReceiptDate, 'Delivery receipt date'),
      purchaseOrderNumber, optionalDate(classificationDetails.purchaseOrderDate, 'Purchase order date'), iarNumber,
      optionalDate(classificationDetails.iarDate, 'IAR date'), propertyNumber,
      optionalDate(classificationDetails.dateAcquired, 'Acquisition date'),
      numericValue(classificationDetails.amount, 'Amount', { allowEmpty: true }),
      String(record.remarks || '').trim() || null
    ]
  );
  await connection.execute(
    `INSERT INTO request_status_history (request_id, old_status, new_status, changed_by)
     VALUES (?, NULL, 'Pending', ?)`,
    [result.insertId, user.id]
  );
  return requestCode;
}

async function updatePendingRequest(connection, requestCode, record, user) {
  if (user.role !== 'end-user') {
    throw new ApiError(403, 'Only end-users can edit their own pending requests.');
  }
  const [requestRows] = await connection.execute(
    `SELECT id, request_date, office_id, requester_id, status,
            YEAR(created_at) AS allocation_year, QUARTER(created_at) AS allocation_quarter,
            property_number
       FROM stock_requests WHERE request_code = ? FOR UPDATE`,
    [String(requestCode || '')]
  );
  const request = requestRows[0];
  if (!request) throw new ApiError(404, 'The stock request could not be found.');
  const office = await officeByName(connection, user.office);
  if (String(request.requester_id) !== String(user.id)
    || String(request.office_id) !== String(office.id)) {
    throw new ApiError(403, 'You can only edit requests submitted by your account for your office.');
  }
  if (request.status !== 'Pending') {
    throw new ApiError(409, 'Only pending requests can be edited.');
  }

  const item = await getItemByCode(connection, record.itemId, true);
  const quantity = requestedQuantity(record.quantity);
  if (!Number.isSafeInteger(quantity)) {
    throw new ApiError(400, 'Enter a whole-number request quantity.');
  }
  if (quantity > Number(item.quantity_on_hand)) {
    throw new ApiError(409, `Only ${Number(item.quantity_on_hand)} ${item.unit} are currently available.`);
  }
  const supply = normaliseSupplyClassification(record.supplyClassification);
  const documentType = toDocumentType(record.documentType);
  if (!supply || (documentType === 'RIS' && supply !== 'Consumable')
    || (documentType === 'ICS' && supply !== 'Semi-expendable')
    || (documentType === 'PAR' && supply !== 'Fixed Asset')) {
    throw new ApiError(400, 'The supply classification and document type do not match.');
  }
  if (normaliseSupplyClassification(item.supply_classification) !== supply) {
    throw new ApiError(400, 'The selected inventory item does not match the supply classification.');
  }

  const requestDate = dateOnly(request.request_date, 'Request date');
  await enforceOfficeItemQuota(
    connection, office.id, item, quantity,
    Number(request.allocation_year), Number(request.allocation_quarter), request.id
  );

  const details = record.classificationDetails && typeof record.classificationDetails === 'object'
    && !Array.isArray(record.classificationDetails)
    ? record.classificationDetails
    : {};
  const specifications = String(details.specifications || '').trim();
  if (documentType !== 'RIS' && !specifications) {
    throw new ApiError(400, 'Enter the specifications required for this request.');
  }
  const recipient = String(user.name || '').trim();
  const employeeId = String(user.employeeId || '').trim().toUpperCase();
  if (!recipient || recipient.length > 150 || !/^[A-Z0-9-]{3,24}$/.test(employeeId)) {
    throw new ApiError(400, 'Your account must have a valid name and employee ID to edit this request.');
  }
  const supplier = String(details.supplier || '').trim();
  const purchaseOrderNumber = String(details.purchaseOrderNumber || '').trim();
  const iarNumber = String(details.iarNumber || '').trim();
  const propertyNumber = documentType === 'PAR'
    ? String(request.property_number || '').trim() || await generatePropertyNumber(connection, requestDate)
    : '';
  const remarks = String(record.remarks || '').trim();
  if (supplier.length > 150 || purchaseOrderNumber.length > 80 || iarNumber.length > 80
    || propertyNumber.length > 80 || remarks.length > 2000) {
    throw new ApiError(400, 'Request details exceed the allowed length.');
  }

  await connection.execute(
    `UPDATE stock_requests
        SET item_id = ?, quantity = ?, supply_classification = ?, document_type = ?,
            recipient_name = ?, recipient_employee_id = ?, specifications = ?,
            estimated_useful_life_years = ?, unit_cost = ?, supplier_name = ?,
            delivery_receipt_date = ?, purchase_order_number = ?, purchase_order_date = ?,
            iar_number = ?, iar_date = ?,
            property_number = ?, date_acquired = ?, amount = ?, remarks = ?
      WHERE id = ?`,
    [
      item.id, quantity, supply, documentType, recipient, employeeId, specifications || null,
      numericValue(details.estimatedUsefulLifeYears, 'Useful life', { minimum: 1, allowEmpty: true }),
      numericValue(details.unitCost, 'Unit cost', { allowEmpty: true }),
      supplier || null,
      optionalDate(details.deliveryReceiptDate, 'Delivery receipt date'),
      purchaseOrderNumber || null,
      optionalDate(details.purchaseOrderDate, 'Purchase order date'),
      iarNumber || null,
      optionalDate(details.iarDate, 'IAR date'),
      propertyNumber || null,
      optionalDate(details.dateAcquired, 'Acquisition date'),
      numericValue(details.amount, 'Amount', { allowEmpty: true }),
      remarks || null,
      request.id
    ]
  );
  return String(requestCode);
}

async function saveReceipt(connection, record, user) {
  const newItemDetails = record.newItem;
  if (newItemDetails !== undefined
    && (!newItemDetails || typeof newItemDetails !== 'object' || Array.isArray(newItemDetails))) {
    throw new ApiError(400, 'Enter valid details for the new item being received.');
  }
  const itemCode = newItemDetails
    ? await saveItem(connection, {
      ...newItemDetails,
      supplier: record.supplier,
      quantity: 0,
      expiry: null
    }, user)
    : record.itemId;
  const item = await getItemByCode(connection, itemCode, true);
  const quantity = numericValue(record.quantity, 'Receipt quantity', { minimum: Number.MIN_VALUE });
  const supplierId = await supplierIdByName(connection, record.supplier);
  const deliveryReference = String(record.deliveryReference || '').trim();
  if (!deliveryReference || deliveryReference.length > 100) {
    throw new ApiError(400, 'Enter a delivery reference of no more than 100 characters.');
  }
  const receivedDate = dateOnly(record.receivedDate, 'Receipt date');
  const expiryDate = optionalDate(record.expiryDate, 'Expiry date');
  const year = receivedDate.slice(0, 4);
  const receiptCode = makeYearCode('RCV', year, await nextCodeNumber(
    connection, `RCV-${year}`, 'stock_receipts', 'receipt_code', `RCV-${year}-`
  ));
  const [inserted] = await connection.execute(
    `INSERT INTO stock_receipts
      (receipt_code, item_id, supplier_id, quantity, received_date, received_by, delivery_reference,
       batch_number, expiry_date, remarks, attachment_name)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      receiptCode, item.id, supplierId, quantity, receivedDate, user.id,
      deliveryReference, record.batchNumber || null,
      expiryDate, record.remarks || null, record.attachmentName || null
    ]
  );
  const newQuantity = Number(item.quantity_on_hand) + quantity;
  await connection.execute(
    `UPDATE inventory_items
        SET quantity_on_hand = ?,
            initial_quantity = CASE WHEN initial_quantity <= 0 THEN ? ELSE initial_quantity END,
            expiry_date = COALESCE(?, expiry_date)
      WHERE id = ?`,
    [newQuantity, newQuantity, expiryDate, item.id]
  );
  await connection.execute(
    `INSERT INTO stock_movements (item_id, movement_type, quantity_change, quantity_after, receipt_id, performed_by, notes)
     VALUES (?, 'Receipt', ?, ?, ?, ?, ?)`,
    [item.id, quantity, newQuantity, inserted.insertId, user.id, record.remarks || null]
  );
  return receiptCode;
}

async function saveIssuance(connection, record, user) {
  const [requests] = await connection.execute(
    `SELECT r.id, r.request_code, r.item_id, r.quantity, r.status, r.office_id,
            r.recipient_name, r.recipient_employee_id
       FROM stock_requests r WHERE r.request_code = ? FOR UPDATE`,
    [String(record.requestId || '')]
  );
  const request = requests[0];
  if (!request || request.status !== 'Approved') throw new ApiError(409, 'Choose an approved request.');
  const [items] = await connection.execute(
    'SELECT id, item_code, name, unit, quantity_on_hand FROM inventory_items WHERE id = ? AND is_active = 1 FOR UPDATE',
    [request.item_id]
  );
  const item = items[0];
  if (!item) throw new ApiError(404, 'The inventory item could not be found.');
  const quantity = numericValue(record.quantity, 'Issue quantity', { minimum: Number.MIN_VALUE });
  const [issuedRows] = await connection.execute(
    'SELECT COALESCE(SUM(quantity), 0) AS total FROM stock_issuances WHERE request_id = ?',
    [request.id]
  );
  const remaining = Number(request.quantity) - Number(issuedRows[0].total);
  if (quantity > remaining || quantity > Number(item.quantity_on_hand)) {
    throw new ApiError(409, 'The issue quantity exceeds the remaining request or available stock.');
  }

  const issueDate = dateOnly(record.date, 'Issue date');
  const year = issueDate.slice(0, 4);
  const issuanceCode = makeYearCode('ISS', year, await nextCodeNumber(
    connection, `ISS-${year}`, 'stock_issuances', 'issuance_code', `ISS-${year}-`
  ));
  const [inserted] = await connection.execute(
    `INSERT INTO stock_issuances
      (issuance_code, request_id, item_id, quantity, issued_date, office_id,
       recipient_name, recipient_employee_id, handled_by, remarks)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      issuanceCode, request.id, item.id, quantity, issueDate, request.office_id,
      request.recipient_name, request.recipient_employee_id, user.id, record.remarks || null
    ]
  );
  const newQuantity = Number(item.quantity_on_hand) - quantity;
  await connection.execute('UPDATE inventory_items SET quantity_on_hand = ? WHERE id = ?', [newQuantity, item.id]);
  await connection.execute(
    `INSERT INTO stock_movements (item_id, movement_type, quantity_change, quantity_after, issuance_id, performed_by, notes)
     VALUES (?, 'Issuance', ?, ?, ?, ?, ?)`,
    [item.id, -quantity, newQuantity, inserted.insertId, user.id, record.remarks || null]
  );
  if (quantity >= remaining) {
    await connection.execute("UPDATE stock_requests SET status = 'Issued' WHERE id = ?", [request.id]);
    await connection.execute(
      `INSERT INTO request_status_history (request_id, old_status, new_status, changed_by)
       VALUES (?, 'Approved', 'Issued', ?)`,
      [request.id, user.id]
    );
  }
  return issuanceCode;
}

async function updateItem(connection, itemCode, changes, user) {
  const item = await getItemByCode(connection, itemCode, true);
  const name = String(changes.name || '').trim();
  const unit = String(changes.unit || '').trim();
  if (!name || name.length > 200 || !unit || unit.length > 40) {
    throw new ApiError(400, 'Enter a valid item name and unit.');
  }
  const category = await insertCategory(connection, changes.category);
  const supplier = await supplierIdByName(connection, changes.supplier);
  const quantity = numericValue(changes.quantity, 'Quantity');
  const minimum = numericValue(changes.minimum, 'Minimum quantity');
  const supplyClassification = normaliseSupplyClassification(changes.supplyClassification);
  if (!supplyClassification) throw new ApiError(400, 'Choose a valid supply classification.');
  const delta = quantity - Number(item.quantity_on_hand);
  await connection.execute(
    `UPDATE inventory_items SET name = ?, description = ?, category_id = ?, supplier_id = ?,
       supply_classification = ?, unit = ?, quantity_on_hand = ?, minimum_quantity = ?,
       expiry_date = ?, property_number = ?, specifications = ?, estimated_useful_life_years = ?,
       unit_cost = ?, date_acquired = ? WHERE id = ?`,
    [
      name, String(changes.description || '').trim() || null,
      category?.id || null, supplier, supplyClassification, String(changes.unit || '').trim(),
      quantity, minimum, optionalDate(changes.expiry, 'Expiry date'), changes.propertyNumber || null,
      changes.specifications || null,
      numericValue(changes.estimatedUsefulLifeYears, 'Useful life', { minimum: 1, allowEmpty: true }),
      numericValue(changes.unitCost, 'Unit cost', { allowEmpty: true }),
      optionalDate(changes.dateAcquired, 'Acquisition date'), item.id
    ]
  );
  if (delta !== 0) {
    await connection.execute(
      `INSERT INTO stock_movements (item_id, movement_type, quantity_change, quantity_after, performed_by, notes)
       VALUES (?, 'Adjustment', ?, ?, ?, ?)`,
      [item.id, delta, quantity, user.id, 'Inventory quantity adjusted during item edit']
    );
  }
}

async function updateSupplier(connection, supplierCode, changes) {
  const name = String(changes.name || '').trim();
  const category = String(changes.category || '').trim();
  const contact = String(changes.contact || '').trim();
  const address = String(changes.address || '').trim();
  const { phone, email } = validateSupplierContactDetails(changes.phone, changes.email);
  const logoData = validateSupplierLogo(changes.logoData);
  if (!name || name.length > 150 || category.length > 150
    || !contact || contact.length > 150 || !address) {
    throw new ApiError(400, 'Enter a supplier name, contact person, and address within the allowed lengths.');
  }
  const [result] = await connection.execute(
    `UPDATE suppliers SET name = ?, category = ?, contact_person = ?, phone = ?, email = ?, address = ?, logo_data = ?
      WHERE supplier_code = ? AND is_active = 1`,
    [
      name, category || null, contact, phone, email, address, logoData, supplierCode
    ]
  );
  if (!result.affectedRows) throw new ApiError(404, 'The supplier could not be found.');
}

async function setRequestStatus(connection, requestId, status, note, user) {
  if (user.role !== 'admin') throw new ApiError(403, 'Only administrators can review stock requests.');
  if (!['Approved', 'Rejected'].includes(status)) throw new ApiError(400, 'Choose a valid request status.');
  const reviewNote = String(note || '').trim();
  if (reviewNote.length > 2000) throw new ApiError(400, 'Review notes must be 2000 characters or fewer.');
  const [requests] = await connection.execute(
    'SELECT id, status, item_id, quantity FROM stock_requests WHERE request_code = ? FOR UPDATE',
    [requestId]
  );
  const request = requests[0];
  if (!request || request.status !== 'Pending') throw new ApiError(409, 'This request is no longer awaiting review.');
  if (status === 'Approved') {
    const [items] = await connection.execute(
      'SELECT quantity_on_hand FROM inventory_items WHERE id = ? FOR UPDATE',
      [request.item_id]
    );
    const [reservedRows] = await connection.execute(
      `SELECT COALESCE(SUM(r.quantity - COALESCE(i.issued, 0)), 0) AS reserved
         FROM stock_requests r
         LEFT JOIN (SELECT request_id, SUM(quantity) AS issued FROM stock_issuances GROUP BY request_id) i
           ON i.request_id = r.id
        WHERE r.item_id = ? AND r.status = 'Approved'`,
      [request.item_id]
    );
    const available = Number(items[0]?.quantity_on_hand || 0) - Number(reservedRows[0].reserved || 0);
    if (Number(request.quantity) > available) {
      throw new ApiError(409, 'There is not enough unreserved stock to approve this request.');
    }
  }
  await connection.execute(
    'UPDATE stock_requests SET status = ?, reviewed_by = ?, reviewed_at = NOW() WHERE id = ?',
    [status, user.id, request.id]
  );
  await connection.execute(
    'INSERT INTO request_status_history (request_id, old_status, new_status, changed_by, remarks) VALUES (?, ?, ?, ?, ?)',
    [request.id, request.status, status, user.id, reviewNote || null]
  );
}

async function cancelRequest(connection, requestId, user) {
  if (user.role !== 'end-user') throw new ApiError(403, 'Only the requesting office can cancel this request.');
  const [rows] = await connection.execute(
    `SELECT r.id, r.status, r.requester_id, r.office_id
       FROM stock_requests r WHERE r.request_code = ? FOR UPDATE`,
    [requestId]
  );
  const request = rows[0];
  if (!request) throw new ApiError(404, 'The stock request could not be found.');
  if (String(request.requester_id) !== String(user.id)) {
    throw new ApiError(403, 'You can only cancel requests submitted by your account.');
  }
  if (request.status !== 'Pending') throw new ApiError(409, 'Only pending requests can be cancelled.');
  await connection.execute(
    "UPDATE stock_requests SET status = 'Cancelled', cancelled_by = ?, cancelled_at = NOW() WHERE id = ?",
    [user.id, request.id]
  );
  await connection.execute(
    `INSERT INTO request_status_history (request_id, old_status, new_status, changed_by)
     VALUES (?, 'Pending', 'Cancelled', ?)`,
    [request.id, user.id]
  );
}

function inventoryStatus(item) {
  const quantity = Number(item.quantity_on_hand);
  const initialQuantity = Number(item.initial_quantity);
  const expiry = item.expiry_date ? new Date(`${item.expiry_date}T00:00:00`) : null;
  const daysUntilExpiry = expiry
    ? Math.ceil((expiry.getTime() - Date.now()) / 86400000)
    : Infinity;
  if (quantity <= 0) return 'Out of stock';
  const lowStock = initialQuantity > 0 && quantity <= initialQuantity * 0.25;
  if (daysUntilExpiry <= 45) return lowStock ? 'Low expiring' : 'Expiring soon';
  return lowStock ? 'Low stock' : 'In stock';
}

async function readRecords(pool, user, includeSupplierLogos = false) {
  const supplierLogoColumn = includeSupplierLogos ? 's.logo_data' : "''";
  const [items, requests, suppliers, receipts, issuances, categories, quotas, annualBudgets] = await Promise.all([
    pool.execute(
      `SELECT i.*, c.name AS category, s.name AS supplier
         FROM inventory_items i
         LEFT JOIN item_categories c ON c.id = i.category_id
         LEFT JOIN suppliers s ON s.id = i.supplier_id
        WHERE i.is_active = 1 ORDER BY i.id`
    ),
    pool.execute(
      `SELECT r.request_code, r.request_date, r.office_id, r.requester_id, r.recipient_name,
              r.recipient_employee_id, r.quantity, r.supply_classification, r.document_type,
              r.fund_cluster, r.specifications, r.estimated_useful_life_years, r.unit_cost,
              r.supplier_name, r.delivery_receipt_date, r.purchase_order_number, r.purchase_order_date,
              r.iar_number, r.iar_date, r.property_number, r.date_acquired, r.amount, r.status,
              r.reviewed_at, r.cancelled_at, r.remarks, r.created_at, o.name AS office,
              i.item_code, i.name AS item_name, i.unit, reviewer.first_name AS reviewer_first,
              reviewer.middle_name AS reviewer_middle, reviewer.surname AS reviewer_surname
         FROM stock_requests r
         LEFT JOIN offices o ON o.id = r.office_id
         JOIN inventory_items i ON i.id = r.item_id
         LEFT JOIN users reviewer ON reviewer.id = r.reviewed_by
        WHERE (? <> 'end-user' OR r.requester_id = ?)
        ORDER BY r.created_at DESC`,
      [user.role, user.id]
    ),
    pool.execute(
      `SELECT s.supplier_code, s.name, s.category, s.contact_person, s.phone, s.email, s.address,
              ${supplierLogoColumn} AS logo_data,
              (SELECT COUNT(*) FROM inventory_items i WHERE i.supplier_id = s.id AND i.is_active = 1) AS item_count,
              (SELECT COUNT(*) FROM stock_receipts r WHERE r.supplier_id = s.id) AS delivery_count
         FROM suppliers s WHERE s.is_active = 1 ORDER BY s.id`
    ),
    pool.execute(
      `SELECT r.receipt_code, r.quantity, r.received_date, r.delivery_reference, r.batch_number,
              r.expiry_date, r.remarks, r.attachment_name, r.created_at, i.item_code, i.name AS item_name,
              i.unit, s.name AS supplier, receiver.first_name, receiver.middle_name, receiver.surname
         FROM stock_receipts r JOIN inventory_items i ON i.id = r.item_id
         LEFT JOIN suppliers s ON s.id = r.supplier_id
         LEFT JOIN users receiver ON receiver.id = r.received_by
        ORDER BY r.created_at DESC`
    ),
    pool.execute(
      `SELECT x.issuance_code, x.request_id, x.quantity, x.issued_date, x.recipient_name,
              x.recipient_employee_id, x.remarks, x.created_at, r.request_code,
              i.item_code, i.name AS item_name, i.unit, o.name AS office,
              handler.first_name, handler.middle_name, handler.surname, handler.position
         FROM stock_issuances x JOIN stock_requests r ON r.id = x.request_id
         JOIN inventory_items i ON i.id = x.item_id
         LEFT JOIN offices o ON o.id = x.office_id
         LEFT JOIN users handler ON handler.id = x.handled_by
        ORDER BY x.created_at DESC`
    ),
    pool.execute(
      'SELECT category_code, name FROM item_categories WHERE is_active = 1 ORDER BY id'
    ),
    pool.execute(
      `SELECT q.office_id, q.item_id, q.allocation_year, q.annual_limit,
              q.q1_limit, q.q2_limit, q.q3_limit, q.q4_limit,
              o.office_code, o.name AS office, i.item_code, i.name AS item_name, i.unit,
              b.annual_limit AS campus_annual_budget,
              COALESCE(SUM(r.quantity), 0) AS annual_used,
              COALESCE(SUM(CASE WHEN QUARTER(r.created_at) = 1 THEN r.quantity ELSE 0 END), 0) AS q1_used,
              COALESCE(SUM(CASE WHEN QUARTER(r.created_at) = 2 THEN r.quantity ELSE 0 END), 0) AS q2_used,
              COALESCE(SUM(CASE WHEN QUARTER(r.created_at) = 3 THEN r.quantity ELSE 0 END), 0) AS q3_used,
              COALESCE(SUM(CASE WHEN QUARTER(r.created_at) = 4 THEN r.quantity ELSE 0 END), 0) AS q4_used,
              QUARTER(CURRENT_DATE()) AS current_quarter
         FROM office_item_request_quotas q
         JOIN offices o ON o.id = q.office_id
         JOIN inventory_items i ON i.id = q.item_id
         JOIN item_annual_request_budgets b
           ON b.item_id = q.item_id AND b.allocation_year = q.allocation_year
         LEFT JOIN stock_requests r
           ON r.office_id = q.office_id AND r.item_id = q.item_id
          AND YEAR(r.created_at) = q.allocation_year
          AND r.status NOT IN ('Rejected', 'Cancelled')
        WHERE ((? <> 'end-user' AND q.allocation_year = YEAR(CURRENT_DATE()))
          OR (? = 'end-user' AND o.name = ?))
        GROUP BY q.office_id, q.item_id, q.allocation_year, q.annual_limit,
                 q.q1_limit, q.q2_limit, q.q3_limit, q.q4_limit,
                 o.office_code, o.name, i.item_code, i.name, i.unit, b.annual_limit
        ORDER BY o.name, i.name`,
      [user.role, user.role, user.office || '']
    ),
    pool.execute(
      `SELECT b.item_id, b.allocation_year, b.annual_limit,
              i.item_code, i.name AS item_name, i.unit,
              COALESCE(SUM(q.annual_limit), 0) AS allocated
         FROM item_annual_request_budgets b
         JOIN inventory_items i ON i.id = b.item_id
         LEFT JOIN office_item_request_quotas q
           ON q.item_id = b.item_id AND q.allocation_year = b.allocation_year
        WHERE b.allocation_year = YEAR(CURRENT_DATE())
        GROUP BY b.item_id, b.allocation_year, b.annual_limit, i.item_code, i.name, i.unit
        ORDER BY i.name`
    )
  ]);
  const mappedItems = items[0].map(item => ({
    id: item.item_code,
    name: item.name,
    description: item.description || '',
    category: item.category || '',
    quantity: Number(item.quantity_on_hand),
    unit: item.unit,
    supplier: item.supplier || '',
    minimum: Number(item.minimum_quantity),
    initialQuantity: Number(item.initial_quantity),
    expiry: item.expiry_date || null,
    status: inventoryStatus(item),
    supplyClassification: item.supply_classification || '',
    propertyNumber: item.property_number || '',
    specifications: item.specifications || '',
    estimatedUsefulLifeYears: item.estimated_useful_life_years === null ? null : Number(item.estimated_useful_life_years),
    unitCost: item.unit_cost === null ? null : Number(item.unit_cost),
    dateAcquired: item.date_acquired || ''
  }));
  const mappedRequests = requests[0].map(request => {
    const classificationDetails = {};
    for (const [field, value] of Object.entries({
      fundCluster: request.fund_cluster,
      purchaseOrderNumber: request.purchase_order_number,
      iarNumber: request.iar_number,
      specifications: request.specifications,
      estimatedUsefulLifeYears: request.estimated_useful_life_years,
      unitCost: request.unit_cost,
      supplier: request.supplier_name,
      deliveryReceiptDate: request.delivery_receipt_date,
      purchaseOrderDate: request.purchase_order_date,
      iarDate: request.iar_date,
      propertyNumber: request.property_number,
      dateAcquired: request.date_acquired,
      amount: request.amount
    })) {
      if (value !== null && value !== undefined && value !== '') {
        classificationDetails[field] = typeof value === 'number' ? value : value;
      }
    }
    return {
      id: request.request_code,
      date: request.request_date,
      createdAt: request.created_at,
      office: request.office || '',
      recipient: request.recipient_name,
      employeeId: request.recipient_employee_id || '',
      requesterId: request.requester_id,
      item: `${request.item_name} (${request.item_code})`,
      itemId: request.item_code,
      quantity: `${Number(request.quantity)} ${request.unit}`,
      supplyClassification: request.supply_classification,
      documentType: request.document_type,
      classificationDetails,
      status: request.status,
      reviewedBy: [request.reviewer_first, request.reviewer_middle, request.reviewer_surname].filter(Boolean).join(' '),
      reviewedAt: request.reviewed_at,
      cancelledAt: request.cancelled_at,
      remarks: request.remarks || ''
    };
  });
  const mappedSuppliers = suppliers[0].map(supplier => ({
    id: supplier.supplier_code,
    name: supplier.name,
    category: supplier.category || '',
    contact: supplier.contact_person || '',
    phone: supplier.phone || '',
    email: supplier.email || '',
    address: supplier.address || '',
    logoData: supplier.logo_data || '',
    items: Number(supplier.item_count),
    deliveries: Number(supplier.delivery_count)
  }));
  const mappedReceipts = receipts[0].map(receipt => ({
    id: receipt.receipt_code,
    itemId: receipt.item_code,
    itemName: receipt.item_name,
    quantity: Number(receipt.quantity),
    unit: receipt.unit,
    supplier: receipt.supplier || '',
    receivedBy: [receipt.first_name, receipt.middle_name, receipt.surname].filter(Boolean).join(' '),
    receivedDate: receipt.received_date,
    deliveryReference: receipt.delivery_reference,
    batchNumber: receipt.batch_number || '',
    expiryDate: receipt.expiry_date || null,
    remarks: receipt.remarks || '',
    attachmentName: receipt.attachment_name || '',
    createdAt: receipt.created_at
  }));
  const mappedIssuances = issuances[0].map(issuance => ({
    id: issuance.issuance_code,
    requestId: issuance.request_code,
    itemId: issuance.item_code,
    itemName: issuance.item_name,
    quantity: Number(issuance.quantity),
    unit: issuance.unit,
    office: issuance.office || '',
    recipient: issuance.recipient_name,
    recipientEmployeeId: issuance.recipient_employee_id || '',
    handledBy: [issuance.first_name, issuance.middle_name, issuance.surname, issuance.position]
      .filter(Boolean).join(' — '),
    date: issuance.issued_date,
    remarks: issuance.remarks || '',
    createdAt: issuance.created_at
  }));
  const mappedQuotas = quotas[0].map(quota => {
    const annualLimit = Number(quota.annual_limit);
    const quarterUsage = [quota.q1_used, quota.q2_used, quota.q3_used, quota.q4_used]
      .map(value => Number(value));
    const currentQuarter = Number(quota.current_quarter);
    return {
      id: `${quota.office_code}:${quota.item_code}:${quota.allocation_year}`,
      officeId: quota.office_code,
      office: quota.office,
      itemId: quota.item_code,
      itemName: quota.item_name,
      unit: quota.unit,
      year: Number(quota.allocation_year),
      annualLimit,
      annualUsed: Number(quota.annual_used),
      quarterLimits: [quota.q1_limit, quota.q2_limit, quota.q3_limit, quota.q4_limit]
        .map(value => Number(value)),
      quarterUsage,
      currentQuarter,
      currentQuarterLimit: Number(quota[`q${currentQuarter}_limit`]),
      currentQuarterUsed: quarterUsage[currentQuarter - 1],
      campusAnnualBudget: Number(quota.campus_annual_budget)
    };
  });
  const mappedAnnualBudgets = annualBudgets[0].map(budget => ({
    id: `${budget.item_code}:${budget.allocation_year}`,
    itemId: budget.item_code,
    itemName: budget.item_name,
    unit: budget.unit,
    year: Number(budget.allocation_year),
    annualBudget: Number(budget.annual_limit),
    allocated: Number(budget.allocated)
  }));
  return {
    items: mappedItems,
    requests: mappedRequests,
    suppliers: user.role === 'end-user'
      ? mappedSuppliers.map(({ id, name }) => ({ id, name }))
      : mappedSuppliers,
    receipts: user.role === 'end-user' ? [] : mappedReceipts,
    issuances: user.role === 'end-user' ? [] : mappedIssuances,
    categories: user.role === 'end-user'
      ? []
      : categories[0].map(category => ({ id: category.category_code, name: category.name })),
    officeQuotas: mappedQuotas,
    itemAnnualBudgets: user.role === 'end-user' ? [] : mappedAnnualBudgets
  };
}

async function updateProfileEmployeeId(pool, user, employeeId) {
  if (user.role !== 'end-user') throw new ApiError(403, 'Only end-user accounts can update their employee ID here.');
  const normalized = String(employeeId || '').trim().toUpperCase();
  if (!/^[A-Z0-9-]{3,24}$/.test(normalized)) {
    throw new ApiError(400, 'Enter an employee ID using 3-24 letters, numbers, or hyphens.');
  }
  try {
    await pool.execute('UPDATE users SET employee_id = ? WHERE id = ?', [normalized, user.id]);
  } catch (error) {
    if (getErrorCode(error) === 'ER_DUP_ENTRY') {
      throw new ApiError(409, 'That employee ID is already used by another account.');
    }
    throw error;
  }
  return normalized;
}

async function updateOwnAccountProfile(pool, user, changes) {
  const firstName = String(changes.firstName || '').trim();
  const middleName = String(changes.middleName || '').trim();
  const surname = String(changes.surname || '').trim();
  const username = String(changes.username || '').trim().toLowerCase();
  const canEditStaffDetails = ['admin', 'staff'].includes(user.role);
  const employeeId = String(changes.employeeId || '').trim().toUpperCase();
  const position = canEditStaffDetails ? String(changes.position || '').trim() : '';
  if (!firstName || !surname || !username
    || !/^[A-Za-z0-9._-]{4,30}$/.test(username)
    || !/^[A-Za-zÑñ .'-]{2,40}$/.test(firstName)
    || !/^[A-Za-zÑñ .'-]{2,40}$/.test(surname)
    || (middleName && !/^[A-Za-zÑñ .'-]{1,40}$/.test(middleName))) {
    throw new ApiError(400, 'Enter a valid first name, middle name, surname, and username.');
  }
  if (user.role === 'end-user' && !employeeId) {
    throw new ApiError(400, 'Employee ID is required for end-user accounts.');
  }
  if (employeeId && !/^[A-Z0-9-]{3,24}$/.test(employeeId)) {
    throw new ApiError(400, 'Employee ID must be 3-24 characters using letters, numbers, or hyphens.');
  }
  if (canEditStaffDetails && (position.length < 2 || position.length > 100)) {
    throw new ApiError(400, 'Position must be 2-100 characters.');
  }
  await withTransaction(pool, async connection => {
    const [rows] = await connection.execute(
      'SELECT id FROM users WHERE id = ? AND is_active = 1 FOR UPDATE',
      [user.id]
    );
    if (!rows[0]) throw new ApiError(401, 'Your session is no longer active. Sign in again.');
    try {
      if (canEditStaffDetails) {
        await connection.execute(
          `UPDATE users
              SET first_name = ?, middle_name = ?, surname = ?, username = ?, employee_id = ?, position = ?
            WHERE id = ?`,
          [firstName, middleName || null, surname, username, employeeId || null, position, user.id]
        );
      } else {
        await connection.execute(
          `UPDATE users
              SET first_name = ?, middle_name = ?, surname = ?, username = ?, employee_id = ?
            WHERE id = ?`,
          [firstName, middleName || null, surname, username, employeeId || null, user.id]
        );
      }
    } catch (error) {
      if (getErrorCode(error) === 'ER_DUP_ENTRY') {
        throw new ApiError(409, 'That username or employee ID is already in use.');
      }
      throw error;
    }
  });

  const [rows] = await pool.execute(
    `SELECT u.id, u.username, u.role, u.first_name, u.middle_name, u.surname, u.employee_id,
            u.position, u.email, u.avatar_data IS NOT NULL AS has_avatar,
            o.name AS office, o.office_code
       FROM users u LEFT JOIN offices o ON o.id = u.office_id
      WHERE u.id = ? AND u.is_active = 1 LIMIT 1`,
    [user.id]
  );
  return profileFromRow(rows[0]);
}

function validateAvatarData(value) {
  if (value === null || value === '') return null;
  if (typeof value !== 'string') {
    throw new ApiError(400, 'Choose a PNG, JPEG, or WebP image to upload.');
  }
  const match = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match) throw new ApiError(400, 'Choose a PNG, JPEG, or WebP image to upload.');
  const base64 = match[2];
  const byteLength = Math.floor(base64.length * 3 / 4) - (base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0);
  if (byteLength > 2 * 1024 * 1024) {
    throw new ApiError(413, 'Profile images must be 2 MB or smaller.');
  }
  const image = Buffer.from(base64, 'base64');
  if (image.toString('base64') !== base64) {
    throw new ApiError(400, 'The selected image is invalid.');
  }
  const isPng = match[1] === 'png'
    && image.length >= 8
    && image.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  const isJpeg = match[1] === 'jpeg'
    && image.length >= 3
    && image[0] === 0xff && image[1] === 0xd8 && image[2] === 0xff;
  const isWebp = match[1] === 'webp'
    && image.length >= 12
    && image.toString('ascii', 0, 4) === 'RIFF'
    && image.toString('ascii', 8, 12) === 'WEBP';
  if (!isPng && !isJpeg && !isWebp) {
    throw new ApiError(400, 'The selected file is not a valid PNG, JPEG, or WebP image.');
  }
  return value;
}

async function updateOwnProfileAvatar(pool, user, avatarData) {
  const validatedAvatar = validateAvatarData(avatarData);
  const [result] = await pool.execute(
    'UPDATE users SET avatar_data = ? WHERE id = ? AND is_active = 1',
    [validatedAvatar, user.id]
  );
  if (!result.affectedRows) {
    const [rows] = await pool.execute(
      'SELECT id FROM users WHERE id = ? AND is_active = 1 LIMIT 1',
      [user.id]
    );
    if (!rows[0]) throw new ApiError(401, 'Your session is no longer active. Sign in again.');
  }
  return validatedAvatar;
}

async function getOwnProfileAvatar(pool, user) {
  const [rows] = await pool.execute(
    'SELECT avatar_data FROM users WHERE id = ? AND is_active = 1 LIMIT 1',
    [user.id]
  );
  if (!rows[0]) throw new ApiError(401, 'Your session is no longer active. Sign in again.');
  return rows[0].avatar_data || '';
}

function validateRegistration(registration) {
  const firstName = String(registration.firstName || '').trim();
  const middleName = String(registration.middleName || '').trim();
  const surname = String(registration.surname || '').trim();
  const employeeId = String(registration.employeeId || '').trim().toUpperCase();
  const username = String(registration.username || '').trim().toLowerCase();
  const position = String(registration.position || '').trim();
  const office = String(registration.office || '').trim();
  const email = String(registration.email || '').trim().toLowerCase();
  const password = registration.password;
  if (!firstName || !surname || !employeeId || !position || !office || !email || !username) {
    throw new ApiError(400, 'Complete all required account details.');
  }
  if (!/^[A-Za-z0-9._-]{4,30}$/.test(username)) throw new ApiError(400, 'Username must be 4-30 valid characters.');
  if (!/^[A-Z0-9-]{2,24}$/.test(employeeId)) throw new ApiError(400, 'Enter a valid employee ID.');
  if (!/^[A-Za-zÑñ .'-]{2,40}$/.test(firstName) || !/^[A-Za-zÑñ .'-]{2,40}$/.test(surname)
    || (middleName && !/^[A-Za-zÑñ .'-]{1,40}$/.test(middleName))) {
    throw new ApiError(400, 'Enter valid names using letters, spaces, apostrophes, periods, or hyphens.');
  }
  if (position.length < 2 || position.length > 100) throw new ApiError(400, 'Employee position must be 2-100 characters.');
  const academicOffices = new Set([
    'college of education',
    'college of engineering',
    'college of information technology',
    'college of industrial technology',
    'college of criminology',
    'environmental science and agroforestry program'
  ]);
  const allowedPositions = academicOffices.has(office.toLowerCase())
    ? ['Dean', 'Program Chairperson', 'Administrative Aide']
    : ['Administrative Officer', 'Administrative Aide', 'Coordinator'];
  if (!allowedPositions.includes(position)) {
    throw new ApiError(400, 'Select a position allowed for the selected office.');
  }
  if (!/^[^\s@]+@cbsua\.edu\.ph$/.test(email) || email.length > 254) {
    throw new ApiError(400, 'Use an email address ending in @cbsua.edu.ph.');
  }
  validatePassword(password);
  if (registration.acceptedTerms !== true) throw new ApiError(400, 'You must accept the Terms and Conditions to create an account.');
  return { firstName, middleName, surname, employeeId, username, position, office, email, password };
}

function validatePassword(password) {
  if (typeof password !== 'string' || password.length < 8 || password.length > 64
    || Buffer.byteLength(password, 'utf8') > 72
    || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    throw new ApiError(400, 'Password must be 8-64 characters and contain at least one letter and one number.');
  }
  return password;
}

function validateInstitutionalEmail(value) {
  const email = String(value || '').trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@cbsua\.edu\.ph$/.test(email)) {
    throw new ApiError(400, 'Use an email address ending in @cbsua.edu.ph.');
  }
  return email;
}

function getEmailOtpSecret() {
  const secret = process.env.EMAIL_OTP_SECRET || '';
  if (Buffer.byteLength(secret, 'utf8') < 32) {
    throw new ApiError(503, 'Email verification is not configured. Set EMAIL_OTP_SECRET to a random secret of at least 32 characters.');
  }
  return secret;
}

function hashEmailVerificationCode(secret, salt, code) {
  return crypto.createHmac('sha256', secret).update(`${salt}:${code}`).digest('hex');
}

function createVerificationTransporter() {
  const host = String(process.env.SMTP_HOST || '').trim();
  const user = String(process.env.SMTP_USER || '').trim();
  const password = process.env.SMTP_PASSWORD || '';
  const from = String(process.env.SMTP_FROM || user).trim();
  const portValue = String(process.env.SMTP_PORT || '').trim();
  const port = portValue ? Number(portValue) : 587;
  const secureValue = String(process.env.SMTP_SECURE || '').trim().toLowerCase();
  const secure = secureValue ? secureValue === 'true' : port === 465;
  if (!host || !from || !Number.isInteger(port) || port < 1 || port > 65535
    || !['', 'true', 'false'].includes(secureValue)
    || Boolean(user) !== Boolean(password)) {
    throw new ApiError(503, 'Email verification is not configured. Set valid SMTP settings in the server environment.');
  }
  return {
    transporter: nodemailer.createTransport({
      host,
      port,
      secure,
      ...(user ? { auth: { user, pass: password } } : {})
    }),
    from
  };
}

async function sendEmailVerification(
  pool,
  email,
  options: {
    allowedExistingUserId?: number | string;
    forceSend?: boolean;
    purpose?: string;
    subject?: string;
  } = {}
): Promise<{ verified: boolean; alreadyInUse?: boolean }> {
  const otpSecret = getEmailOtpSecret();
  const allowedExistingUserId = options.allowedExistingUserId;
  const forceSend = options.forceSend === true;
  const purpose = options.purpose || 'account';
  const ticket = await withTransaction(pool, async connection => {
    const [existingUsers] = await connection.execute(
      'SELECT id FROM users WHERE LOWER(email) = ? LIMIT 1',
      [email]
    );
    if (existingUsers[0]
      && String(existingUsers[0].id) !== String(allowedExistingUserId ?? '')) {
      return { alreadyInUse: true };
    }

    const [rows] = await connection.execute(
      `SELECT verified_at > DATE_SUB(NOW(), INTERVAL 15 MINUTE) AS already_verified,
              last_sent_at > DATE_SUB(NOW(), INTERVAL 60 SECOND) AS rate_limited
         FROM email_verifications WHERE email = ? FOR UPDATE`,
      [email]
    );
    if (rows[0]?.already_verified && !forceSend) return { alreadyVerified: true };
    if (rows[0]?.rate_limited) {
      throw new ApiError(429, 'Wait one minute before requesting another verification code.');
    }

    const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
    const salt = crypto.randomBytes(16).toString('hex');
    const codeHash = hashEmailVerificationCode(otpSecret, salt, code);
    await connection.execute(
      `INSERT INTO email_verifications
        (email, code_hash, code_salt, expires_at, last_sent_at, attempts, verified_at)
       VALUES (?, ?, ?, DATE_ADD(NOW(), INTERVAL 10 MINUTE), NOW(), 0, NULL)
       ON DUPLICATE KEY UPDATE code_hash = VALUES(code_hash), code_salt = VALUES(code_salt),
         expires_at = VALUES(expires_at), last_sent_at = NOW(), attempts = 0, verified_at = NULL`,
      [email, codeHash, salt]
    );
    return { code, codeHash };
  });

  if (ticket.alreadyInUse) return { verified: false, alreadyInUse: true };
  if (ticket.alreadyVerified) return { verified: true };

  try {
    const { transporter, from } = createVerificationTransporter();
    await transporter.sendMail({
      from,
      to: email,
      subject: options.subject || 'CBSUA Supply Office account verification',
      text: `Your CBSUA Supply Office ${purpose} verification code is ${ticket.code}. It expires in 10 minutes. If you did not request this code, you can ignore this message.`,
      html: `<p>Your CBSUA Supply Office ${purpose} verification code is:</p><p style="font-size:28px;font-weight:bold;letter-spacing:6px">${ticket.code}</p><p>It expires in 10 minutes. If you did not request this code, you can ignore this message.</p>`
    });
  } catch (error) {
    await pool.execute(
      'DELETE FROM email_verifications WHERE email = ? AND code_hash = ?',
      [email, ticket.codeHash]
    );
    if (error instanceof ApiError) throw error;
    console.error('The institutional email verification message could not be sent.', error);
    throw new ApiError(502, 'The verification email could not be sent. Check the SMTP settings and try again.');
  }

  return { verified: false };
}

async function verifyEmailCode(pool, email, code, options: { requireCode?: boolean } = {}) {
  if (!/^\d{6}$/.test(code)) throw new ApiError(400, 'Enter the six-digit verification code.');
  const requireCode = options.requireCode === true;
  const otpSecret = getEmailOtpSecret();
  const result = await withTransaction(pool, async connection => {
    const [rows] = await connection.execute(
      `SELECT code_hash, code_salt, attempts, expires_at <= NOW() AS expired,
              verified_at > DATE_SUB(NOW(), INTERVAL 15 MINUTE) AS already_verified
         FROM email_verifications WHERE email = ? FOR UPDATE`,
      [email]
    );
    const verification = rows[0];
    if (verification?.already_verified && !requireCode) return { verified: true };
    if (!verification || verification.expired || !verification.code_hash) {
      return { verified: false, error: 'Request a new verification code and try again.' };
    }
    if (Number(verification.attempts) >= 5) {
      return { verified: false, error: 'Too many incorrect codes. Request a new verification code.' };
    }

    const suppliedHash = Buffer.from(
      hashEmailVerificationCode(otpSecret, verification.code_salt, code),
      'hex'
    );
    const expectedHash = Buffer.from(verification.code_hash, 'hex');
    if (expectedHash.length !== suppliedHash.length
      || !crypto.timingSafeEqual(expectedHash, suppliedHash)) {
      const attempts = Number(verification.attempts) + 1;
      await connection.execute(
        `UPDATE email_verifications
            SET attempts = ?, code_hash = IF(? >= 5, NULL, code_hash),
                expires_at = IF(? >= 5, NOW(), expires_at)
          WHERE email = ?`,
        [attempts, attempts, attempts, email]
      );
      return {
        verified: false,
        error: attempts >= 5
          ? 'Too many incorrect codes. Request a new verification code.'
          : 'That verification code is incorrect.'
      };
    }

    await connection.execute(
      `UPDATE email_verifications
          SET code_hash = NULL, code_salt = NULL, verified_at = NOW()
        WHERE email = ?`,
      [email]
    );
    return { verified: true };
  });
  if (!result.verified) throw new ApiError(400, result.error);
  return { verified: true };
}

function registeredInstitutionalEmail(value) {
  const email = String(value || '').trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@cbsua\.edu\.ph$/.test(email)) {
    throw new ApiError(409, 'A valid institutional email is not registered for this account. Contact an administrator.');
  }
  return email;
}

function maskInstitutionalEmail(email) {
  const [localPart, domain] = email.split('@');
  return `${localPart.slice(0, 1)}***@${domain}`;
}

async function findPasswordChangeAccount(pool, usernameValue, currentPassword) {
  const username = String(usernameValue || '').trim().toLowerCase();
  if (!username || typeof currentPassword !== 'string' || !currentPassword) {
    throw new ApiError(400, 'Enter your username and current password.');
  }
  const [accounts] = await pool.execute(
    'SELECT id, email, password_hash, is_active FROM users WHERE LOWER(username) = ? LIMIT 1',
    [username]
  );
  const account = accounts[0];
  if (!account || !account.is_active || !account.password_hash
    || !(await bcrypt.compare(currentPassword, account.password_hash))) {
    throw new ApiError(401, 'Username or current password is incorrect.');
  }
  return { ...account, email: registeredInstitutionalEmail(account.email) };
}

async function findApprovedPasswordResetAccount(pool, usernameValue) {
  const username = String(usernameValue || '').trim().toLowerCase();
  if (!username) throw new ApiError(400, 'Enter the username for the account.');
  const [accounts] = await pool.execute(
    'SELECT id, email, role FROM users WHERE LOWER(username) = ? AND is_active = 1 LIMIT 1',
    [username]
  );
  const account = accounts[0];
  if (!account || !['staff', 'end-user'].includes(account.role)) {
    throw new ApiError(404, 'No eligible account was found for this reset request.');
  }
  const [requests] = await pool.execute(
    `SELECT id FROM password_reset_requests
      WHERE user_id = ? AND status = 'Approved'
      ORDER BY requested_at DESC LIMIT 1`,
    [account.id]
  );
  if (!requests[0]) throw new ApiError(409, 'This password reset request has not been approved.');
  return { ...account, email: registeredInstitutionalEmail(account.email) };
}

async function fetchAccountById(pool, id) {
  const [rows] = await pool.execute(
    `SELECT u.id, u.username, u.role, u.first_name, u.middle_name, u.surname, u.employee_id,
            u.position, u.email, o.name AS office, o.office_code
       FROM users u LEFT JOIN offices o ON o.id = u.office_id
      WHERE u.id = ? LIMIT 1`,
    [id]
  );
  return profileFromRow(rows[0]);
}

function accountIsSupplyOfficeHead(account) {
  return account?.role === 'admin'
    && /\bhead\b/i.test(account.title || '')
    && /supply office/i.test(`${account.title || ''} ${account.office || ''}`);
}

function registerDatabaseApi(app, pool) {
  const authenticated = requireAuth(pool);

  app.get('/api/health', route(async (request, response) => {
    await pool.query('SELECT 1');
    response.json({ status: 'ok', database: 'connected' });
  }));

  app.get('/api/auth/session', route(async (request, response) => {
    response.json({ user: await findSession(pool, request) });
  }));

  app.post('/api/auth/login', route(async (request, response) => {
    const username = String(request.body?.username || '').trim().toLowerCase();
    const password = request.body?.password;
    if (!username || typeof password !== 'string') throw new ApiError(400, 'Enter your username and password.');
    const [rows] = await pool.execute(
      `SELECT u.id, u.username, u.password_hash, u.role, u.first_name, u.middle_name, u.surname,
              u.employee_id, u.position, u.email, u.avatar_data IS NOT NULL AS has_avatar,
              o.name AS office, o.office_code, u.is_active
         FROM users u LEFT JOIN offices o ON o.id = u.office_id
        WHERE LOWER(u.username) = LOWER(?) LIMIT 1`,
      [username]
    );
    const account = rows[0];
    if (!account || !account.is_active || !account.password_hash
      || !(await bcrypt.compare(password, account.password_hash))) {
      throw new ApiError(401, 'Username or password is incorrect.');
    }
    const token = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const remember = request.body?.remember === true;
    const maxAge = remember ? 30 * 24 * 60 * 60 : 12 * 60 * 60;
    await pool.execute('DELETE FROM user_sessions WHERE expires_at <= NOW()');
    await pool.execute(
      'INSERT INTO user_sessions (user_id, token_hash, expires_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL ? SECOND))',
      [account.id, tokenHash, maxAge]
    );
    issueCookie(response, request, token, maxAge, remember);
    response.json({ ok: true, user: profileFromRow(account) });
  }));

  app.post('/api/auth/change-password', route(async (request, response) => {
    const username = String(request.body?.username || '').trim().toLowerCase();
    const currentPassword = request.body?.currentPassword;
    const newPassword = validatePassword(request.body?.newPassword);
    if (!username || typeof currentPassword !== 'string' || !currentPassword) {
      throw new ApiError(400, 'Enter your username and current password.');
    }
    if (newPassword === currentPassword) {
      throw new ApiError(400, 'Choose a new password different from your current password.');
    }

    await withTransaction(pool, async connection => {
      const [accounts] = await connection.execute(
        'SELECT id, email, password_hash, is_active FROM users WHERE LOWER(username) = LOWER(?) LIMIT 1 FOR UPDATE',
        [username]
      );
      const account = accounts[0];
      if (!account || !account.is_active || !account.password_hash
        || !(await bcrypt.compare(currentPassword, account.password_hash))) {
        throw new ApiError(401, 'Username or current password is incorrect.');
      }
      const email = registeredInstitutionalEmail(account.email);
      const [verifications] = await connection.execute(
        `SELECT email FROM email_verifications
          WHERE email = ? AND verified_at > DATE_SUB(NOW(), INTERVAL 15 MINUTE)
          FOR UPDATE`,
        [email]
      );
      if (!verifications[0]) {
        throw new ApiError(403, 'Verify your institutional email before changing your password.');
      }

      const passwordHash = await bcrypt.hash(newPassword, 12);
      await connection.execute(
        'UPDATE users SET password_hash = ?, must_change_password = 0 WHERE id = ?',
        [passwordHash, account.id]
      );
      await connection.execute(
        `UPDATE password_reset_requests SET status = 'Completed', completed_at = NOW()
          WHERE user_id = ? AND status IN ('Pending', 'Approved')`,
        [account.id]
      );
      await connection.execute('DELETE FROM user_sessions WHERE user_id = ?', [account.id]);
      await connection.execute(
        'UPDATE email_verifications SET verified_at = NULL WHERE email = ?',
        [email]
      );
    });

    response.json({ ok: true });
  }));

  app.post('/api/auth/settings/change-password', authenticated, route(async (request, response) => {
    const currentPassword = request.body?.currentPassword;
    const newPassword = validatePassword(request.body?.newPassword);
    if (typeof currentPassword !== 'string' || !currentPassword) {
      throw new ApiError(400, 'Enter your current password.');
    }
    if (newPassword === currentPassword) {
      throw new ApiError(400, 'Choose a new password different from your current password.');
    }
    const sessionToken = parseCookies(request.headers.cookie)[SESSION_COOKIE];
    if (!sessionToken || !/^[a-f0-9]{64}$/i.test(sessionToken)) {
      throw new ApiError(401, 'Your session has expired. Sign in again before changing your password.');
    }
    const currentSessionHash = crypto.createHash('sha256').update(sessionToken).digest('hex');

    await withTransaction(pool, async connection => {
      const [accounts] = await connection.execute(
        'SELECT id, password_hash, is_active FROM users WHERE id = ? LIMIT 1 FOR UPDATE',
        [request.user.id]
      );
      const account = accounts[0];
      if (!account || !account.is_active || !account.password_hash
        || !(await bcrypt.compare(currentPassword, account.password_hash))) {
        throw new ApiError(401, 'Your current password is incorrect.');
      }

      const passwordHash = await bcrypt.hash(newPassword, 12);
      await connection.execute(
        'UPDATE users SET password_hash = ?, must_change_password = 0 WHERE id = ?',
        [passwordHash, account.id]
      );
      await connection.execute(
        `UPDATE password_reset_requests SET status = 'Completed', completed_at = NOW()
          WHERE user_id = ? AND status IN ('Pending', 'Approved')`,
        [account.id]
      );
      await connection.execute(
        'DELETE FROM user_sessions WHERE user_id = ? AND token_hash <> ?',
        [account.id, currentSessionHash]
      );
    });

    response.json({ ok: true });
  }));

  app.post('/api/auth/change-password/email-verification/send', route(async (request, response) => {
    const account = await findPasswordChangeAccount(
      pool,
      request.body?.username,
      request.body?.currentPassword
    );
    const result = await sendEmailVerification(pool, account.email, {
      allowedExistingUserId: account.id,
      forceSend: true,
      purpose: 'password change',
      subject: 'CBSUA Supply Office password change verification'
    });
    if (result.alreadyInUse) {
      throw new ApiError(409, 'The registered institutional email could not be verified. Contact an administrator.');
    }
    response.json({ ok: true, maskedEmail: maskInstitutionalEmail(account.email) });
  }));

  app.post('/api/auth/change-password/email-verification/verify', route(async (request, response) => {
    const account = await findPasswordChangeAccount(
      pool,
      request.body?.username,
      request.body?.currentPassword
    );
    const code = String(request.body?.code || '').trim();
    await verifyEmailCode(pool, account.email, code, { requireCode: true });
    response.json({ ok: true, maskedEmail: maskInstitutionalEmail(account.email) });
  }));

  app.post('/api/auth/logout', route(async (request, response) => {
    const token = parseCookies(request.headers.cookie)[SESSION_COOKIE];
    if (token && /^[a-f0-9]{64}$/i.test(token)) {
      const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
      await pool.execute('DELETE FROM user_sessions WHERE token_hash = ?', [tokenHash]);
    }
    clearCookie(response, request);
    response.json({ ok: true });
  }));

  app.post('/api/auth/email-verification/send', route(async (request, response) => {
    const email = validateInstitutionalEmail(request.body?.email);
    await pool.execute(
      `DELETE FROM email_verifications
        WHERE expires_at <= NOW()
           OR (verified_at IS NOT NULL AND verified_at <= DATE_SUB(NOW(), INTERVAL 15 MINUTE))`
    );
    const result = await sendEmailVerification(pool, email);
    response.json({
      ok: true,
      verified: result.verified,
      message: 'If this address can be used, a verification code has been sent.'
    });
  }));

  app.post('/api/auth/email-verification/verify', route(async (request, response) => {
    const email = validateInstitutionalEmail(request.body?.email);
    const code = String(request.body?.code || '').trim();
    response.json({ ok: true, ...(await verifyEmailCode(pool, email, code)) });
  }));

  app.post('/api/auth/register', route(async (request, response) => {
    if (String(request.body?.website || '').trim()) {
      throw new ApiError(400, 'Request could not be processed.');
    }
    const registration = validateRegistration(request.body || {});
    const accountId = await withTransaction(pool, async connection => {
      const [verifications] = await connection.execute(
        `SELECT email FROM email_verifications
          WHERE email = ? AND verified_at > DATE_SUB(NOW(), INTERVAL 15 MINUTE)
          FOR UPDATE`,
        [registration.email]
      );
      if (!verifications[0]) {
        throw new ApiError(400, 'Verify your @cbsua.edu.ph email address before creating the account.');
      }
      const [offices] = await connection.execute(
        'SELECT id FROM offices WHERE name = ? AND is_active = 1 LIMIT 1',
        [registration.office]
      );
      if (!offices[0]) throw new ApiError(400, 'Choose a valid active office.');
      const passwordHash = await bcrypt.hash(registration.password, 12);
      const [result] = await connection.execute(
        `INSERT INTO users
          (username, password_hash, role, first_name, middle_name, surname, employee_id,
           position, office_id, email, must_change_password, is_active)
         VALUES (?, ?, 'end-user', ?, ?, ?, ?, ?, ?, ?, 0, 1)`,
        [
          registration.username, passwordHash, registration.firstName, registration.middleName || null,
          registration.surname, registration.employeeId, registration.position, offices[0].id, registration.email
        ]
      );
      await connection.execute('DELETE FROM email_verifications WHERE email = ?', [registration.email]);
      return result.insertId;
    });
    response.status(201).json({ ok: true, account: await fetchAccountById(pool, accountId) });
  }));

  app.get('/api/accounts/find', authenticated, requireRoles('admin', 'staff'), route(async (request, response) => {
    const name = String(request.query.name || '').trim();
    const office = String(request.query.office || '').trim();
    if (!name) return response.json({ account: null });
    const [rows] = await pool.execute(
      `SELECT u.id, u.username, u.role, u.first_name, u.middle_name, u.surname, u.employee_id,
              u.position, u.email, o.name AS office, o.office_code
         FROM users u LEFT JOIN offices o ON o.id = u.office_id
        WHERE u.role = 'end-user' AND LOWER(CONCAT_WS(' ', u.first_name, u.middle_name, u.surname)) = LOWER(?)
          AND (? = '' OR LOWER(o.name) = LOWER(?))
        ORDER BY u.id LIMIT 1`,
      [name, office, office]
    );
    response.json({ account: profileFromRow(rows[0]) });
  }));

  app.get('/api/accounts/head', authenticated, requireRoles('admin', 'staff'), route(async (request, response) => {
    const [rows] = await pool.execute(
      `SELECT u.id, u.username, u.role, u.first_name, u.middle_name, u.surname, u.employee_id,
              u.position, u.email, o.name AS office, o.office_code
         FROM users u LEFT JOIN offices o ON o.id = u.office_id
        WHERE u.role = 'admin' AND u.is_active = 1 ORDER BY u.id`
    );
    const accounts = rows.map(profileFromRow);
    const account = accounts.find(accountIsSupplyOfficeHead) || accounts[0] || null;
    response.json({ account });
  }));

  app.get('/api/accounts/:id', authenticated, requireRoles('admin', 'staff'), route(async (request, response) => {
    const [rows] = await pool.execute(
      `SELECT u.id, u.username, u.role, u.first_name, u.middle_name, u.surname, u.employee_id,
              u.position, u.email, o.name AS office, o.office_code
         FROM users u LEFT JOIN offices o ON o.id = u.office_id WHERE u.id = ? LIMIT 1`,
      [request.params.id]
    );
    response.json({ account: profileFromRow(rows[0]) });
  }));

  app.put('/api/accounts/me/employee-id', authenticated, route(async (request, response) => {
    const employeeId = await updateProfileEmployeeId(pool, request.user, request.body?.employeeId);
    response.json({ ok: true, employeeId });
  }));

  app.put('/api/accounts/me/profile', authenticated, route(async (request, response) => {
    const user = await updateOwnAccountProfile(pool, request.user, request.body || {});
    response.json({ ok: true, user });
  }));

  app.get('/api/accounts/me/avatar', authenticated, route(async (request, response) => {
    response.json({ avatarData: await getOwnProfileAvatar(pool, request.user) });
  }));

  app.put('/api/accounts/me/avatar', authenticated, route(async (request, response) => {
    const avatarData = await updateOwnProfileAvatar(pool, request.user, request.body?.avatarData);
    response.json({ ok: true, avatarData, hasAvatar: Boolean(avatarData) });
  }));

  app.get('/api/records', authenticated, route(async (request, response) => {
    response.json({
      records: await readRecords(pool, request.user, request.query.includeSupplierLogos === '1')
    });
  }));

  app.post('/api/records/mutation', authenticated, route(async (request, response) => {
    const { action, payload = {} } = request.body || {};
    if (!['save-record', 'update-record', 'update-request-status', 'update-pending-request',
      'cancel-request', 'set-office-item-quota'].includes(action)) {
      throw new ApiError(400, 'Unknown record operation.');
    }
    let resource = '';
    let savedId = '';
    const result = await withTransaction(pool, async connection => {
      if (action === 'save-record') {
        resource = String(payload.resource || '');
        const record = payload.record || {};
        if (resource === 'categories') {
          if (!['admin', 'staff'].includes(request.user.role)) throw new ApiError(403, 'Only staff can manage item categories.');
          savedId = await saveCategory(connection, record);
        } else if (resource === 'items') {
          if (!['admin', 'staff'].includes(request.user.role)) throw new ApiError(403, 'Only staff can manage inventory.');
          throw new ApiError(400, 'Register new inventory items through their first stock receipt.');
        } else if (resource === 'suppliers') {
          if (!['admin', 'staff'].includes(request.user.role)) throw new ApiError(403, 'Only staff can manage suppliers.');
          savedId = await saveSupplier(connection, record);
        } else if (resource === 'requests') {
          savedId = await saveRequest(connection, record, request.user);
        } else if (resource === 'receipts') {
          if (!['admin', 'staff'].includes(request.user.role)) throw new ApiError(403, 'Only staff can receive stock.');
          savedId = await saveReceipt(connection, record, request.user);
        } else if (resource === 'issuances') {
          if (!['admin', 'staff'].includes(request.user.role)) throw new ApiError(403, 'Only staff can issue supplies.');
          savedId = await saveIssuance(connection, record, request.user);
        } else {
          throw new ApiError(400, 'A valid record type is required.');
        }
      } else if (action === 'update-record') {
        if (!['admin', 'staff'].includes(request.user.role)) throw new ApiError(403, 'Only staff can update records.');
        resource = String(payload.resource || '');
        savedId = String(payload.recordId || '');
        if (resource === 'items') await updateItem(connection, savedId, payload.changes || {}, request.user);
        else if (resource === 'suppliers') await updateSupplier(connection, savedId, payload.changes || {});
        else throw new ApiError(400, 'The record update is invalid.');
      } else if (action === 'update-request-status') {
        resource = 'requests';
        savedId = String(payload.requestId || '');
        await setRequestStatus(connection, savedId, payload.status, payload.note, request.user);
      } else if (action === 'update-pending-request') {
        resource = 'requests';
        savedId = String(payload.requestId || '');
        await updatePendingRequest(connection, savedId, payload.record || {}, request.user);
      } else if (action === 'set-office-item-quota') {
        resource = 'officeQuotas';
        savedId = await setOfficeItemQuota(connection, payload, request.user);
      } else {
        resource = 'requests';
        savedId = String(payload.requestId || '');
        await cancelRequest(connection, savedId, request.user);
      }
      const records = await readRecords(connection, request.user, resource === 'suppliers');
      const record = resource
        ? records[resource]?.find(entry => String(entry.id) === String(savedId)) || null
        : null;
      return { records, record };
    });
    response.json({ ok: true, record: result.record, records: result.records });
  }));

  app.get('/api/password-resets', route(async (request, response) => {
    const user = await findSession(pool, request);
    const username = String(request.query.username || '').trim().toLowerCase();
    if (!user && !username) throw new ApiError(401, 'Enter the account username to check reset status.');
    if (['admin', 'staff'].includes(user?.role) && !username) {
      const [rows] = await pool.execute(
        `SELECT p.id, u.username, u.role,
                CONCAT_WS(' ', u.first_name, NULLIF(u.middle_name, ''), u.surname) AS account_name,
                p.status, p.requested_at, p.reviewed_at, p.completed_at
           FROM password_reset_requests p JOIN users u ON u.id = p.user_id
          ORDER BY p.requested_at DESC`
      );
      return response.json({ requests: rows.map(row => ({
        id: String(row.id), username: row.username, role: row.role, accountName: row.account_name,
        status: row.status, requestedAt: row.requested_at, reviewedAt: row.reviewed_at, completedAt: row.completed_at
      })) });
    }
    if (user && !['admin', 'staff'].includes(user.role) && username !== user.username.toLowerCase()) {
      throw new ApiError(403, 'You can only check your own password reset status.');
    }
    const [rows] = await pool.execute(
      `SELECT p.id, u.username, u.role,
              CONCAT_WS(' ', u.first_name, NULLIF(u.middle_name, ''), u.surname) AS account_name,
              p.status, p.requested_at, p.reviewed_at, p.completed_at
         FROM password_reset_requests p JOIN users u ON u.id = p.user_id
        WHERE LOWER(u.username) = LOWER(?) ORDER BY p.requested_at DESC`,
      [username]
    );
    response.json({ requests: rows.map(row => ({
      id: String(row.id), username: row.username, role: row.role, accountName: row.account_name,
      status: row.status, requestedAt: row.requested_at, reviewedAt: row.reviewed_at, completedAt: row.completed_at
    })) });
  }));

  app.post('/api/password-resets', route(async (request, response) => {
    const username = String(request.body?.username || '').trim().toLowerCase();
    if (!username) throw new ApiError(400, 'Enter the username for the account.');
    const resetRequest = await withTransaction(pool, async connection => {
      const [accounts] = await connection.execute(
        'SELECT id, username, role FROM users WHERE LOWER(username) = LOWER(?) AND is_active = 1 LIMIT 1 FOR UPDATE',
        [username]
      );
      const account = accounts[0];
      if (!account) throw new ApiError(404, 'No account was found with that username.');
      if (!['staff', 'end-user'].includes(account.role)) {
        throw new ApiError(400, 'Password resets are available only for staff and end-user accounts.');
      }
      const [active] = await connection.execute(
        `SELECT id FROM password_reset_requests WHERE user_id = ? AND status IN ('Pending', 'Approved') LIMIT 1`,
        [account.id]
      );
      if (active[0]) throw new ApiError(409, 'A password reset request is already active for this account.');
      const [result] = await connection.execute(
        "INSERT INTO password_reset_requests (user_id, status) VALUES (?, 'Pending')",
        [account.id]
      );
      return { id: String(result.insertId), username: account.username, role: account.role };
    });
    response.status(201).json({
      ok: true,
      request: {
        id: resetRequest.id,
        username: resetRequest.username,
        role: resetRequest.role,
        accountName: '',
        status: 'Pending',
        requestedAt: new Date().toISOString()
      }
    });
  }));

  app.post('/api/password-resets/:id/review', authenticated, requireRoles('admin'), route(async (request, response) => {
    const status = request.body?.status;
    if (!['Approved', 'Rejected'].includes(status)) throw new ApiError(400, 'Choose Approved or Rejected.');
    await withTransaction(pool, async connection => {
      const [rows] = await connection.execute(
        'SELECT id, status FROM password_reset_requests WHERE id = ? FOR UPDATE',
        [request.params.id]
      );
      if (!rows[0] || rows[0].status !== 'Pending') {
        throw new ApiError(409, 'This password reset request is no longer pending.');
      }
      await connection.execute(
        'UPDATE password_reset_requests SET status = ?, reviewed_by = ?, reviewed_at = NOW() WHERE id = ?',
        [status, request.user.id, request.params.id]
      );
    });
    const [rows] = await pool.execute(
      `SELECT p.id, u.username, u.role,
              CONCAT_WS(' ', u.first_name, NULLIF(u.middle_name, ''), u.surname) AS account_name,
              p.status, p.requested_at, p.reviewed_at
         FROM password_reset_requests p JOIN users u ON u.id = p.user_id WHERE p.id = ?`,
      [request.params.id]
    );
    const row = rows[0];
    response.json({ ok: true, request: {
      id: String(row.id), username: row.username, role: row.role, accountName: row.account_name,
      status: row.status, requestedAt: row.requested_at, reviewedAt: row.reviewed_at
    } });
  }));

  app.post('/api/password-resets/email-verification/send', route(async (request, response) => {
    const account = await findApprovedPasswordResetAccount(pool, request.body?.username);
    const result = await sendEmailVerification(pool, account.email, {
      allowedExistingUserId: account.id,
      forceSend: true,
      purpose: 'password change',
      subject: 'CBSUA Supply Office password change verification'
    });
    if (result.alreadyInUse) {
      throw new ApiError(409, 'The registered institutional email could not be verified. Contact an administrator.');
    }
    response.json({ ok: true, maskedEmail: maskInstitutionalEmail(account.email) });
  }));

  app.post('/api/password-resets/email-verification/verify', route(async (request, response) => {
    const account = await findApprovedPasswordResetAccount(pool, request.body?.username);
    const code = String(request.body?.code || '').trim();
    await verifyEmailCode(pool, account.email, code, { requireCode: true });
    response.json({ ok: true, maskedEmail: maskInstitutionalEmail(account.email) });
  }));

  app.post('/api/password-resets/complete', route(async (request, response) => {
    const username = String(request.body?.username || '').trim().toLowerCase();
    const password = validatePassword(request.body?.password);
    await withTransaction(pool, async connection => {
      const [accounts] = await connection.execute(
        'SELECT id, email, role FROM users WHERE LOWER(username) = LOWER(?) AND is_active = 1 FOR UPDATE',
        [username]
      );
      const account = accounts[0];
      if (!account || !['staff', 'end-user'].includes(account.role)) {
        throw new ApiError(404, 'No eligible account was found for this reset request.');
      }
      const [requests] = await connection.execute(
        `SELECT id FROM password_reset_requests WHERE user_id = ? AND status = 'Approved'
          ORDER BY requested_at DESC LIMIT 1 FOR UPDATE`,
        [account.id]
      );
      if (!requests[0]) throw new ApiError(409, 'This password reset request has not been approved.');
      const email = registeredInstitutionalEmail(account.email);
      const [verifications] = await connection.execute(
        `SELECT email FROM email_verifications
          WHERE email = ? AND verified_at > DATE_SUB(NOW(), INTERVAL 15 MINUTE)
          FOR UPDATE`,
        [email]
      );
      if (!verifications[0]) {
        throw new ApiError(403, 'Verify the registered institutional email before completing this password reset.');
      }
      const passwordHash = await bcrypt.hash(password, 12);
      await connection.execute(
        'UPDATE users SET password_hash = ?, must_change_password = 0 WHERE id = ?',
        [passwordHash, account.id]
      );
      await connection.execute(
        "UPDATE password_reset_requests SET status = 'Completed', completed_at = NOW() WHERE id = ?",
        [requests[0].id]
      );
      await connection.execute('DELETE FROM user_sessions WHERE user_id = ?', [account.id]);
      await connection.execute(
        'UPDATE email_verifications SET verified_at = NULL WHERE email = ?',
        [email]
      );
    });
    response.json({ ok: true });
  }));
}

module.exports = { registerDatabaseApi, createErrorHandler, ApiError };
