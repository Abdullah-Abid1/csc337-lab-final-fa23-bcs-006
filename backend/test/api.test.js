// Supertest tests of the API (node:test). Run: npm test
process.env.LOG_LEVEL = 'silent';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const app = require('../src/app');

const login = async (username) =>
  (await request(app).post('/api/v1/auth/login').send({ username, password: 'pass1234' })).body.accessToken;

test('login returns accessToken and role; wrong password is 401', async () => {
  const ok = await request(app).post('/api/v1/auth/login').send({ username: 'staff1', password: 'pass1234' });
  assert.equal(ok.status, 200);
  assert.ok(ok.body.accessToken);
  assert.equal(ok.body.user.role, 'staff');
  const bad = await request(app).post('/api/v1/auth/login').send({ username: 'staff1', password: 'nope' });
  assert.equal(bad.status, 401);
});

test('resources are public, paginated and searchable; unknown id is 404', async () => {
  const r = await request(app).get('/api/v1/resources?page=2&limit=5');
  assert.equal(r.status, 200);
  assert.deepEqual(r.body.meta, { page: 2, limit: 5, total: 14, totalPages: 3 });
  const s = await request(app).get('/api/v1/resources?q=library');
  assert.ok(s.body.data.every((room) => room.building === 'Library'));
  assert.equal((await request(app).get('/api/v1/resources/r_999')).status, 404);
});

test('bookings/mine needs a token (401) and the student role (403)', async () => {
  assert.equal((await request(app).get('/api/v1/bookings/mine')).status, 401);
  const staff = await login('staff1');
  assert.equal((await request(app).get('/api/v1/bookings/mine').set('Authorization', `Bearer ${staff}`)).status, 403);
  const student = await login('student1');
  assert.equal((await request(app).get('/api/v1/bookings/mine').set('Authorization', `Bearer ${student}`)).status, 200);
});

test('create booking: 201, overlapping slot 409, invalid 422', async () => {
  const token = await login('student1');
  const post = (body) => request(app).post('/api/v1/bookings').set('Authorization', `Bearer ${token}`).send(body);
  const created = await post({ roomId: 'r_202', startTime: '2027-05-01T09:00:00.000Z', endTime: '2027-05-01T10:00:00.000Z' });
  assert.equal(created.status, 201);
  assert.equal(created.body.status, 'pending');
  const clash = await post({ roomId: 'r_202', startTime: '2027-05-01T09:30:00.000Z', endTime: '2027-05-01T11:00:00.000Z' });
  assert.equal(clash.status, 409);
  assert.match(clash.body.message, /Time slot overlaps/);
  const invalid = await post({ roomId: 'r_202', startTime: '2027-05-01T11:00:00.000Z', endTime: '2027-05-01T10:00:00.000Z' });
  assert.equal(invalid.status, 422);
});

test('status is forward-only and staff-only to confirm', async () => {
  const student = await login('student2');
  const b = await request(app).post('/api/v1/bookings').set('Authorization', `Bearer ${student}`)
    .send({ roomId: 'r_301', startTime: '2027-06-01T09:00:00.000Z', endTime: '2027-06-01T10:00:00.000Z' });
  const staff = await login('staff1');
  const patch = (token, status) =>
    request(app).patch(`/api/v1/bookings/${b.body.id}/status`).set('Authorization', `Bearer ${token}`).send({ status });
  assert.equal((await patch(student, 'confirmed')).status, 403);
  assert.equal((await patch(staff, 'confirmed')).status, 200);
  assert.equal((await patch(staff, 'pending')).status, 422);
});
