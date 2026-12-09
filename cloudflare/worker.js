import { AsyncLocalStorage } from 'node:async_hooks';
import { httpServerHandler } from 'cloudflare:node';
import { env } from 'cloudflare:workers';
import express from 'express';
import { createConnection } from 'mysql2/promise';
import apiServer from '../api-server.ts';

const requestConnections = new AsyncLocalStorage();
const { createApplication } = apiServer;

function getRequestConnection() {
  const connection = requestConnections.getStore();
  if (!connection) {
    throw new Error('A database connection is not available for this request.');
  }
  return connection;
}

const requestPool = {
  query(...args) {
    return getRequestConnection().query(...args);
  },
  execute(...args) {
    return getRequestConnection().execute(...args);
  },
  async getConnection() {
    const connection = getRequestConnection();
    return {
      query: (...args) => connection.query(...args),
      execute: (...args) => connection.execute(...args),
      beginTransaction: () => connection.beginTransaction(),
      commit: () => connection.commit(),
      rollback: () => connection.rollback(),
      release() {}
    };
  },
  async end() {}
};

const api = createApplication(requestPool, {
  trustProxy: 1,
  serveStatic: false
});
const worker = express();

worker.use(async (request, response, next) => {
  let connection;
  try {
    const hyperdrive = env.HYPERDRIVE;
    connection = await createConnection({
      host: hyperdrive.host,
      port: hyperdrive.port,
      user: hyperdrive.user,
      password: hyperdrive.password,
      database: hyperdrive.database,
      disableEval: true,
      dateStrings: true,
      decimalNumbers: true
    });
  } catch (error) {
    return next(error);
  }

  let connectionClosed = false;
  const closeConnection = () => {
    if (connectionClosed) return;
    connectionClosed = true;
    void connection.end().catch(error => {
      console.error('The request database connection could not be closed.', error);
    });
  };
  response.once('finish', closeConnection);
  response.once('close', closeConnection);

  return requestConnections.run(connection, () => api(request, response, next));
});

worker.use((error, _request, response, next) => {
  console.error('The Cloudflare API request failed.', error);
  if (response.headersSent) return next(error);
  return response.status(500).json({ error: 'The API request could not be completed.' });
});

worker.listen(8787);

export default httpServerHandler({ port: 8787 });
