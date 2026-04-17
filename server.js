const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(path.join(__dirname, 'public')));

const users = {};
// messageId -> Set of socketIds that have read it (excludes sender)
const messageReaders = {};

let messageCounter = 0;

io.on('connection', (socket) => {
  socket.on('join', (username) => {
    users[socket.id] = username;
    socket.broadcast.emit('system', `${username} joined the chat`);
    io.emit('user_count', Object.keys(users).length);
  });

  socket.on('message', (text) => {
    const username = users[socket.id] || 'Anonymous';
    const id = `${Date.now()}-${++messageCounter}`;
    messageReaders[id] = new Set();
    io.emit('message', {
      id,
      senderId: socket.id,
      username,
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    });
  });

  socket.on('read_ack', (messageId) => {
    const readers = messageReaders[messageId];
    if (!readers) return;
    readers.add(socket.id);
    io.emit('message_read', { messageId, readCount: readers.size });
  });

  socket.on('disconnect', () => {
    const username = users[socket.id];
    if (username) {
      delete users[socket.id];
      socket.broadcast.emit('system', `${username} left the chat`);
      io.emit('user_count', Object.keys(users).length);
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
