function getToken() {
    return localStorage.getItem('token');
}

async function apiFetch(url, method = 'GET', body = null) {
    const token = getToken();
    const headers = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const options = { method, headers };

    if (body) {
        if (body instanceof FormData) {
            options.body = body;
        } else {
            headers['Content-Type'] = 'application/json';
            options.body = JSON.stringify(body);
        }
    }

    const res = await fetch(`http://localhost:3000${url}`, options);
    if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.msg || 'API error');
    }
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

// Custom Alert System
function customAlert(message, type = 'info') {
    let container = document.getElementById('custom-alert-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'custom-alert-container';
        container.className = 'custom-alert-container';
        document.body.appendChild(container);
    }

    const alertBox = document.createElement('div');
    alertBox.className = `custom-alert alert-${type}`;

    let iconClass = 'fas fa-info-circle';
    if (type === 'success') iconClass = 'fas fa-check-circle';
    else if (type === 'error') iconClass = 'fas fa-exclamation-circle';
    else if (type === 'warning') iconClass = 'fas fa-exclamation-triangle';

    alertBox.innerHTML = `
        <i class="${iconClass}"></i>
        <div class="custom-alert-message">${message}</div>
        <i class="fas fa-times custom-alert-close" onclick="this.parentElement.classList.add('fade-out'); setTimeout(() => this.parentElement.remove(), 300)"></i>
    `;

    container.appendChild(alertBox);

    // Auto dismiss after 4 seconds
    setTimeout(() => {
        if (alertBox.parentElement) {
            alertBox.classList.add('fade-out');
            setTimeout(() => {
                if (alertBox.parentElement) alertBox.remove();
            }, 300);
        }
    }, 4000);
}

// Override native window.alert to use our customAlert, trying to guess the type by content
window.originalAlert = window.alert;
window.alert = function(message) {
    const msgStr = String(message).toLowerCase();
    let type = 'info';
    
    if (msgStr.includes('success') || msgStr.includes('booked') || msgStr.includes('completed') || msgStr.includes('approved')) {
        type = 'success';
    } else if (msgStr.includes('error') || msgStr.includes('fail') || msgStr.includes('invalid') || msgStr.includes('denied') || msgStr.includes('missing')) {
        type = 'error';
    } else if (msgStr.includes('warning') || msgStr.includes('already')) {
        type = 'warning';
    }
    
    customAlert(message, type);
};

// Global Password Visibility Toggle
document.addEventListener('DOMContentLoaded', () => {
    const passwordInputs = document.querySelectorAll('input[type="password"]');
    passwordInputs.forEach(input => {
        // Create a wrapper div to handle positioning
        const wrapper = document.createElement('div');
        wrapper.style.position = 'relative';
        wrapper.style.width = '100%';
        wrapper.style.display = 'flex';
        wrapper.style.alignItems = 'center';
        
        // Insert wrapper before input, then move input inside wrapper
        input.parentNode.insertBefore(wrapper, input);
        wrapper.appendChild(input);

        // Add padding right to input so text doesn't hide behind icon
        input.style.paddingRight = '3rem';

        // Create the eye icon
        const eyeIcon = document.createElement('i');
        eyeIcon.className = 'fas fa-eye';
        eyeIcon.style.position = 'absolute';
        eyeIcon.style.right = '1rem';
        eyeIcon.style.cursor = 'pointer';
        eyeIcon.style.color = '#b39ddb';
        eyeIcon.style.zIndex = '10';

        // Add toggle functionality
        eyeIcon.addEventListener('click', () => {
            if (input.type === 'password') {
                input.type = 'text';
                eyeIcon.classList.remove('fa-eye');
                eyeIcon.classList.add('fa-eye-slash');
            } else {
                input.type = 'password';
                eyeIcon.classList.remove('fa-eye-slash');
                eyeIcon.classList.add('fa-eye');
            }
        });

        // Hover effect
        eyeIcon.addEventListener('mouseenter', () => eyeIcon.style.color = '#d7bdf5');
        eyeIcon.addEventListener('mouseleave', () => eyeIcon.style.color = '#b39ddb');

        wrapper.appendChild(eyeIcon);
    });
});