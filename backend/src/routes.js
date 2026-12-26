// Campus Resource Booking Service - REST API (Variant 2: Study Room / Booking).
// Originally the CSC337 Lab Mid API (FA23-BCS-006). Updated for the Lab Final contract:
//   - mounted under /api/v1 (see app.js)
//   - POST /auth/login takes { username, password } (email still accepted) and returns accessToken
//   - GET /resources?page=&limit=&q= is public and paginated ({ data, meta })
//   - GET /bookings/mine (alias of the midterm's /bookings/me)
//   - invalid input -> 422, overlapping slot -> 409 with a readable message
// The midterm /rooms paths are kept as aliases of /resources.
const express = require('express');
const { users, rooms, bookings, hash, id, now } = require('./store');
const { sign, authenticate, authorize } = require('./auth');
const cache = require('./cache');
const events = require('./events');

const router = express.Router();
const STAFF = ['staff', 'admin'];
const ACTIVE = ['pending', 'confirmed']; // statuses that occupy a slot
const ROOMS = ['/resources', '/rooms'];
const ROOM = ['/resources/:id', '/rooms/:id'];

// Forward-only state machine: pending -> confirmed -> completed, or -> cancelled
const TRANSITIONS = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
};

const overlaps = (aStart, aEnd, bStart, bEnd) => aStart < bEnd && bStart < aEnd;
const findRoom = (rid) => rooms.find((r) => r.id === rid);
const newestFirst = (list) => [...list].reverse();
const hhmm = (iso) => iso.slice(11, 16);

// Every error has `message` (Lab Final frontend) and `error` (midterm clients).
const fail = (res, status, message, extra = {}) =>
  res.status(status).json({ statusCode: status, message, error: message, ...extra });

/* ---------------- AUTH ---------------- */
router.post('/auth/register', (req, res) => {
  const { name, email, password, username } = req.body || {};
  if (!name || !email || !password) return fail(res, 422, 'name, email, password required');
  if (users.some((u) => u.email === email || (username && u.username === username)))
    return fail(res, 409, 'Email or username already registered');
  const user = { id: id('u'), username: username || email, name, email, passwordHash: hash(password), role: 'student' }; // self-signup is always student
  users.push(user);
  res.status(201).json({ id: user.id, username: user.username, name, email, role: user.role });
});

router.post('/auth/login', (req, res) => {
  const { username, email, password } = req.body || {};
  const login = username || email;
  if (!login || !password) return fail(res, 422, 'username and password are required');
  const user = users.find((u) => (u.username === login || u.email === login) && u.passwordHash === hash(password));
  if (!user) {
    req.log?.warn({ login }, 'invalid credentials');
    return fail(res, 401, 'Invalid username or password');
  }
  const accessToken = sign(user);
  req.log?.info({ username: user.username, role: user.role }, 'user logged in');
  res.json({
    accessToken,
    token: accessToken, // midterm field name
    user: { id: user.id, username: user.username, name: user.name, role: user.role },
  });
});

/* ---------------- RESOURCES = STUDY ROOMS (Resource A) ---------------- */
// Public, paginated, searchable. Most frequent read -> cached (cache-aside, key rooms:<url>, TTL 60s).
// Inactive rooms are listed too (isActive=false) so the UI can show them as unavailable.
router.get(ROOMS, cache.cacheGet('rooms:'), (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 6));
  const q = String(req.query.q || '').trim().toLowerCase();

  let list = rooms;
  if (q) list = list.filter((r) => [r.name, r.building, ...r.features].some((f) => f.toLowerCase().includes(q)));
  if (req.query.building) list = list.filter((r) => r.building === req.query.building);
  if (req.query.minCapacity) list = list.filter((r) => r.capacity >= Number(req.query.minCapacity));

  const total = list.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const data = list.slice((page - 1) * limit, page * limit);
  req.log?.info({ q, page, limit, total }, 'listed resources');
  res.json({ data, meta: { page, limit, total, totalPages } });
});

router.get(ROOM, cache.cacheGet('rooms:'), (req, res) => {
  const room = findRoom(req.params.id);
  if (!room) return fail(res, 404, `Study room '${req.params.id}' was not found`);
  res.json(room);
});

// Availability = active bookings of a room on a date (not cached: changes on every booking)
router.get(['/resources/:id/availability', '/rooms/:id/availability'], (req, res) => {
  const room = findRoom(req.params.id);
  if (!room) return fail(res, 404, 'Room not found');
  const date = req.query.date; // YYYY-MM-DD
  const taken = bookings
    .filter((b) => b.roomId === room.id && ACTIVE.includes(b.status) && (!date || b.startTime.startsWith(date)))
    .map((b) => ({ startTime: b.startTime, endTime: b.endTime }));
  res.json({ roomId: room.id, date: date || null, taken });
});

router.post(ROOMS, authenticate, authorize(...STAFF), (req, res) => {
  const { name, building, floor = 1, capacity, features = [] } = req.body || {};
  if (!name || !building || !(capacity > 0)) return fail(res, 422, 'name, building, capacity>0 required');
  const room = { id: id('r'), name, building, floor, capacity, features, isActive: true, createdAt: now(), updatedAt: now() };
  rooms.push(room);
  cache.delPrefix('rooms:'); // invalidate on write
  events.roomChanged('created', room);
  res.status(201).location(`/api/v1/resources/${room.id}`).json(room);
});

router.put(ROOM, authenticate, authorize(...STAFF), (req, res) => {
  const room = findRoom(req.params.id);
  if (!room) return fail(res, 404, 'Room not found');
  const { name, building, floor, capacity, features, isActive } = req.body || {};
  if (!name || !building || !(capacity > 0)) return fail(res, 422, 'name, building, capacity>0 required');
  Object.assign(room, { name, building, floor: floor ?? room.floor, capacity, features: features || [], isActive: isActive ?? true, updatedAt: now() });
  cache.delPrefix('rooms:');
  events.roomChanged('updated', room);
  res.json(room);
});

router.patch(ROOM, authenticate, authorize(...STAFF), (req, res) => {
  const room = findRoom(req.params.id);
  if (!room) return fail(res, 404, 'Room not found');
  ['name', 'building', 'floor', 'capacity', 'features', 'isActive'].forEach((k) => {
    if (req.body[k] !== undefined) room[k] = req.body[k];
  });
  room.updatedAt = now();
  cache.delPrefix('rooms:');
  events.roomChanged('updated', room);
  res.json(room);
});

router.delete(ROOM, authenticate, authorize(...STAFF), (req, res) => {
  const idx = rooms.findIndex((r) => r.id === req.params.id);
  if (idx === -1) return fail(res, 404, 'Room not found');
  if (bookings.some((b) => b.roomId === req.params.id && ACTIVE.includes(b.status)))
    return fail(res, 409, 'Room has active bookings');
  const [room] = rooms.splice(idx, 1);
  cache.delPrefix('rooms:');
  events.roomChanged('deleted', room);
  res.status(204).end();
});

// Nested URI: staff list the bookings of one room
router.get(['/resources/:id/bookings', '/rooms/:id/bookings'], authenticate, authorize(...STAFF), (req, res) => {
  if (!findRoom(req.params.id)) return fail(res, 404, 'Room not found');
  let list = bookings.filter((b) => b.roomId === req.params.id);
  if (req.query.status) list = list.filter((b) => b.status === req.query.status);
  res.json({ data: newestFirst(list), count: list.length });
});

/* ---------------- BOOKINGS (Resource B) ---------------- */
router.post('/bookings', authenticate, authorize('student'), (req, res) => {
  const { startTime, endTime, purpose = '' } = req.body || {};
  const roomId = req.body?.roomId || req.body?.resourceId;
  if (!roomId) return fail(res, 422, 'Validation failed', { errors: { roomId: 'roomId is required' } });
  const room = findRoom(roomId);
  if (!room) return fail(res, 404, 'Room not found');
  if (!room.isActive) return fail(res, 422, `${room.name} is closed for maintenance`);

  const s = new Date(startTime), e = new Date(endTime);
  if (isNaN(s) || isNaN(e) || s >= e) return fail(res, 422, 'Valid startTime < endTime required (ISO 8601)');
  if (s < new Date()) return fail(res, 422, 'startTime must be in the future');

  // 409 conflict rule (Variant 2): slot overlaps another pending/confirmed booking of the same room
  const clash = bookings.find((b) => b.roomId === roomId && ACTIVE.includes(b.status) &&
    overlaps(s, e, new Date(b.startTime), new Date(b.endTime)));
  if (clash) {
    req.log?.warn({ roomId, clashWith: clash.id }, 'booking rejected: time slot overlaps');
    return fail(res, 409,
      `Time slot overlaps: ${room.name} is already booked on ${clash.startTime.slice(0, 10)} from ${hhmm(clash.startTime)} to ${hhmm(clash.endTime)}.`,
      { conflictWith: { bookingId: clash.id, startTime: clash.startTime, endTime: clash.endTime } });
  }

  const booking = {
    id: id('b'), roomId, roomName: room.name, studentId: req.user.sub, studentName: req.user.name, username: req.user.username,
    startTime: s.toISOString(), endTime: e.toISOString(), purpose, status: 'pending', createdAt: now(), updatedAt: now(),
  };
  bookings.push(booking);
  events.bookingCreated(booking);
  events.slotTaken(booking);
  req.log?.info({ bookingId: booking.id, roomId }, 'booking created');
  res.status(201).location(`/api/v1/bookings/${booking.id}`).json(booking);
});

// Student: only their own bookings (/mine = Lab Final, /me = midterm)
router.get(['/bookings/mine', '/bookings/me'], authenticate, authorize('student'), (req, res) => {
  const list = bookings.filter((b) => b.studentId === req.user.sub);
  res.json({ data: newestFirst(list), count: list.length });
});

// Staff/admin: all bookings (filters: status, roomId)
router.get('/bookings', authenticate, authorize(...STAFF), (req, res) => {
  let list = bookings;
  if (req.query.status) list = list.filter((b) => b.status === req.query.status);
  if (req.query.roomId) list = list.filter((b) => b.roomId === req.query.roomId);
  res.json({ data: newestFirst(list), count: list.length });
});

router.get('/bookings/:id', authenticate, (req, res) => {
  const b = bookings.find((x) => x.id === req.params.id);
  if (!b) return fail(res, 404, 'Booking not found');
  if (req.user.role === 'student' && b.studentId !== req.user.sub)
    return fail(res, 404, 'Booking not found'); // hide others' bookings
  res.json(b);
});

// Status change (forward-only): staff -> confirmed/completed/cancelled ; student -> cancelled (own only)
router.patch('/bookings/:id/status', authenticate, (req, res) => {
  const b = bookings.find((x) => x.id === req.params.id);
  const { status } = req.body || {};
  if (!b) return fail(res, 404, 'Booking not found');
  if (req.user.role === 'student') {
    if (b.studentId !== req.user.sub) return fail(res, 404, 'Booking not found');
    if (status !== 'cancelled') return fail(res, 403, 'Students can only cancel');
  }
  if (!TRANSITIONS[b.status]?.includes(status))
    return fail(res, 422, `Illegal transition ${b.status} -> ${status}`, { allowed: TRANSITIONS[b.status] });

  const from = b.status;
  b.status = status;
  b.updatedAt = now();
  events.bookingUpdated(b, from);
  if (status === 'cancelled') events.slotReleased(b);
  req.log?.info({ bookingId: b.id, from, to: status }, 'booking status changed');
  res.json(b);
});

module.exports = router;
