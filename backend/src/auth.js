const jwt = require('jsonwebtoken');
const SECRET = process.env.JWT_SECRET || 'fa23-bcs-006-lab-mid-secret';

const sign = (user) => jwt.sign({ sub: user.id, role: user.role, name: user.name, username: user.username }, SECRET, { expiresIn: '1h' });
const verify = (token) => jwt.verify(token, SECRET);

// 401 if no/invalid token
function authenticate(req, res, next) {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Missing token' });
  try { req.user = verify(token); next(); }
  catch { return res.status(401).json({ error: 'Invalid or expired token' }); }
}

// 403 if role not allowed
const authorize = (...roles) => (req, res, next) =>
  roles.includes(req.user.role) ? next() : res.status(403).json({ error: `Forbidden for role ${req.user.role}` });

module.exports = { sign, verify, authenticate, authorize };
