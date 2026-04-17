const socket = io();

const loginScreen = document.getElementById('login-screen');
const chatScreen = document.getElementById('chat-screen');
const usernameInput = document.getElementById('username-input');
const joinBtn = document.getElementById('join-btn');
const messagesEl = document.getElementById('messages');
const messageForm = document.getElementById('message-form');
const messageInput = document.getElementById('message-input');
const userCountEl = document.getElementById('user-count');

let myUsername = '';
let mySocketId = '';

socket.on('connect', () => { mySocketId = socket.id; });

function join() {
  const username = usernameInput.value.trim();
  if (!username) return;
  myUsername = username;
  socket.emit('join', username);
  loginScreen.classList.add('hidden');
  chatScreen.classList.remove('hidden');
  messageInput.focus();
}

joinBtn.addEventListener('click', join);
usernameInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') join(); });

messageForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const text = messageInput.value.trim();
  if (!text) return;
  socket.emit('message', text);
  messageInput.value = '';
});

socket.on('message', ({ id, senderId, username, text, timestamp }) => {
  const isMine = username === myUsername && senderId === mySocketId;
  const div = document.createElement('div');
  div.className = `msg ${isMine ? 'mine' : 'theirs'}`;
  div.dataset.msgId = id;

  const status = isMine
    ? `<span class="read-status" data-id="${id}">&#10003;</span>`
    : '';

  div.innerHTML = `
    <div class="meta">${isMine ? `${timestamp}${status}` : `${username} · ${timestamp}`}</div>
    <div class="text">${escapeHtml(text)}</div>
  `;
  messagesEl.appendChild(div);
  messagesEl.scrollTop = messagesEl.scrollHeight;

  // Acknowledge reading messages from others
  if (!isMine) {
    socket.emit('read_ack', id);
  }
});

socket.on('message_read', ({ messageId, readCount }) => {
  const statusEl = document.querySelector(`.read-status[data-id="${messageId}"]`);
  if (!statusEl) return;
  if (readCount > 0) {
    statusEl.innerHTML = '&#10003;&#10003;';
    statusEl.classList.add('read');
  }
});

socket.on('system', (msg) => {
  const div = document.createElement('div');
  div.className = 'system-msg';
  div.textContent = msg;
  messagesEl.appendChild(div);
  messagesEl.scrollTop = messagesEl.scrollHeight;
});

socket.on('user_count', (count) => {
  userCountEl.textContent = `${count} online`;
});

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
