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
            if (sectionId) {
                document.getElementById(sectionId).classList.add('active');
                if (sectionId === 'reports') {
                    loadReports(); // Refresh chunks when opened
                }
            }
        });
    });

    loadOverview();
    loadClasses();
    loadUsers();
    loadBookings();
    loadPendingInstructors();
    loadReports();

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
            image_url: document.getElementById('class-image-url')?.value.trim() || null,
            is_featured: document.getElementById('class-featured')?.checked || false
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
            image_url: document.getElementById('edit-image-url')?.value.trim() || null,
            is_featured: document.getElementById('edit-class-featured')?.checked || false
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

        const statusGroup = document.getElementById('user-status-group');
        if (statusGroup && statusGroup.style.display !== 'none') {
            payload.status = document.getElementById('user-status').value;
        }

        const password = document.getElementById('user-password').value.trim();
        const confirmPassword = document.getElementById('confirm-user-password').value.trim();

        if (password) {
            if (password !== confirmPassword) {
                alert('Passwords do not match');
                return;
            }
            payload.password = password;
        }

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
        document.getElementById('edit-date').value = cls.date ? cls.date.split('T')[0] : '';
        document.getElementById('edit-time').value = cls.time ? cls.time.slice(0, 5) : '';
        document.getElementById('edit-duration').value = cls.duration || 60;
        document.getElementById('edit-fee').value = cls.fee || 0;
        document.getElementById('edit-max-seats').value = cls.max_seats || 10;
        document.getElementById('edit-image-url').value = cls.image_url || '';
        if (document.getElementById('edit-class-featured')) {
            document.getElementById('edit-class-featured').checked = cls.is_featured || false;
        }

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
    document.getElementById('confirm-user-password').value = '';
    document.getElementById('user-role').value = 'student';
    const statusGroup = document.getElementById('user-status-group');
    if (statusGroup) statusGroup.style.display = 'none';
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
        document.getElementById('confirm-user-password').value = '';
        document.getElementById('user-role').value = user.role || 'student';
        
        const statusGroup = document.getElementById('user-status-group');
        if (statusGroup && user.role === 'instructor') {
            statusGroup.style.display = 'block';
            let displayStatus = user.status || 'active';
            // Normalize DB status values to dropdown values (approved = active)
            if (displayStatus === 'approved') displayStatus = 'active';
            // Show pending/rejected options only for instructors
            const pendingOpt = document.querySelector('#user-status option[value="pending"]');
            const rejectedOpt = document.querySelector('#user-status option[value="rejected"]');
            if (pendingOpt) pendingOpt.style.display = 'block';
            if (rejectedOpt) rejectedOpt.style.display = 'block';
            // Set value, fallback to active if option doesn't exist
            const statusSelect = document.getElementById('user-status');
            if ([...statusSelect.options].some(o => o.value === displayStatus)) {
                statusSelect.value = displayStatus;
            } else {
                statusSelect.value = 'active';
            }
        } else if (statusGroup) {
            statusGroup.style.display = 'none';
        }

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

async function markBookingPaid(id) {
    if (!confirm('Mark this booking as paid?')) return;
    try {
        const res = await fetch(`/api/bookings/mark-paid/${id}`, {
            method: 'PUT',
            headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        });
        if (res.ok) {
            loadBookings();
        } else {
            const err = await res.json();
            alert(err.msg || 'Failed to mark paid');
        }
    } catch (err) {
        console.error(err);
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

        classes.sort((a, b) => new Date(b.created_at || b.id) - new Date(a.created_at || a.id));

        classes.forEach(cls => {
            const imgSrc = cls.image_url || DEFAULT_CLASS_IMAGES[cls.type] || DEFAULT_CLASS_IMAGES.default;

            const now = new Date();
            let isExpired = false;
            let displayDate = 'N/A';
            let displayTime = 'N/A';

            if (cls.date && cls.time) {
                const timePart = cls.time.length <= 5 ? cls.time + ':00' : cls.time;
                const classDateTimeStr = `${cls.date.split('T')[0]}T${timePart}`;
                const classDateObj = new Date(classDateTimeStr);

                displayDate = cls.date.split('T')[0];
                displayTime = cls.time.slice(0, 5);

                if (!isNaN(classDateObj)) {
                    isExpired = classDateObj < now;
                }
            }

            const card = document.createElement('div');
            card.className = `class-card ${isExpired ? 'expired-class' : ''}`;

            const editButtonHTML = isExpired
                ? `<button class="big-btn edit-btn" disabled style="opacity: 0.5; cursor: not-allowed; background: #95a5a6;"><i class="fas fa-edit"></i> Edit</button>`
                : `<button class="big-btn edit-btn" onclick="editClass(${cls.id})"><i class="fas fa-edit"></i> Edit</button>`;

            card.innerHTML = `
          <div style="position:relative;">
            <img src="${imgSrc}" alt="${cls.type}" style="width:100%; height:160px; object-fit:cover; border-radius:8px;">
            ${cls.is_featured ? `<span title="Featured Class" style="position:absolute; top:8px; left:8px; background:linear-gradient(135deg,#f39c12,#f1c40f); color:#fff; font-size:0.7rem; font-weight:800; letter-spacing:0.5px; text-transform:uppercase; padding:4px 9px; border-radius:20px; box-shadow:0 2px 8px rgba(0,0,0,0.35); display:flex; align-items:center; gap:4px;"><i class="fas fa-star" style="font-size:0.65rem;"></i> Featured</span>` : ''}
            ${isExpired ? '<span style="position:absolute; top:10px; right:10px; background:#e74c3c; color:white; padding:4px 8px; border-radius:4px; font-size:0.8rem; font-weight:bold;">EXPIRED</span>' : ''}
          </div>
        <div style="padding: 1rem 0 0 0;">
          <h3 style="margin-bottom:0.5rem;">${cls.type} (${cls.mode})</h3>
          <p style="color:#d7bdf5; font-size:0.9rem; margin-bottom:0.3rem;"><i class="far fa-calendar-alt"></i> ${displayDate} | <i class="far fa-clock"></i> ${displayTime}</p>
          <p style="font-size:0.9rem;">Fee: NPR ${cls.fee || 0} | Seats: ${cls.max_seats || '?'}</p>
          <div class="card-actions big-actions" style="margin-top:1rem;">
            ${editButtonHTML}
            <button class="big-btn delete-btn" onclick="deleteClass(${cls.id})">
              <i class="fas fa-trash"></i> Delete
            </button>
          </div>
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

        const roleWeight = { 'admin': 3, 'instructor': 2, 'student': 1 };
        users.sort((a, b) => roleWeight[b.role] - roleWeight[a.role] || (a.name || '').localeCompare(b.name || ''));

        users.forEach(user => {
            const card = document.createElement('div');
            card.className = 'class-card';
            card.style.padding = '1.5rem';

            const initials = (user.name || 'U').charAt(0).toUpperCase();

            let roleBadgeHtml = '';
            if (user.role === 'admin') roleBadgeHtml = '<span style="background: #e74c3c; color: white; padding: 3px 8px; border-radius: 4px; font-size: 0.75rem; font-weight: bold; margin-left: 10px;">ADMIN</span>';
            else if (user.role === 'instructor') roleBadgeHtml = '<span style="background: #3498db; color: white; padding: 3px 8px; border-radius: 4px; font-size: 0.75rem; font-weight: bold; margin-left: 10px;">INSTRUCTOR</span>';
            else roleBadgeHtml = '<span style="background: #2ecc71; color: white; padding: 3px 8px; border-radius: 4px; font-size: 0.75rem; font-weight: bold; margin-left: 10px;">STUDENT</span>';

            let statusBadgeHtml = '';
            if (user.role === 'instructor') {
                if (user.status === 'pending') {
                    statusBadgeHtml = '<span style="background: #e67e22; color: white; padding: 3px 8px; border-radius: 4px; font-size: 0.75rem; font-weight: bold; margin-left: 10px;">PENDING</span>';
                } else if (user.status === 'rejected') {
                    statusBadgeHtml = '<span style="background: #e74c3c; color: white; padding: 3px 8px; border-radius: 4px; font-size: 0.75rem; font-weight: bold; margin-left: 10px;">REJECTED</span>';
                } else if (user.status === 'inactive') {
                    statusBadgeHtml = '<span style="background: #95a5a6; color: white; padding: 3px 8px; border-radius: 4px; font-size: 0.75rem; font-weight: bold; margin-left: 10px;">INACTIVE</span>';
                } else if (user.status === 'approved' || user.status === 'active') {
                    statusBadgeHtml = '<span style="background: #27ae60; color: white; padding: 3px 8px; border-radius: 4px; font-size: 0.75rem; font-weight: bold; margin-left: 10px;">APPROVED</span>';
                }
            } else if (user.status === 'inactive') {
                statusBadgeHtml = '<span style="background: #95a5a6; color: white; padding: 3px 8px; border-radius: 4px; font-size: 0.75rem; font-weight: bold; margin-left: 10px;">INACTIVE</span>';
            }


            card.innerHTML = `
        <div style="display: flex; align-items: flex-start; gap: 1rem; margin-bottom: 1rem;">
          <div style="width: 50px; height: 50px; border-radius: 50%; background: linear-gradient(135deg, #9b59b6, #8e44ad); display: flex; align-items: center; justify-content: center; font-size: 1.5rem; font-weight: bold; color: white; flex-shrink: 0;">
            ${initials}
          </div>
          <div style="min-width: 0; flex: 1;">
            <h3 style="margin: 0 0 0.4rem 0; font-size: 1.1rem; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
              ${user.name || 'Anonymous User'}
            </h3>
            <div style="display: flex; flex-wrap: wrap; gap: 5px; margin-bottom: 0.4rem;">
              ${roleBadgeHtml.replace(' margin-left: 10px;', '')}
              ${statusBadgeHtml.replace(' margin-left: 10px;', '')}
            </div>
            <p style="color: #d7bdf5; font-size: 0.85rem; margin: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;"><i class="fas fa-envelope"></i> ${user.email}</p>
          </div>
        </div>
        <div class="card-actions big-actions" style="margin-top: 1rem;">
          <button class="big-btn edit-btn" onclick="editUser(${user.id})" style="background: rgba(52, 152, 219, 0.2); color: #3498db; border: 1px solid #3498db;">
            <i class="fas fa-edit"></i> Edit
          </button>
          <button class="big-btn delete-btn" onclick="deleteUser(${user.id})" style="background: rgba(231, 76, 60, 0.2); color: #e74c3c; border: 1px solid #e74c3c;">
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
            const now = new Date();
            let isExpired = false;
            let displayDate = 'N/A';
            let displayTime = 'N/A';

            if (bk.class_date && bk.class_time) {
                const timePart = bk.class_time.length <= 5 ? bk.class_time + ':00' : bk.class_time;
                const classDateObj = new Date(`${bk.class_date.split('T')[0]}T${timePart}`);

                displayDate = bk.class_date.split('T')[0];
                displayTime = bk.class_time.slice(0, 5);

                if (!isNaN(classDateObj)) {
                    isExpired = classDateObj < now;
                }
            }

            const card = document.createElement('div');
            card.className = `class-card ${isExpired ? 'expired-class' : ''}`;
            card.style.padding = '1.5rem';

            const statusColor = bk.status === 'completed' ? '#2ecc71' : (bk.status === 'cancelled' ? '#e74c3c' : '#f39c12');
            const paymentColor = bk.payment_status === 'completed' ? '#2ecc71' : '#f39c12';
            const classType = bk.class_type || 'Unknown Class';

            const cancelButtonHTML = (isExpired || bk.status === 'cancelled')
                ? `<button class="big-btn cancel-btn" disabled style="opacity: 0.5; cursor: not-allowed;"><i class="fas fa-ban"></i> Cancel</button>`
                : `<button class="big-btn cancel-btn" onclick="cancelBooking(${bk.id})"><i class="fas fa-ban"></i> Cancel</button>`;

            let markPaidButtonHTML = '';
            if (!isExpired && bk.status !== 'cancelled' && bk.payment_status === 'pending') {
                markPaidButtonHTML = `<button class="big-btn" onclick="markBookingPaid(${bk.id})" style="background: rgba(46, 204, 113, 0.2); color: #2ecc71; border: 1px solid #2ecc71;"><i class="fas fa-check-circle"></i> Mark Paid</button>`;
            }

            card.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 1rem;">
          <div>
            <h3 style="margin: 0; font-size: 1.2rem; color: white;">Booking #${bk.id}</h3>
            <span class="tag" style="background: rgba(155, 89, 182, 0.4); margin-top: 0.5rem; font-size: 0.8rem;">${classType}</span>
          </div>
          ${isExpired ? '<span style="background:#e74c3c; color:white; padding:4px 8px; border-radius:4px; font-size:0.8rem; font-weight:bold;">EXPIRED</span>' : ''}
        </div>
        <div style="background: rgba(255,255,255,0.05); padding: 1rem; border-radius: 8px; margin-bottom: 1rem;">
          <p style="margin-bottom: 0.3rem;"><i class="fas fa-user" style="color: #3498db; width: 20px;"></i> <strong>Student ID:</strong> ${bk.student_id}</p>
          <p style="margin-bottom: 0.3rem;"><i class="far fa-calendar-alt" style="color: #9b59b6; width: 20px;"></i> <strong>Date:</strong> ${displayDate}</p>
          <p style="margin-bottom: 0.3rem;"><i class="far fa-clock" style="color: #2ecc71; width: 20px;"></i> <strong>Time:</strong> ${displayTime}</p>
          <div style="display: flex; gap: 1rem; margin-top: 0.8rem; padding-top: 0.8rem; border-top: 1px solid rgba(255,255,255,0.1);">
            <span style="font-size: 0.85rem; font-weight: bold; color: ${statusColor};"><i class="fas fa-info-circle"></i> STATUS: ${(bk.status || '').toUpperCase()}</span>
            <span style="font-size: 0.85rem; font-weight: bold; color: ${paymentColor};"><i class="fas fa-money-bill-wave"></i> PAY: ${(bk.payment_status || '').toUpperCase()}</span>
          </div>
        </div>
        <div class="card-actions big-actions" style="display: flex; gap: 1rem;">
          ${markPaidButtonHTML}
          ${cancelButtonHTML}
        </div>
      `;
            container.appendChild(card);
        });
    } catch (err) {
        console.error('Bookings error:', err);
    }
}

async function loadPendingInstructors() {
    try {
        const res = await fetch('/api/admin/pending-instructors', {
            headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        });
        const pending = await res.json();
        const container = document.getElementById('pendingContainer');
        container.innerHTML = '';

        if (pending.length === 0) {
            container.innerHTML = '<p style="color: #a5b1c2;">No pending instructors found.</p>';
            return;
        }

        pending.forEach(inst => {
            const card = document.createElement('div');
            card.className = 'class-card';
            card.style.padding = '1.5rem';

            const cvLink = inst.cv ? `<a href="/uploads/${inst.cv}" target="_blank" style="color: #3498db; text-decoration: none;"><i class="fas fa-file-pdf"></i> View CV</a>` : 'No CV uploaded';

            card.innerHTML = `
        <div style="display: flex; align-items: center; gap: 1rem; margin-bottom: 1rem;">
          <div style="width: 50px; height: 50px; border-radius: 50%; background: linear-gradient(135deg, #f39c12, #e67e22); display: flex; align-items: center; justify-content: center; font-size: 1.5rem; font-weight: bold; color: white; flex-shrink: 0;">
            ${(inst.name || 'I').charAt(0).toUpperCase()}
          </div>
          <div style="overflow: hidden;">
            <h3 style="margin: 0; font-size: 1.2rem; display: flex; align-items: center;">
              ${inst.name || 'New Instructor'}
              <span style="background: #e67e22; color: white; padding: 3px 8px; border-radius: 4px; font-size: 0.75rem; font-weight: bold; margin-left: 10px;">PENDING</span>
            </h3>
            <p style="color: #d7bdf5; font-size: 0.9rem; margin: 0;"><i class="fas fa-envelope"></i> ${inst.email}</p>
          </div>
        </div>
        <div style="margin-bottom: 1.5rem;">
            ${cvLink}
        </div>
        <div class="card-actions big-actions">
          <button class="big-btn" onclick="approveInstructor(${inst.id})" style="background: rgba(46, 204, 113, 0.2); color: #2ecc71; border: 1px solid #2ecc71;">
            <i class="fas fa-check"></i> Approve
          </button>
          <button class="big-btn delete-btn" onclick="rejectInstructor(${inst.id})" style="background: rgba(231, 76, 60, 0.2); color: #e74c3c; border: 1px solid #e74c3c;">
            <i class="fas fa-times"></i> Reject
          </button>
        </div>
      `;
            container.appendChild(card);
        });
    } catch (err) {
        console.error('Pending instructors error:', err);
    }
}

async function approveInstructor(id) {
    if (!confirm('Are you sure you want to approve this instructor?')) return;
    try {
        const res = await fetch(`/api/admin/approve-instructor/${id}`, {
            method: 'PUT',
            headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        });
        if (res.ok) {
            loadPendingInstructors();
            loadUsers();
        } else {
            const err = await res.json();
            alert(err.msg || 'Failed to approve instructor');
        }
    } catch (err) {
        alert('Network error');
    }
}

async function rejectInstructor(id) {
    if (!confirm('Are you sure you want to reject this instructor?')) return;
    try {
        const res = await fetch(`/api/admin/reject-instructor/${id}`, {
            method: 'PUT',
            headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        });
        if (res.ok) {
            loadPendingInstructors();
        } else {
            const err = await res.json();
            alert(err.msg || 'Failed to reject instructor');
        }
    } catch (err) {
        alert('Network error');
    }
}

let reportsCharts = {};

async function loadReports() {
    try {
        const res = await fetch('/api/admin/reports', {
            headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        });
        const data = await res.json();
        
        const commonOptions = {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { labels: { color: 'white' } }
            }
        };

        // 1. User Roles (Pie)
        const roleColorMap = { 'admin': '#e74c3c', 'instructor': '#3498db', 'student': '#2ecc71' };
        const roleLabels = [];
        const roleData = [];
        const roleColors = [];
        data.usersByRole.forEach(r => {
            const role = (r.role || 'unknown').toLowerCase();
            roleLabels.push(role.toUpperCase());
            roleData.push(parseInt(r.count));
            roleColors.push(roleColorMap[role] || '#95a5a6');
        });
        renderChart('userRolesChart', 'pie', roleLabels, roleData, roleColors, 'Users', commonOptions);

        // 2. Class Type Bookings (Bar)
        const classColorMap = { 'yoga': '#9b59b6', 'reiki': '#f1c40f', 'meditation': '#1abc9c' };
        const classLabels = [];
        const classData = [];
        const classColors = [];
        data.bookingsByType.forEach(c => {
            const type = (c.type || 'Unknown').toLowerCase();
            classLabels.push(c.type || 'Unknown');
            classData.push(parseInt(c.count));
            classColors.push(classColorMap[type] || '#34495e');
        });
        renderChart('bookingsByTypeChart', 'bar', classLabels, classData, classColors, 'Total Bookings', {
            ...commonOptions,
            scales: {
                y: { ticks: { color: 'white', stepSize: 1 }, grid: { color: 'rgba(255,255,255,0.1)' } },
                x: { ticks: { color: 'white' }, grid: { display: false } }
            }
        });

        // 3. Trends (Line)
        const trendLabels = data.bookingTrends.map(t => new Date(t.date).toLocaleDateString());
        const trendData = data.bookingTrends.map(t => parseInt(t.count));
        renderChart('bookingTrendsChart', 'line', trendLabels, trendData, '#2ecc71', 'Daily Bookings', {
            ...commonOptions,
            scales: {
                y: { ticks: { color: 'white', stepSize: 1 }, grid: { color: 'rgba(255,255,255,0.1)' }, beginAtZero: true },
                x: { ticks: { color: 'white', maxRotation: 45, minRotation: 45 }, grid: { display: false } }
            },
            elements: {
                line: { tension: 0.3, borderWidth: 3, borderColor: '#2ecc71', backgroundColor: 'rgba(46, 204, 113, 0.2)', fill: true },
                point: { radius: 4, backgroundColor: '#fff', borderColor: '#2ecc71', borderWidth: 2 }
            }
        });

        // 4. Payment Methods (Doughnut)
        const paymentColorMap = { 'esewa': '#2ecc71', 'khalti': '#5c2d91', 'cash': '#f39c12', 'paypal': '#3498db', 'stripe': '#9b59b6', 'unknown': '#e74c3c' };
        const fallbackColors = ['#1abc9c', '#e67e22', '#34495e', '#e84393', '#00cec9', '#fdcb6e'];
        let fallbackIndex = 0;

        const paymentLabels = [];
        const paymentData = [];
        const paymentColors = [];
        data.bookingsByPayment.forEach(p => {
            const method = (p.payment_method || 'unknown').toLowerCase();
            paymentLabels.push(method.toUpperCase());
            paymentData.push(parseInt(p.count));
            
            if (paymentColorMap[method]) {
                paymentColors.push(paymentColorMap[method]);
            } else {
                paymentColors.push(fallbackColors[fallbackIndex % fallbackColors.length]);
                fallbackIndex++;
            }
        });
        renderChart('bookingsByPaymentChart', 'doughnut', paymentLabels, paymentData, paymentColors, 'Payments', commonOptions);

    } catch (err) {
        console.error('Reports error:', err);
    }
}

function renderChart(canvasId, type, labels, data, colors, datasetLabel, options) {
    const ctx = document.getElementById(canvasId);
    if (!ctx) return;
    
    if (reportsCharts[canvasId]) {
        reportsCharts[canvasId].destroy();
    }

    const config = {
        type: type,
        data: {
            labels: labels,
            datasets: [{
                label: datasetLabel,
                data: data,
                backgroundColor: colors,
                borderColor: type === 'line' ? colors : 'rgba(0,0,0,0.1)',
                borderWidth: type === 'line' ? 3 : 1
            }]
        },
        options: options
    };

    if (type === 'line') {
        // Line chart specific settings
        config.data.datasets[0].fill = true;
        config.data.datasets[0].backgroundColor = 'rgba(46, 204, 113, 0.2)';
        config.data.datasets[0].tension = 0.3;
    }

    reportsCharts[canvasId] = new Chart(ctx, config);
}