const { initializeDatabase } = require('../database');
const { createApplication } = require('../api-server');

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
    app(request, response);
  } catch (error) {
    console.error('The Vercel API could not initialize.', error);
    if (!response.headersSent) {
      response.status(503).json({ error: 'The API is temporarily unavailable.' });
    }
  }
}
