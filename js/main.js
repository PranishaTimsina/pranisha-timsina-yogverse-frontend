function getToken() {
    return localStorage.getItem('token');
}

async function apiFetch(url, method = 'GET', body = null) {
    const token = getToken();
    const headers = {
        'Content-Type': 'application/json',
    };
    if (token) headers['Authorization'] = `Bearer ${token}`;
    const options = { method, headers };
    if (body) options.body = JSON.stringify(body);
    const res = await fetch(`http://localhost:3000${url}`, options);
    if (!res.ok) throw new Error('API error');
    return res.json();
}

function checkAuth() {
    if (!getToken()) {
        window.location.href = 'index.html';
    }
}

function checkRole() {
    const role = localStorage.getItem('role');
    if (role === 'student') window.location.href = 'student-dashboard.html';
    else if (role === 'instructor') window.location.href = 'instructor-dashboard.html';
}

function logout() {
    localStorage.clear();
    window.location.href = 'index.html';
}