const { initializeDatabase } = require('../database');
const { createApplication } = require('../api-server');

export const config = {
  maxDuration: 30
};

let applicationPromise;

async function getApplication() {
  if (!applicationPromise) {
    applicationPromise = initializeDatabase({ bootstrap: false })
      .then(pool => createApplication(pool, { serveStatic: false, trustProxy: 1 }));
  }
  try {
    return await applicationPromise;
  } catch (error) {
    applicationPromise = undefined;
    throw error;
  }
}

export default async function handler(request, response) {
  try {
    const app = await getApplication();
    await new Promise<void>((resolve, reject) => {
      app(request, response, error => error ? reject(error) : resolve());
      response.once('finish', resolve);
    });
  } catch (error) {
    console.error('The Vercel API request failed.', {
      requestId: request.headers['x-vercel-id'],
      error
    });
    if (!response.headersSent) {
      response.status(503).json({ error: 'The API is temporarily unavailable.' });
    }
  }
}
