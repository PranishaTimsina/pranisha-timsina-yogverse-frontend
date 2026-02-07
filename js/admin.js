const DEFAULT_CLASS_IMAGES = {
  Yoga: '',
  Reiki: '',
  Meditation: '',
  default: ''
};

document.addEventListener('DOMContentLoaded', () => {
  checkAuth();
  if (localStorage.getItem('role') !== 'admin') {
    window.location.href = 'index.html';
    return;
  }

  document.querySelectorAll('.sidebar-link').forEach(link => {
    link.addEventListener('click', (e) => {
      if (link.getAttribute('href') === '#') e.preventDefault();

      document.querySelectorAll('.sidebar-link').forEach(l => l.classList.remove('active'));
      link.classList.add('active');

      document.querySelectorAll('.dashboard-section').forEach(sec => sec.classList.remove('active'));
      const sectionId = link.dataset.section;
      if (sectionId) document.getElementById(sectionId).classList.add('active');
    });
  });

  loadOverview();
  loadClasses();
  loadUsers();
  loadBookings();

  document.getElementById('create-class-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();

    const payload = {
      type: document.getElementById('class-type').value,
      mode: document.getElementById('class-mode').value,
      date: document.getElementById('class-date').value,
      time: document.getElementById('class-time').value,
      duration: parseInt(document.getElementById('class-duration').value),
      fee: parseFloat(document.getElementById('class-fee').value),
      max_seats: parseInt(document.getElementById('class-max-seats').value),
      video_link: document.getElementById('class-video-link')?.value.trim() || null,
      image_url: document.getElementById('class-image-url')?.value.trim() || null
    };

    try {
      const res = await fetch('/api/classes/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('token')}` },
        body: JSON.stringify(payload)
      });
      if (res.ok || res.status === 201) {
        alert('Class created successfully!');
        closeModal('create-class-modal');
        loadClasses();
      } else {
        const err = await res.json();
        alert(err.msg || 'Failed to create class');
      }
    } catch (err) {
      console.error(err);
      alert('Network error while creating class');
    }
  });

  document.getElementById('edit-class-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();

    const id = document.getElementById('edit-class-id').value;
    const payload = {
      type: document.getElementById('edit-type').value,
      mode: document.getElementById('edit-mode').value,
      date: document.getElementById('edit-date').value,
      time: document.getElementById('edit-time').value,
      duration: parseInt(document.getElementById('edit-duration').value),
      fee: parseFloat(document.getElementById('edit-fee').value),
      max_seats: parseInt(document.getElementById('edit-max-seats').value),
      video_link: document.getElementById('edit-video-link')?.value.trim() || null,
      image_url: document.getElementById('edit-image-url')?.value.trim() || null
    };

    try {
      const res = await fetch(`/api/classes/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('token')}` },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        alert('Class updated successfully!');
        closeModal('edit-class-modal');
        loadClasses();
      } else {
        const err = await res.json();
        alert(err.msg || 'Failed to update class');
      }
    } catch (err) {
      console.error(err);
      alert('Network error while updating class');
    }
  });

  document.getElementById('user-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();

    const id = document.getElementById('user-id').value.trim();
    const isEdit = !!id;

    const payload = {
      name: document.getElementById('user-name').value.trim(),
      email: document.getElementById('user-email').value.trim(),
      role: document.getElementById('user-role').value
    };

    const password = document.getElementById('user-password').value.trim();
    if (password) payload.password = password;

    try {
      let url = isEdit ? `/api/users/${id}` : '/api/users';
      let method = isEdit ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('token')}` },
        body: JSON.stringify(payload)
      });

      if (res.ok || res.status === 201) {
        alert(isEdit ? 'User updated successfully!' : 'User created successfully!');
        closeModal('user-modal');
        loadUsers();
      } else {
        const err = await res.json();
        alert(err.msg || 'Failed to save user');
      }
    } catch (err) {
      console.error(err);
      alert('Network error while saving user');
    }
  });
});

function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) modal.style.display = 'none';
}

function showCreateClassModal() {
  document.getElementById('create-class-modal').style.display = 'block';
}

async function editClass(id) {
  try {
    const res = await fetch(`/api/classes/${id}`, {
      headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
    });
    const cls = await res.json();
    if (!cls) throw new Error('Class not found');

    document.getElementById('edit-class-id').value = cls.id;
    document.getElementById('edit-type').value = cls.type || '';
    document.getElementById('edit-mode').value = cls.mode || '';
    document.getElementById('edit-date').value = cls.date || '';
    document.getElementById('edit-time').value = cls.time ? cls.time.slice(0,5) : '';
    document.getElementById('edit-duration').value = cls.duration || 60;
    document.getElementById('edit-fee').value = cls.fee || 0;
    document.getElementById('edit-max-seats').value = cls.max_seats || 10;
    document.getElementById('edit-video-link').value = cls.video_link || '';
    document.getElementById('edit-image-url').value = cls.image_url || '';

    document.getElementById('edit-class-modal').style.display = 'block';
  } catch (err) {
    console.error(err);
    alert('Could not load class details');
  }
}

function showCreateUserModal() {
  document.getElementById('user-modal-title').textContent = 'Add New User';
  document.getElementById('user-id').value = '';
  document.getElementById('user-name').value = '';
  document.getElementById('user-email').value = '';
  document.getElementById('user-password').value = '';
  document.getElementById('user-role').value = 'student';
  document.getElementById('user-modal').style.display = 'block';
}

async function editUser(id) {
  try {
    const res = await fetch('/api/users', {
      headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
    });
    const users = await res.json();
    const user = users.find(u => u.id === id);
    if (!user) throw new Error('User not found');

    document.getElementById('user-modal-title').textContent = 'Edit User';
    document.getElementById('user-id').value = user.id;
    document.getElementById('user-name').value = user.name || '';
    document.getElementById('user-email').value = user.email || '';
    document.getElementById('user-password').value = '';
    document.getElementById('user-role').value = user.role || 'student';
    document.getElementById('user-modal').style.display = 'block';
  } catch (err) {
    console.error(err);
    alert('Could not load user');
  }
}

async function deleteClass(id) {
  if (!confirm('Delete this class?')) return;
  try {
    const res = await fetch(`/api/classes/${id}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
    });
    if (res.ok) {
      loadClasses();
    } else {
      alert('Failed to delete class');
    }
  } catch (err) {
    alert('Network error');
  }
}

async function deleteUser(id) {
  if (!confirm('Delete this user?')) return;
  try {
    const res = await fetch(`/api/users/${id}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
    });
    if (res.ok) {
      loadUsers();
    } else {
      alert('Failed to delete user');
    }
  } catch (err) {
    alert('Network error');
  }
}

async function cancelBooking(id) {
  if (!confirm('Cancel this booking?')) return;
  try {
    const res = await fetch(`/api/bookings/cancel/${id}`, {
      method: 'PUT',
      headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
    });
    if (res.ok) {
      loadBookings();
    } else {
      alert('Failed to cancel booking');
    }
  } catch (err) {
    alert('Network error');
  }
}

async function loadOverview() {
  try {
    const headers = { 'Authorization': `Bearer ${localStorage.getItem('token')}` };
    const users = await (await fetch('/api/users', { headers })).json();
    document.getElementById('totalUsers').textContent = users.length || 0;

    const classes = await (await fetch('/api/classes', { headers })).json();
    document.getElementById('activeClasses').textContent = classes.length || 0;

    const bookings = await (await fetch('/api/bookings/admin', { headers })).json();
    document.getElementById('totalBookings').textContent = bookings.length || 0;
  } catch (err) {
    console.error('Overview error:', err);
  }
}

async function loadClasses() {
  try {
    const res = await fetch('/api/classes', {
      headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
    });
    const classes = await res.json();
    const container = document.getElementById('classesContainer');
    container.innerHTML = '';

    classes.forEach(cls => {
      const imgSrc = cls.image_url || DEFAULT_CLASS_IMAGES[cls.type] || DEFAULT_CLASS_IMAGES.default;

      const card = document.createElement('div');
      card.className = 'class-card';
      card.innerHTML = `
        <img src="${imgSrc}" alt="${cls.type}" style="width:100%; height:160px; object-fit:cover; border-radius:8px;">
        <h3>${cls.type} (${cls.mode})</h3>
        <p><i class="far fa-calendar-alt"></i> ${cls.date} | <i class="far fa-clock"></i> ${cls.time.slice(0,5)}</p>
        <p>Fee: $${cls.fee || 0} | Seats: ${cls.max_seats || '?'}</p>
        <div class="card-actions big-actions">
          <button class="big-btn edit-btn" onclick="editClass(${cls.id})">
            <i class="fas fa-edit"></i> Edit
          </button>
          <button class="big-btn delete-btn" onclick="deleteClass(${cls.id})">
            <i class="fas fa-trash"></i> Delete
          </button>
        </div>
      `;
      container.appendChild(card);
    });
  } catch (err) {
    console.error('Classes error:', err);
  }
}

async function loadUsers() {
  try {
    const res = await fetch('/api/users', {
      headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
    });
    const users = await res.json();
    const container = document.getElementById('usersContainer');
    container.innerHTML = '';

    users.forEach(user => {
      const card = document.createElement('div');
      card.className = 'user-card';
      card.innerHTML = `
        <h3>${user.name} (${user.role})</h3>
        <p><i class="fas fa-envelope"></i> ${user.email}</p>
        <div class="card-actions big-actions">
          <button class="big-btn edit-btn" onclick="editUser(${user.id})">
            <i class="fas fa-edit"></i> Edit
          </button>
          <button class="big-btn delete-btn" onclick="deleteUser(${user.id})">
            <i class="fas fa-trash"></i> Delete
          </button>
        </div>
      `;
      container.appendChild(card);
    });
  } catch (err) {
    console.error('Users error:', err);
  }
}

async function loadBookings() {
  try {
    const res = await fetch('/api/bookings/admin', {
      headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
    });
    const bookings = await res.json();
    const container = document.getElementById('bookingsContainer');
    container.innerHTML = '';

    bookings.forEach(bk => {
      const card = document.createElement('div');
      card.className = 'booking-card';
      card.innerHTML = `
        <h3>Booking #${bk.id}</h3>
        <p>Student: ${bk.student_id} | Class: ${bk.class_id}</p>
        <p>Status: ${bk.status} | Payment: ${bk.payment_status}</p>
        <div class="card-actions big-actions">
          <button class="big-btn cancel-btn" onclick="cancelBooking(${bk.id})">
            <i class="fas fa-ban"></i> Cancel
          </button>
        </div>
      `;
      container.appendChild(card);
    });
  } catch (err) {
    console.error('Bookings error:', err);
  }
}