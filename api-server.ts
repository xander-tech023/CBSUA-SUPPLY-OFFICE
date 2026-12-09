const express = require('express');
import * as os from 'node:os';
const path = require('node:path');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');
const repositoryRoot = process.cwd();
require('dotenv').config({ path: path.join(repositoryRoot, '.env'), quiet: true });
const { initializeDatabase } = require('./database');
const { registerDatabaseApi, createErrorHandler } = require('./database-api');

const port = Number(process.env.PORT) || 3001;
const distDirectory = path.join(repositoryRoot, 'vite-cbsua_supply_office', 'dist');
const assetFields = [
  'documentType',
  'classification',
  'itemCode',
  'itemName',
  'description',
  'specifications',
  'quantity',
  'unit',
  'propertyNumber',
  'estimatedUsefulLifeYears',
  'dateAcquired',
  'amount',
  'unitCost',
  'supplier',
  'deliveryReceiptDate',
  'purchaseOrderNumber',
  'purchaseOrderDate',
  'iarNumber',
  'iarDate',
  'fundCluster',
  'issuedOn',
  'issuanceReference',
  'materialRequisition',
  'requestingEmployee'
];
const staticPageNames = new Set([
  'asset_scanner.html',
  'dashboard.html',
  'end_user_dashboard.html',
  'index.html',
  'inventory.html',
  'issue_supply.html',
  'navigation.html',
  'offices.html',
  'privacy.html',
  'receive_stock.html',
  'stock_request.html',
  'suppliers.html',
  'terms.html'
]);

function getLanIPv4Address() {
  const addresses = Object.values(os.networkInterfaces())
    .flatMap(network => network || [])
    .filter(address => address.family === 'IPv4' && !address.internal
      && !address.address.startsWith('169.254.'));
  const privateAddress = addresses.find(({ address }) =>
    /^10\.|^192\.168\.|^172\.(1[6-9]|2\d|3[01])\./.test(address));
  return (privateAddress || addresses[0])?.address || '';
}

function createScannerUrl(appUrl, request, asset) {
  const configuredAppUrl = process.env.PUBLIC_APP_URL || appUrl || `${request.protocol}://${request.get('host')}`;
  let base;
  try {
    base = new URL(configuredAppUrl);
  } catch {
    throw new Error('The application URL must be an absolute HTTP or HTTPS base URL.');
  }
  const isLoopback = base.hostname === 'localhost'
    || base.hostname === '::1'
    || /^127(?:\.\d{1,3}){3}$/.test(base.hostname);
  if (!process.env.PUBLIC_APP_URL && isLoopback) {
    const lanAddress = getLanIPv4Address();
    if (!lanAddress) {
      throw new Error('A LAN address could not be detected. Set PUBLIC_APP_URL to an address reachable from the phone.');
    }
    base.hostname = lanAddress;
  }
  if (!['http:', 'https:'].includes(base.protocol) || base.username || base.password || base.search || base.hash) {
    throw new Error('The application URL must be an HTTP or HTTPS base URL without credentials or query parameters.');
  }

  const appPath = base.pathname.replace(/\/+$/, '');
  const scannerUrl = new URL(`${appPath}/src/html/asset_scanner.html`, base.origin);
  if (!asset) {
    scannerUrl.searchParams.set('scan', '1');
    return scannerUrl.toString();
  }

  const documentType = String(asset.documentType || '').toUpperCase();
  if (!['ICS', 'PAR'].includes(documentType)) {
    throw new Error('Only ICS and PAR asset records can be shared as QR codes.');
  }

  const payload: Record<string, string | number> = { version: 1 };
  for (const field of assetFields) {
    if (asset[field] === undefined || asset[field] === null) continue;
    if (!['string', 'number', 'boolean'].includes(typeof asset[field])) {
      throw new Error(`The asset field "${field}" must be a text or numeric value.`);
    }
    const value = String(asset[field]).trim();
    if (value.length > 240) throw new Error(`The asset field "${field}" is too long.`);
    if (value) payload[field] = value;
  }
  payload.documentType = documentType;
  if (!payload.itemCode || !payload.itemName) {
    throw new Error('Asset code and item name are required.');
  }

  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  scannerUrl.searchParams.set('asset', encoded);
  if (Buffer.byteLength(scannerUrl.toString(), 'utf8') > 1900) {
    throw new Error('The asset details are too long to fit in a QR code. Shorten the specifications and try again.');
  }
  return scannerUrl.toString();
}

function createJsonRateLimiter(limit, errorMessage) {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_request, response) => {
      response.status(429).json({ error: errorMessage });
    }
  });
}

function respondWithScannerLink(response, request, appUrl, asset) {
  try {
    response.json({ url: createScannerUrl(appUrl, request, asset) });
  } catch (error) {
    response.status(400).json({
      error: error instanceof Error ? error.message : 'The scanner link could not be created.'
    });
  }
}

function createApplication(
  pool,
  options: { trustProxy?: boolean | number; serveStatic?: boolean } = {}
) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', options.trustProxy ?? (process.env.TRUST_PROXY === '1' ? 1 : false));
  app.use(helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
    frameguard: { action: 'deny' }
  }));
  app.use((request, response, next) => {
    response.setHeader('Permissions-Policy', 'camera=(self)');
    next();
  });
  const standardJsonParser = express.json({ limit: '8kb' });
  const profileImageJsonParser = express.json({ limit: '3mb' });
  const recordMutationJsonParser = express.json({ limit: '14mb' });
  app.use((request, response, next) => {
    const parser = request.method === 'POST' && request.path === '/api/records/mutation'
      ? recordMutationJsonParser
      : request.method === 'PUT' && request.path === '/api/accounts/me/avatar'
        ? profileImageJsonParser
        : standardJsonParser;
    parser(request, response, next);
  });
  app.use('/api', (request, response, next) => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(request.method)) return next();
    const requestOrigin = request.get('origin') || request.get('referer');
    if (!requestOrigin) {
      return response.status(403).json({ error: 'A same-origin request is required.' });
    }
    try {
      const applicationOrigin = new URL(`${request.protocol}://${request.get('host')}`).origin;
      if (new URL(requestOrigin).origin !== applicationOrigin) {
        return response.status(403).json({ error: 'Cross-origin requests are not allowed.' });
      }
    } catch {
      return response.status(403).json({ error: 'Cross-origin requests are not allowed.' });
    }
    return next();
  });
  const authenticationRateLimiter = createJsonRateLimiter(
    30,
    'Too many authentication attempts. Please wait before trying again.'
  );
  const loginRateLimiter = createJsonRateLimiter(
    10,
    'Too many sign-in attempts. Please wait 15 minutes before trying again.'
  );
  const emailVerificationRateLimiter = createJsonRateLimiter(
    3,
    'Too many verification code requests. Please wait 15 minutes before trying again.'
  );
  const publicActionRateLimiter = createJsonRateLimiter(
    5,
    'Too many account requests. Please wait 15 minutes before trying again.'
  );
  app.use('/api/auth', (request, response, next) => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(request.method)) return next();
    return authenticationRateLimiter(request, response, next);
  });
  app.post('/api/auth/login', loginRateLimiter);
  app.post('/api/auth/email-verification/send', emailVerificationRateLimiter);
  app.post('/api/auth/change-password/email-verification/send', emailVerificationRateLimiter);
  app.post('/api/auth/register', publicActionRateLimiter);
  const passwordResetReadLimiter = createJsonRateLimiter(
    60,
    'Too many password reset status checks. Please wait before trying again.'
  );
  const passwordResetWriteLimiter = createJsonRateLimiter(
    15,
    'Too many password reset actions. Please wait before trying again.'
  );
  app.use('/api/password-resets', (request, response, next) => {
    const limiter = ['GET', 'HEAD'].includes(request.method)
      ? passwordResetReadLimiter
      : passwordResetWriteLimiter;
    return limiter(request, response, next);
  });
  app.post('/api/password-resets', publicActionRateLimiter);
  app.post('/api/password-resets/email-verification/send', emailVerificationRateLimiter);

  app.get('/api/scanner-link', (request, response) => {
    respondWithScannerLink(response, request, request.query.appUrl, null);
  });

  app.post('/api/scanner-link', (request, response) => {
    respondWithScannerLink(response, request, request.body?.appUrl, request.body?.asset);
  });

  registerDatabaseApi(app, pool);
  app.use('/api', (request, response) => {
    response.status(404).json({
      error: `API endpoint not found: ${request.method} ${request.path}.`
    });
  });
  if (options.serveStatic !== false) {
    app.use(express.static(distDirectory));
    app.get('/src/html/:page', (request, response, next) => {
      if (!staticPageNames.has(request.params.page)) return next();
      response.sendFile(path.join(distDirectory, 'index.html'));
    });
    app.use((request, response, next) => {
      const extension = path.extname(request.path);
      if (!['GET', 'HEAD'].includes(request.method)
        || (extension && extension !== '.html')
        || !request.accepts('html')) {
        return next();
      }
      response.status(404).sendFile(path.join(distDirectory, 'index.html'), error => {
        if (error) next(error);
      });
    });
  }
  app.use(createErrorHandler());
  return app;
}

async function startServer() {
  const pool = await initializeDatabase();
  const app = createApplication(pool);
  app.listen(port, '0.0.0.0', () => {
    console.log(`Supply Office API listening on port ${port}`);
  });
}

module.exports = { createApplication, startServer };

if (require.main === module) {
  startServer().catch(error => {
    console.error('The API could not start.', error);
    process.exitCode = 1;
  });
}
