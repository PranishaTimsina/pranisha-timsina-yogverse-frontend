document.addEventListener('DOMContentLoaded', () => {
    checkAuth();
    loadProfile();

    document.getElementById('backToDashboardBtn').addEventListener('click', (e) => {
        e.preventDefault();
        const role = localStorage.getItem('role');
        if (role === 'admin') window.location.href = 'admin-dashboard.html';
        else if (role === 'instructor') window.location.href = 'instructor-dashboard.html';
        else if (role === 'student') window.location.href = 'student-dashboard.html';
        else window.location.href = 'index.html';
    });

    document.getElementById('profileForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('name').value;
        const phone_number = document.getElementById('phone_number').value;
        const address = document.getElementById('address').value;
        const photoFile = document.getElementById('photo').files[0];

        const formData = new FormData();
        formData.append('name', name);
        formData.append('phone_number', phone_number);
        formData.append('address', address);
        if (photoFile) {
            formData.append('photo', photoFile);
        }

        try {
            const res = await apiFetch('/api/profile', 'PUT', formData);
            alert('Profile updated successfully!');
            document.getElementById('photo').value = ''; // clear input
            updateUI(res);
        } catch (err) {
            alert('Failed to update profile: ' + err.message);
        }
    });

    document.getElementById('passwordForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const oldPassword = document.getElementById('oldPassword').value;
        const newPassword = document.getElementById('newPassword').value;
        const confirmNewPassword = document.getElementById('confirmNewPassword').value;

        if (newPassword !== confirmNewPassword) {
            alert('New passwords do not match');
            return;
        }

        try {
            await apiFetch('/api/profile/password', 'PUT', { oldPassword, newPassword });
            alert('Password updated successfully!');
            document.getElementById('passwordForm').reset();
        } catch (err) {
            alert('Failed to update password: ' + err.message);
        }
    });
});

async function loadProfile() {
    try {
        const profile = await apiFetch('/api/profile');
        updateUI(profile);
    } catch (err) {
        console.error('Failed to load profile', err);
        alert('Could not load profile data');
    }
}

function updateUI(profile) {
    document.getElementById('displayName').textContent = profile.name || 'Anonymous User';
    document.getElementById('displayEmail').textContent = profile.email;
    document.getElementById('displayRole').textContent = (profile.role || 'user').toUpperCase();

    document.getElementById('name').value = profile.name || '';
    document.getElementById('phone_number').value = profile.phone_number || '';
    document.getElementById('address').value = profile.address || '';

    const imgEl = document.getElementById('profileImage');
    const initEl = document.getElementById('profileInitials');

    if (profile.photo) {
        imgEl.src = `/uploads/${profile.photo}`;
        imgEl.style.display = 'block';
        initEl.style.display = 'none';
    } else {
        imgEl.style.display = 'none';
        initEl.style.display = 'flex';
        initEl.textContent = (profile.name || 'U').charAt(0).toUpperCase();
    }
}
