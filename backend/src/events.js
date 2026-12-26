// Real-time event catalogue (Socket.IO)
// Socket rooms:  user:<id>  (private, per student)   staff  (staff + admin)   broadcast = everyone
const { verify } = require('./auth');
let io = null;

function init(server) {
  const { Server } = require('socket.io');
  io = new Server(server, { cors: { origin: '*' } });

  // JWT on handshake: io(url, { auth: { token } })
  io.use((socket, next) => {
    try { socket.user = verify(socket.handshake.auth?.token); next(); }
    catch { next(new Error('unauthorized')); }
  });

  io.on('connection', (socket) => {
    socket.join(`user:${socket.user.sub}`);
    if (['staff', 'admin'].includes(socket.user.role)) socket.join('staff');
  });
  return io;
}

const pub = (b) => ({ bookingId: b.id, roomId: b.roomId, startTime: b.startTime, endTime: b.endTime });

module.exports = {
  init,
  // Everyone: availability changes
  slotTaken: (b) => io?.emit('slot:taken', pub(b)),
  slotReleased: (b) => io?.emit('slot:released', pub(b)),
  roomChanged: (action, room) => io?.emit('room:changed', { action, room }),
  // Staff only: new booking to review
  bookingCreated: (b) => io?.to('staff').emit('booking:created', b),
  // Owner student + staff: status updates
  bookingUpdated: (b, from) => {
    const payload = { bookingId: b.id, roomId: b.roomId, from, to: b.status, updatedAt: b.updatedAt };
    io?.to(`user:${b.studentId}`).to('staff').emit('booking:updated', payload);
  },
};
