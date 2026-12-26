// Express app (no listen) so it can run both as a normal server (server.js) and as a
// Vercel serverless function (api/index.js).
const crypto = require('crypto');
const express = require('express');
const pino = require('pino');
const routes = require('./routes');

const logger = pino({ level: process.env.LOG_LEVEL || 'info', base: { service: 'campus-booking-api' }, timestamp: pino.stdTimeFunctions.isoTime });

const app = express();
app.disable('x-powered-by');
app.use(express.json());

// Correlation ID: reuse the caller's x-correlation-id (the Next.js frontend forwards it) or create one.
app.use((req, res, next) => {
  const correlationId = req.get('x-correlation-id') || crypto.randomUUID();
  res.set('x-correlation-id', correlationId);
  req.log = logger.child({ correlationId, method: req.method, path: req.path });
  const started = Date.now();
  res.on('finish', () =>
    req.log.info({ statusCode: res.statusCode, cache: res.get('X-Cache'), durationMs: Date.now() - started }, 'request completed'));
  next();
});

app.get('/', (req, res) =>
  res.json({ service: 'Campus Resource Booking API (Variant 2: Study Room)', by: 'Abdullah Abid, FA23-BCS-006', base: '/api/v1' }));
app.get('/api/v1/health', (req, res) => res.json({ status: 'ok', uptime: Math.round(process.uptime()) }));

app.use('/api/v1', routes);
app.use('/api', routes); // midterm base path still works

app.use((req, res) => res.status(404).json({ statusCode: 404, message: 'Not found', error: 'Not found' }));

module.exports = app;
