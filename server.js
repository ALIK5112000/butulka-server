const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

app.use(express.static(path.join(__dirname, 'public')));

const seats = Array(12).fill(null);

io.on('connection', (socket) => {
  socket.emit('table:state', { seats });

  socket.on('seat:take', (data) => {
    const { index, name } = data || {};
    if (index < 0 || index >= 12 || seats[index]) return;
    seats[index] = { id: socket.id, name: name || 'Oyuncu' };
    io.emit('table:state', { seats });
  });

  socket.on('spin:bottle', () => {
    const angle = Math.floor(Math.random() * 360) + 1440;
    io.emit('spin:result', { angle, by: socket.id });
  });

  socket.on('chat:msg', (text) => {
    if (typeof text !== 'string' || !text.trim()) return;
    io.emit('chat:msg', { id: socket.id, text: text.trim().slice(0, 200) });
  });

  socket.on('disconnect', () => {
    const i = seats.findIndex((s) => s && s.id === socket.id);
    if (i !== -1) {
      seats[i] = null;
      io.emit('table:state', { seats });
    }
  });
});

const PORT = process.env.PORT || 3000;
// Render-də arada çıxan 502-nin qarşısını almaq üçün
server.keepAliveTimeout = 120 * 1000;
server.headersTimeout = 121 * 1000;

server.listen(PORT, () => console.log(`Butulka sunucusu aktif: http://localhost:${PORT}`));
