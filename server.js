const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static('public'));

const PORT = process.env.PORT || 3000;

// Example topics/words pairs. Expand or load from file/db.
const TOPIC_WORDS = [
  { topic: "Fruit", word: "Banana" },
  { topic: "Animal", word: "Elephant" },
  { topic: "Tool", word: "Hammer" },
  { topic: "Sport", word: "Soccer" },
  { topic: "Weather", word: "Rain" }
];

let players = {}; // socketId -> { name, socketId, isImposter, submittedWord }
let game = { inProgress: false, topic: null, word: null, imposterSocketId: null };

function broadcastPlayerList() {
  const list = Object.values(players).map(p => ({ name: p.name, submittedWord: p.submittedWord || null }));
  io.emit('player-list', list);
}

io.on('connection', (socket) => {
  console.log('connect', socket.id);

  // New player initial state
  players[socket.id] = { name: `Player-${socket.id.slice(0,4)}`, socketId: socket.id, isImposter: false, submittedWord: null };
  socket.emit('connected', { yourId: socket.id });
  broadcastPlayerList();

  socket.on('set-name', (name) => {
    if (!players[socket.id]) return;
    players[socket.id].name = String(name).slice(0,30);
    broadcastPlayerList();
  });

  socket.on('chat-message', (msg) => {
    const sender = players[socket.id];
    if (!sender) return;
    const payload = { from: sender.name, text: String(msg).slice(0,500), ts: Date.now() };
    io.emit('chat-message', payload);
  });

  socket.on('start-game', () => {
    const ids = Object.keys(players);
    if (ids.length < 2) {
      socket.emit('system-message', 'Need at least 2 players to start.');
      return;
    }

    // Reset submissions
    for (const p of Object.values(players)) {
      p.submittedWord = null;
      p.isImposter = false;
    }

    // Pick a topic/word pair and an imposter
    const pair = TOPIC_WORDS[Math.floor(Math.random() * TOPIC_WORDS.length)];
    const imposterIndex = Math.floor(Math.random() * ids.length);
    const imposterId = ids[imposterIndex];

    game.inProgress = true;
    game.topic = pair.topic;
    game.word = pair.word;
    game.imposterSocketId = imposterId;

    // Send role info: imposter only gets topic, others get topic+word
    for (const id of ids) {
      const s = io.sockets.sockets.get(id);
      if (!s) continue;
      const isImposter = (id === imposterId);
      players[id].isImposter = isImposter;
      const payload = {
        topic: pair.topic,
        role: isImposter ? 'IMPOSTER' : 'NORMAL',
        word: isImposter ? null : pair.word
      };
      s.emit('game-start', payload);
    }

    io.emit('system-message', `Game started! Topic: ${pair.topic}`);
    broadcastPlayerList();
  });

  socket.on('submit-word', (word) => {
    if (!game.inProgress) { socket.emit('system-message', 'No game in progress.'); return; }
    const p = players[socket.id];
    if (!p) return;
    p.submittedWord = String(word).trim().slice(0,50);
    // Broadcast who submitted what (everyone sees)
    io.emit('player-submission', { name: p.name, word: p.submittedWord });
    broadcastPlayerList();
  });

  // Optional: reveal result (simple): reveal real word and imposter
  socket.on('reveal', () => {
    if (!game.inProgress) { socket.emit('system-message', 'No game in progress.'); return; }
    // Broadcast reveal
    const real = { topic: game.topic, word: game.word, imposter: players[game.imposterSocketId]?.name || null };
    io.emit('reveal', real);

    // reset game
    game = { inProgress: false, topic: null, word: null, imposterSocketId: null };
    for (const p of Object.values(players)) {
      p.isImposter = false;
      p.submittedWord = null;
    }
    broadcastPlayerList();
  });

  socket.on('disconnect', () => {
    console.log('disconnect', socket.id);
    delete players[socket.id];

    // If imposter left and game in progress, end game
    if (game.inProgress && game.imposterSocketId === socket.id) {
      io.emit('system-message', 'Imposter left — game ended.');
      game = { inProgress: false, topic: null, word: null, imposterSocketId: null };
      for (const p of Object.values(players)) { p.isImposter = false; p.submittedWord = null; }
    }
    broadcastPlayerList();
  });
});

server.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});