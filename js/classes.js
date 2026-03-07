window.openEditModal = async function (id) {
    const modal = document.getElementById('editModal');
    modal.style.display = 'flex';

    const form = document.getElementById('editClassForm');
    form.dataset.id = id;

    try {
        const res = await fetch(`http://localhost:3000/api/classes/${id}`, {
            headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        });
        if (!res.ok) throw new Error('Failed to load class');
        const data = await res.json();

        document.getElementById('editClassType').value = data.type || '';
        document.getElementById('editClassMode').value = data.mode || '';

        if (data.date) {
            document.getElementById('editClassDate').value = data.date.split('T')[0];
        }

        document.getElementById('editClassTime').value = data.time ? data.time.slice(0, 5) : '';
        document.getElementById('editClassDuration').value = data.duration || '';
        document.getElementById('editClassMaxSeats').value = data.max_seats || '';
        document.getElementById('editClassFee').value = data.fee || '';
        document.getElementById('editClassImageUrl').value = data.image_url || '';

        const featuredCheckbox = document.getElementById('edit-class-featured');
        if (featuredCheckbox) {
            featuredCheckbox.checked = data.is_featured || false;
        }
    } catch (err) {
        console.error('Edit load error:', err);
        alert('Error loading class data: ' + err.message);
    }
};

window.deleteClass = async function (id) {
    if (!confirm('Are you sure you want to delete this class?')) return;
    try {
        const res = await fetch(`http://localhost:3000/api/classes/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        });
        if (!res.ok) {
            const err = await res.json();
            throw new Error(err.msg || 'Delete failed');
        }
        alert('Class deleted successfully!');
        loadClasses();
    } catch (err) {
        console.error('Delete error:', err);
        alert('Error deleting class: ' + err.message);
    }
};

async function loadClasses() {
    try {
        const res = await fetch('http://localhost:3000/api/classes', {
            headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        });
        if (!res.ok) throw new Error('Failed to fetch classes');
        const classes = await res.json();

        const container = document.getElementById('classesContainer');
        if (container) {
            container.innerHTML = '';

            if (classes.length === 0) {
                container.innerHTML = '<p>No classes created yet.</p>';
                return;
            }

            container.className = 'classes-grid classes-grid-medium';

            for (const cls of classes) {
                let spots = 'N/A';
                try {
                    const spotsRes = await fetch(`http://localhost:3000/api/bookings/count/${cls.id}`, {
                        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
                    });
                    const spotsData = await spotsRes.json();
                    spots = `${cls.max_seats - spotsData.count}/${cls.max_seats}`;
                } catch (e) {
                    console.warn('Spots fetch failed:', e);
                }

                let isExpired = false;
                if (cls.date && cls.time) {
                    const dateStr = cls.date.split('T')[0];
                    const timeStr = cls.time.slice(0, 5);
                    const classDateTime = new Date(`${dateStr}T${timeStr}:00`);
                    isExpired = classDateTime < new Date();
                }

                const card = document.createElement('div');
                card.className = `class-card ${isExpired ? 'expired-class' : ''}`;
                card.innerHTML = `
          <div style="position:relative;">
            <img src="${cls.image_url || 'https://images.pexels.com/photos/3822904/pexels-photo-3822904.jpeg'}" alt="${cls.type}" style="width:100%; height:160px; object-fit:cover; border-radius:8px;">
            ${cls.is_featured ? `
              <span title="Featured Class" style="
                position:absolute; top:8px; right:8px;
                background:linear-gradient(135deg,#f39c12,#f1c40f);
                color:#fff; font-size:0.7rem; font-weight:800;
                letter-spacing:0.5px; text-transform:uppercase;
                padding:4px 9px; border-radius:20px;
                box-shadow:0 2px 8px rgba(0,0,0,0.35);
                display:flex; align-items:center; gap:4px;
              "><i class="fas fa-star" style="font-size:0.65rem;"></i> Featured</span>
            ` : ''}
          </div>
          <div class="class-info">
            <span class="tag ${cls.type.toLowerCase()}">${cls.type.toUpperCase()}</span>
            ${isExpired ? '<span class="tag" style="background: #e74c3c; color: white;">EXPIRED</span>' : ''}
            <h3>${cls.type}</h3>
            <p>${cls.duration} min &bull; ${cls.mode}</p>
            <p style="margin-top: 0.5rem; color: #d7bdf5;"><strong>Date:</strong> ${cls.date ? cls.date.split('T')[0] : 'N/A'} at ${cls.time ? cls.time.slice(0, 5) : 'N/A'}</p>
            <div class="price-spots">
              <span class="price">NPR ${cls.fee}</span>
              <span class="spots">${spots} spots</span>
            </div>
            <div class="action-buttons">
              ${!isExpired ? `
              <button class="btn-edit" onclick="openEditModal(${cls.id})">
                <i class="fas fa-pencil-alt"></i> Edit
              </button>
              <button class="btn-delete" onclick="deleteClass(${cls.id})">
                <i class="fas fa-trash"></i> Delete
              </button>` : `
              <div style="width:100%; text-align:center; padding:0.5rem; background:rgba(0,0,0,0.2); border-radius:8px; color:rgba(255,255,255,0.35); font-size:0.8rem; font-style:italic;">
                <i class="fas fa-lock"></i> Class ended — no changes allowed
              </div>`}
            </div>
          </div>
        `;
                container.appendChild(card);
            }
        }
    } catch (err) {
        console.error('Load classes error:', err);
        alert('Failed to load classes: ' + err.message);
    }
}

async function bookClass(id) {
    try {
        const res = await fetch('http://localhost:3000/api/bookings/book', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify({ class_id: id })
        });
        if (!res.ok) throw new Error('Booking failed');
        alert('Class booked!');
    } catch (err) {
        alert('Error booking: ' + err.message);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const closeBtn = document.getElementById('closeModalBtn');
    const cancelBtn = document.getElementById('cancelEditBtn');

    if (closeBtn) {
        closeBtn.addEventListener('click', closeEditModal);
    }

    if (cancelBtn) {
        cancelBtn.addEventListener('click', closeEditModal);
    }

    const modal = document.getElementById('editModal');
    if (modal) {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                closeEditModal();
            }
        });
    }
});

function closeEditModal() {
    const modal = document.getElementById('editModal');
    if (modal) {
        modal.style.display = 'none';
    }
}