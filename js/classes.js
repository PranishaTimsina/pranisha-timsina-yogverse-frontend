window.openEditModal = async function(id) {
  console.log('Opening edit modal for class ID:', id);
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
      const dateObj = new Date(data.date);
      const formattedDate = dateObj.toISOString().split('T')[0];
      document.getElementById('editClassDate').value = formattedDate;
    }

    document.getElementById('editClassTime').value = data.time ? data.time.slice(0,5) : '';
    document.getElementById('editClassDuration').value = data.duration || '';
    document.getElementById('editClassMaxSeats').value = data.max_seats || '';
    document.getElementById('editClassFee').value = data.fee || '';
    document.getElementById('editClassVideoLink').value = data.video_link || '';
    document.getElementById('editClassImageUrl').value = data.image_url || '';
  } catch (err) {
    console.error('Edit load error:', err);
    alert('Error loading class data: ' + err.message);
  }
};

window.deleteClass = async function(id) {
  if (!confirm('Are you sure you want to delete this class?')) return;
  console.log('Deleting class ID:', id);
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
    console.log('Loading classes...');
    const res = await fetch('http://localhost:3000/api/classes', {
      headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
    });
    if (!res.ok) throw new Error('Failed to fetch classes');
    const classes = await res.json();
    console.log('Loaded classes:', classes);

    const container = document.getElementById('classesContainer');
    if (container) {
      container.innerHTML = '';

      if (classes.length === 0) {
        container.innerHTML = '<p>No classes created yet.</p>';
        return;
      }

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

        const card = document.createElement('div');
        card.className = 'class-card';
        card.innerHTML = `
          <img src="${cls.image_url || 'https://images.pexels.com/photos/3822904/pexels-photo-3822904.jpeg'}" alt="${cls.type}" style="width:100%; height:160px; object-fit:cover; border-radius:8px;">
          <div class="class-info">
            <span class="tag ${cls.type.toLowerCase()}">${cls.type.toUpperCase()}</span>
            <h3>${cls.type}</h3>
            <p>Instructor ID: ${cls.instructor_id} • ${cls.duration} min</p>
            <div class="price-spots">
              <span class="price">$${cls.fee}</span>
              <span class="spots">${spots} spots</span>
            </div>
            <a href="#" class="btn-view" onclick="bookClass(${cls.id})">Book</a>
            <div class="action-buttons">
              <button class="btn-edit" onclick="openEditModal(${cls.id})">
                <i class="fas fa-pencil-alt"></i> Edit
              </button>
              <button class="btn-delete" onclick="deleteClass(${cls.id})">
                <i class="fas fa-trash"></i> Delete
              </button>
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