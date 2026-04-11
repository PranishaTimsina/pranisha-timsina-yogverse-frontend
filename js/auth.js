document.addEventListener('DOMContentLoaded', () => {
    const setLoading = (button, isLoading, text = '') => {
        if (isLoading) {
            button.disabled = true;
            button.innerHTML = `<i class="fas fa-spinner fa-spin"></i> ${text}`;
        } else {
            button.disabled = false;
            button.innerHTML = text || button.dataset.originalText;
        }
    };

    const registerForm = document.getElementById('registerForm');
    const roleSelect = document.getElementById('role');
    const cvGroup = document.getElementById('cvGroup');
    const cvInput = document.getElementById('cv');

    if (roleSelect && cvGroup) {
        roleSelect.addEventListener('change', (e) => {
            if (e.target.value === 'instructor') {
                cvGroup.style.display = 'block';
                cvInput.required = true;
            } else {
                cvGroup.style.display = 'none';
                cvInput.required = false;
                cvInput.value = ''; // clear any selected file
            }
        });
    }

    if (registerForm) {
        const registerBtn = registerForm.querySelector('button[type="submit"]');
        registerBtn.dataset.originalText = registerBtn.innerHTML;

        registerForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const email = document.getElementById('email').value.trim();
            const password = document.getElementById('password').value;
            const role = document.getElementById('role').value;
            const name = document.getElementById('name').value.trim();

            if (!email || !password || !role) {
                alert('Please fill all required fields');
                return;
            }

            const formData = new FormData();
            formData.append('email', email);
            formData.append('password', password);
            formData.append('role', role);
            formData.append('name', name);

            if (role === 'instructor') {
                const cvFile = document.getElementById('cv').files[0];
                if (!cvFile) {
                    alert('Please upload your CV');
                    return;
                }
                formData.append('cv', cvFile);
            }

            setLoading(registerBtn, true, 'Registering...');

            try {
                const data = await apiFetch('/api/auth/register', 'POST', formData);
                
                if (data.status === 'pending') {
                    alert('Registration successful! Since you are an instructor, your account is pending admin approval. You cannot log in until approved.');
                    // Switch back to login tab or clear form
                    registerForm.reset();
                    document.querySelector('.auth-tabs button[data-tab="login"]').click();
                    return;
                }

                localStorage.setItem('token', data.token);
                localStorage.setItem('role', data.role);
                localStorage.setItem('userId', data.id);
                redirectBasedOnRole(data.role);
            } catch (err) {
                console.error('Register error:', err);
                alert('Registration failed: ' + (err.message || 'Server error'));
            } finally {
                setLoading(registerBtn, false);
            }
        });
    }

    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        const loginBtn = loginForm.querySelector('button[type="submit"]');
        loginBtn.dataset.originalText = loginBtn.innerHTML;

        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const email = document.getElementById('loginEmail').value.trim();
            const password = document.getElementById('loginPassword').value;

            if (!email || !password) {
                alert('Please enter email and password');
                return;
            }

            setLoading(loginBtn, true, 'Logging in...');

            try {
                const data = await apiFetch('/api/auth/login', 'POST', { email, password });
                localStorage.setItem('token', data.token);
                localStorage.setItem('role', data.role);
                localStorage.setItem('userId', data.id);
                redirectBasedOnRole(data.role);
            } catch (err) {
                console.error('Login error:', err);
                alert('Login failed: ' + (err.message || 'Invalid credentials or server error'));
            } finally {
                setLoading(loginBtn, false);
            }
        });
    }

    function redirectBasedOnRole(role) {
        if (role === 'admin') {
            window.location.href = 'admin-dashboard.html';
        } else if (role === 'instructor') {
            window.location.href = 'instructor-dashboard.html';
        } else if (role === 'student') {
            window.location.href = 'student-dashboard.html';
        } else {
            alert('Unknown role. Contact support.');
            window.location.href = 'index.html';
        }
    }

    const currentPath = window.location.pathname;
    if (localStorage.getItem('token') && (currentPath.endsWith('auth.html') || currentPath === '/' || currentPath.endsWith('index.html'))) {
        const role = localStorage.getItem('role');
        if (role) redirectBasedOnRole(role);
    }
});