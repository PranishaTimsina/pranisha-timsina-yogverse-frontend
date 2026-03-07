const socket = io('http://localhost:3000');

document.addEventListener('DOMContentLoaded', () => {
    checkAuth();
    const userId = localStorage.getItem('userId');
    if (userId) socket.emit('join', userId);

    loadUsers();

    const chatForm = document.getElementById('chatForm');
    if (chatForm) {
        chatForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const receiverId = localStorage.getItem('currentReceiverId');
            const message = document.getElementById('message').value;
            if (receiverId) {
                sendMessage(receiverId, message);
                document.getElementById('message').value = '';
            } else {
                alert('Select a user to chat with');
            }
        });
    }
});

socket.on('receiveMessage', (data) => {
    appendMessage(data.senderId, data.message);
});

async function loadUsers() {
    try {
        const users = await apiFetch('/api/users');
        const container = document.getElementById('usersList');
        container.innerHTML = '';
        users.forEach(user => {
            const div = document.createElement('div');
            div.className = 'user-card';
            div.textContent = user.name;
            div.onclick = () => selectUser(user.id, user.name);
            container.appendChild(div);
        });
    } catch (err) {
        alert('Error loading users');
    }
}

function selectUser(id, name) {
    localStorage.setItem('currentReceiverId', id);
    document.getElementById('chatHeader').textContent = `Chat with ${name}`;
    loadMessages(id);
}

async function loadMessages(receiverId) {
    try {
        const messages = await apiFetch(`/api/chat/${receiverId}`);
        const container = document.getElementById('chat-messages');
        container.innerHTML = '';
        messages.forEach(msg => {
            appendMessage(msg.sender_id, msg.message);
        });
    } catch (err) {
        alert('Error loading messages');
    }
}

function sendMessage(receiverId, message) {
    const senderId = localStorage.getItem('userId');
    socket.emit('sendMessage', { senderId, receiverId, message });
    appendMessage('You', message);
}

function appendMessage(sender, message) {
    const container = document.getElementById('chat-messages');
    const div = document.createElement('div');
    div.textContent = `${sender}: ${message}`;
    container.appendChild(div);
    container.scrollTop = container.scrollHeight;
}