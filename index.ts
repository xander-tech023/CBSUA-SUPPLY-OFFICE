const express = require('express');
const { initializeDatabase } = require('./database');
const { createApplication } = require('./api-server');

const app = express();
let applicationPromise;

app.use((request, response, next) => {
  if (!applicationPromise) {
    applicationPromise = initializeDatabase({ bootstrap: false })
      .then(pool => createApplication(pool, {
        trustProxy: 1,
        serveStatic: false
      }))
      .catch(error => {
        applicationPromise = undefined;
        throw error;
      });
  }

  applicationPromise
    .then(application => application(request, response, next))
    .catch(next);
});

module.exports = app;
