// In-memory data store (stands in for MongoDB/PostgreSQL in the lab).
// Collections: users, rooms (resource A = Study Room), bookings (resource B = Booking)
//
// Lab Final changes: users now have a `username` (the exam test users student1 / staff1,
// password pass1234). The midterm e-mail logins still work. Rooms gained `floor`, and
// there are more of them so the frontend's pagination has something to page through.
const crypto = require('crypto');

const hash = (pw) => crypto.scryptSync(pw, 'cui-salt', 32).toString('hex');
const id = (prefix) => `${prefix}_${crypto.randomBytes(4).toString('hex')}`;
const now = () => new Date().toISOString();

const users = [
  // Lab Final test users
  { id: 'u_student1', username: 'student1', name: 'Student One', email: 'student1@cui.edu.pk', passwordHash: hash('pass1234'), role: 'student' },
  { id: 'u_student2', username: 'student2', name: 'Student Two', email: 'student2@cui.edu.pk', passwordHash: hash('pass1234'), role: 'student' },
  { id: 'u_staff1', username: 'staff1', name: 'Staff One', email: 'staff1@cui.edu.pk', passwordHash: hash('pass1234'), role: 'staff' },
  // Midterm seed users (unchanged)
  { id: 'u_admin', username: 'admin', name: 'Admin', email: 'admin@cui.edu.pk', passwordHash: hash('admin123'), role: 'admin' },
  { id: 'u_staff', username: 'staff', name: 'Staff (midterm)', email: 'staff@cui.edu.pk', passwordHash: hash('staff123'), role: 'staff' },
  { id: 'u_s1', username: 'fa23-bcs-006', name: 'Student 006', email: 'fa23-bcs-006@cui.edu.pk', passwordHash: hash('student123'), role: 'student' },
  { id: 'u_s2', username: 'fa23-bcs-109', name: 'Student 109', email: 'fa23-bcs-109@cui.edu.pk', passwordHash: hash('student123'), role: 'student' },
];

const t = now();
const room = (rid, name, building, floor, capacity, features, isActive = true) =>
  ({ id: rid, name, building, floor, capacity, features, isActive, createdAt: t, updatedAt: t });

const rooms = [
  // Midterm rooms
  room('r_101', 'Study Room 101', 'Library', 1, 6, ['whiteboard']),
  room('r_102', 'Study Room 102', 'Library', 1, 4, ['screen']),
  room('r_201', 'Discussion Room 201', 'CS Block', 2, 10, ['projector', 'whiteboard']),
  // Added for the Lab Final
  room('r_103', 'Study Room 103', 'Library', 1, 4, ['whiteboard', 'power sockets']),
  room('r_104', 'Study Room 104', 'Library', 1, 8, ['screen', 'whiteboard'], false), // maintenance
  room('r_202', 'Discussion Room 202', 'CS Block', 2, 8, ['projector']),
  room('r_203', 'Study Room 203', 'CS Block', 2, 4, ['whiteboard']),
  room('r_301', 'Seminar Room 301', 'Academic Block 2', 3, 12, ['projector', 'smart board']),
  room('r_302', 'Study Room 302', 'Academic Block 2', 3, 6, ['screen']),
  room('r_303', 'Study Room 303', 'Academic Block 2', 3, 4, ['whiteboard'], false), // maintenance
  room('r_401', 'Group Room 401', 'Student Centre', 1, 10, ['screen', 'whiteboard']),
  room('r_402', 'Quiet Room 402', 'Student Centre', 1, 2, ['power sockets']),
  room('r_403', 'Group Room 403', 'Student Centre', 2, 8, ['projector', 'whiteboard']),
  room('r_404', 'Study Room 404', 'Student Centre', 2, 6, ['whiteboard', 'screen']),
];

const bookings = [
  {
    id: 'b_seed1', roomId: 'r_101', roomName: 'Study Room 101', studentId: 'u_student1', studentName: 'Student One',
    username: 'student1', startTime: '2027-01-15T10:00:00.000Z', endTime: '2027-01-15T12:00:00.000Z',
    purpose: 'Group study', status: 'confirmed', createdAt: t, updatedAt: t,
  },
];

module.exports = { users, rooms, bookings, hash, id, now };
