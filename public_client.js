const socket = io();

// UI elements
const nameInput = document.getElementById('nameInput');
const setNameBtn = document.getElementById('setNameBtn');
const startBtn = document.getElementById('startBtn');
const revealBtn = document.getElementById('revealBtn');
const topicEl = document.getElementById('topic');
const roleEl = document.getElementById('role');
const wordEl = document.getElementById('word');
const wordLine = document.getElementById('wordLine');

const submitInput = document.getElementById('submitInput');
const submitBtn = document.getElementById('submitBtn');

const chatWindow = document.getElementById('chatWindow');
const chatInput = document.getElementById('chatInput');
const chatBtn = document.getElementById('chatBtn');

const playersList = document.getElementById('playersList');
const subsList = document.getElementById('subsList');
const systemMessages = document.getElementById('systemMessages');

let myId = null;

// Helpers
function addChat(msg) {
  const e = document.createElement('div');
  e.textContent = `[${new Date(msg.ts || Date.now()).toLocaleTimeString()}] ${msg.from ? (msg.from + ': ') : ''}${msg.text || msg}`;
  chatWindow.appendChild(e);
  chatWindow.scrollTop = chatWindow.scrollHeight;
}

function addSystem(msg) {
  const e = document.createElement('div');
  e.textContent = msg;
  systemMessages.appendChild(e);
}

// Socket handlers
socket.on('connected', (d) => { myId = d.yourId; addSystem('Connected. Set your name to begin.'); });

socket.on('player-list', (list) => {
  playersList.innerHTML = '';
  list.forEach(p => {
    const li = document.createElement('li');
    li.textContent = p.name + (p.submittedWord ? ` — submitted: ${p.submittedWord}` : '');
    playersList.appendChild(li);
  });
});

socket.on('chat-message', (m) => addChat(m));
socket.on('system-message', (m) => addSystem(m));

socket.on('game-start', (payload) => {
  topicEl.textContent = payload.topic;
  roleEl.textContent = payload.role;
  if (payload.word) {
    wordLine.style.display = 'block';
    wordEl.textContent = payload.word;
  } else {
    wordLine.style.display = 'block';
    wordEl.textContent = '(You are the IMPOSTER — only the topic is shown)';
  }
  addSystem('Game started. Use chat and submit your word.');
});

socket.on('player-submission', (s) => {
  // Add to submissions list
  const li = document.createElement('li');
  li.textContent = `${s.name}: ${s.word}`;
  subsList.appendChild(li);
});

socket.on('reveal', (r) => {
  addSystem(`Reveal -> Topic: ${r.topic}; Word: ${r.word}; Imposter: ${r.imposter}`);
  // reset UI
  topicEl.textContent = '—';
  roleEl.textContent = '—';
  wordEl.textContent = '—';
  subsList.innerHTML = '';
});

// UI events
setNameBtn.onclick = () => {
  const n = nameInput.value.trim();
  if (!n) return;
  socket.emit('set-name', n);
  addSystem(`Name set to ${n}`);
};

chatBtn.onclick = () => {
  const t = chatInput.value.trim();
  if (!t) return;
  socket.emit('chat-message', t);
  chatInput.value = '';
};

startBtn.onclick = () => socket.emit('start-game');
revealBtn.onclick = () => socket.emit('reveal');

submitBtn.onclick = () => {
  const w = submitInput.value.trim();
  if (!w) return;
  socket.emit('submit-word', w);
  submitInput.value = '';
};