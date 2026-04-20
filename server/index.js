require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const mongoose = require('mongoose');
const cors = require('cors');

const authRoutes = require('./routes/auth');
const messageRoutes = require('./routes/messages');
const { authenticateSocket } = require('./middleware/auth');
const Message = require('./models/Message');
const User = require('./models/User');

const app = express();
const server = http.createServer(app);

// CLIENT_URL must be set via the volt-chat-config ConfigMap in Kubernetes.
// Default falls back to the in-cluster frontend service DNS name.
const CLIENT_URL = process.env.CLIENT_URL || 'http://frontend-service';

app.use(cors({ origin: CLIENT_URL, credentials: true }));
app.use(express.json({ limit: '10mb' }));

const io = new Server(server, {
  cors: { origin: CLIENT_URL, credentials: true },
  pingTimeout: 60000,
  pingInterval: 25000,
});

io.use(authenticateSocket);

// Track room members
const roomUsers = new Map(); // room -> Set<userId>

io.on('connection', async (socket) => {
  const user = socket.user;
  console.log(`[+] ${user.username} connected (${socket.id})`);

  await User.findByIdAndUpdate(user._id, { isOnline: true });

  const broadcastOnline = async () => {
    const online = await User.find({ isOnline: true }).select('-password');
    io.emit('users:online', online);
  };
  await broadcastOnline();

  socket.on('room:join', async ({ room = 'general' }) => {
    socket.join(room);
    if (!roomUsers.has(room)) roomUsers.set(room, new Set());
    roomUsers.get(room).add(user._id.toString());
    io.to(room).emit('room:members', { room, count: roomUsers.get(room).size });

    const msg = await Message.create({
      content: `${user.username} joined the room`,
      sender: user._id, room, type: 'system',
    });
    io.to(room).emit('message:new', await msg.populate('sender', 'username avatar'));
  });

  socket.on('room:leave', async ({ room }) => {
    socket.leave(room);
    if (roomUsers.has(room)) {
      roomUsers.get(room).delete(user._id.toString());
      io.to(room).emit('room:members', { room, count: roomUsers.get(room).size });
    }
    const msg = await Message.create({
      content: `${user.username} left the room`,
      sender: user._id, room, type: 'system',
    });
    io.to(room).emit('message:new', await msg.populate('sender', 'username avatar'));
  });

  socket.on('message:send', async ({ content, room = 'general' }) => {
    if (!content || !content.trim()) return;
    try {
      const msg = await Message.create({
        content: content.trim(), sender: user._id, room, type: 'text',
      });
      io.to(room).emit('message:new', await msg.populate('sender', 'username avatar'));
    } catch (err) {
      socket.emit('error', { message: 'Failed to send message' });
    }
  });

  socket.on('typing:start', ({ room }) => {
    socket.to(room).emit('typing:update', { userId: user._id, username: user.username, isTyping: true });
  });

  socket.on('typing:stop', ({ room }) => {
    socket.to(room).emit('typing:update', { userId: user._id, username: user.username, isTyping: false });
  });

  socket.on('message:react', async ({ messageId, emoji }) => {
    try {
      const msg = await Message.findById(messageId);
      if (!msg) return;
      const idx = msg.reactions.findIndex(r => r.emoji === emoji);
      if (idx > -1) {
        const ui = msg.reactions[idx].users.indexOf(user._id);
        if (ui > -1) msg.reactions[idx].users.splice(ui, 1);
        else msg.reactions[idx].users.push(user._id);
        if (msg.reactions[idx].users.length === 0) msg.reactions.splice(idx, 1);
      } else {
        msg.reactions.push({ emoji, users: [user._id] });
      }
      await msg.save();
      io.to(msg.room).emit('message:updated', await msg.populate('sender', 'username avatar'));
    } catch (err) {
      console.error('React error:', err);
    }
  });

  socket.on('disconnect', async () => {
    console.log(`[-] ${user.username} disconnected`);
    await User.findByIdAndUpdate(user._id, { isOnline: false, lastSeen: new Date() });
    roomUsers.forEach(users => users.delete(user._id.toString()));
    await broadcastOnline();
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/messages', messageRoutes);

app.get('/health', (req, res) => res.json({
  status: 'ok',
  uptime: process.uptime(),
  mongo: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
}));

app.use((req, res) => res.status(404).json({ message: 'Not found' }));
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: 'Internal server error' });
});

const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGODB_URI || 'mongodb://mongodb-service:27017/chatapp';

mongoose.connect(MONGO_URI)
  .then(() => {
    console.log('MongoDB connected');
    server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  })
  .catch(err => {
    console.error('MongoDB connection failed:', err.message);
    process.exit(1);
  });

process.on('SIGTERM', async () => {
  await User.updateMany({}, { isOnline: false });
  server.close(() => mongoose.connection.close(false, () => process.exit(0)));
});
