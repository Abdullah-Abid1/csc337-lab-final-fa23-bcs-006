// Local / long-running server: Express + Socket.IO (real-time events from the midterm).
// On Vercel the same app runs as a serverless function (api/index.js) without Socket.IO.
const http = require('http');
const app = require('./app');
const events = require('./events');

const server = http.createServer(app);
events.init(server);

const PORT = process.env.PORT || 4000;
server.listen(PORT, () => console.log(`Campus Booking API (Variant 2) on http://localhost:${PORT}/api/v1`));
