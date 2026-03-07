document.addEventListener('DOMContentLoaded', () => {
  checkAuth();
  if (localStorage.getItem('role') !== 'instructor') {
    alert('Access denied. Instructor only.');
    return window.location.href = 'index.html';
  }

  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  ['classDate', 'editClassDate'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.min = todayStr;
  });

  document.querySelectorAll('.sidebar-link').forEach(link => {
    link.addEventListener('click', (e) => {
      if (link.getAttribute('href') === '#') {
        e.preventDefault();
      }

      document.querySelectorAll('.sidebar-link').forEach(l => l.classList.remove('active'));
      link.classList.add('active');

      document.querySelectorAll('.dashboard-section').forEach(sec => {
        sec.classList.remove('active');
      });

      const sectionId = link.dataset.section;
      if (sectionId) {
        const section = document.getElementById(sectionId);
        if (section) {
          section.classList.add('active');
        }
      }

      if (link.textContent.trim() === 'Chat') {
        window.location.href = 'chat.html';
      }
    });
  });

  loadClasses();
  loadBookings();
  loadPayments();

  const createForm = document.getElementById('createClassForm');
  if (createForm) {
    createForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const data = {
        type: document.getElementById('classType').value,
        mode: document.getElementById('classMode').value,
        date: document.getElementById('classDate').value,
        time: document.getElementById('classTime').value,
        duration: document.getElementById('classDuration').value,
        fee: document.getElementById('classFee').value,
        max_seats: document.getElementById('classMaxSeats').value,
        image_url: document.getElementById('classImageUrl').value || null,
        is_featured: document.getElementById('class-featured')?.checked || false
      };

      try {
        const res = await fetch('http://localhost:3000/api/classes/create', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          },
          body: JSON.stringify(data)
        });

        if (!res.ok) {
          const err = await res.json();
          throw new Error(err.msg || 'Failed to create class');
        }

        alert('Class created successfully!');
        createForm.reset();
        document.querySelector('[data-section="my-classes"]').click();
        loadClasses();
      } catch (err) {
        console.error('Create class error:', err);
        alert('Error creating class: ' + err.message);
      }
    });
  }

  const editForm = document.getElementById('editClassForm');
  if (editForm) {
    editForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const id = editForm.dataset.id;
      if (!id) return;

      const data = {
        type: document.getElementById('editClassType').value,
        mode: document.getElementById('editClassMode').value,
        date: document.getElementById('editClassDate').value,
        time: document.getElementById('editClassTime').value,
        duration: document.getElementById('editClassDuration').value,
        fee: document.getElementById('editClassFee').value,
        max_seats: document.getElementById('editClassMaxSeats').value,
        image_url: document.getElementById('editClassImageUrl')?.value.trim() || null,
        is_featured: document.getElementById('edit-class-featured')?.checked || false
      };

      try {
        const res = await fetch(`http://localhost:3000/api/classes/${id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          },
          body: JSON.stringify(data)
        });

        if (!res.ok) {
          const err = await res.json();
          throw new Error(err.msg || 'Failed to update class');
        }

        alert('Class updated successfully!');
        if (typeof closeEditModal === 'function') closeEditModal();
        loadClasses();
      } catch (err) {
        console.error('Update class error:', err);
        alert('Error updating class: ' + err.message);
      }
    });
  }
});

async function loadBookings() {
  try {
    const bookings = await apiFetch('/api/bookings');
    const container = document.getElementById('bookingsContainer');
    if (!container) return;

    container.innerHTML = '';
    container.style.cssText = 'display:grid; grid-template-columns:repeat(2,1fr); gap:1.5rem;';

    if (!bookings || bookings.length === 0) {
      container.innerHTML = '<p class="empty-state" style="grid-column:1/-1;">No bookings for your classes yet.</p>';
      return;
    }

    bookings.forEach(bk => {
      const dateStr = bk.class_date ? bk.class_date.split('T')[0] : 'N/A';
      const timeStr = bk.class_time ? bk.class_time.slice(0, 5) : 'N/A';
      const typeStr = (bk.class_type || 'Class').toUpperCase();
      const isPaid = bk.payment_status === 'completed';
      const isCancelled = bk.status === 'cancelled';

      const card = document.createElement('div');
      card.className = 'class-card';
      card.style.cssText = 'padding: 0; overflow: hidden;';

      card.innerHTML = `
        <div style="background: linear-gradient(135deg, rgba(155,89,182,0.3), rgba(142,68,173,0.2)); padding: 1.2rem 1.5rem; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid rgba(255,255,255,0.08);">
          <div style="display: flex; align-items: center; gap: 0.8rem;">
            <span style="background: ${isPaid ? 'rgba(46,204,113,0.2)' : 'rgba(243,156,18,0.2)'}; border: 1px solid ${isPaid ? '#2ecc71' : '#f39c12'}; color: ${isPaid ? '#2ecc71' : '#f39c12'}; padding: 3px 10px; border-radius: 20px; font-size: 0.75rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;">
              ${isPaid ? '<i class="fas fa-check-circle"></i>' : '<i class="fas fa-clock"></i>'} ${bk.payment_status || 'pending'}
            </span>
            <span style="background: rgba(155,89,182,0.3); color: #d7bdf5; padding: 3px 10px; border-radius: 20px; font-size: 0.75rem; font-weight: 600;">${typeStr}</span>
          </div>
          <span style="font-size: 0.85rem; color: rgba(255,255,255,0.5);">Booking #${bk.id}</span>
        </div>
        <div style="padding: 1.4rem 1.5rem;">
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.8rem; margin-bottom: 1.2rem;">
            <div style="background: rgba(0,0,0,0.2); padding: 0.8rem 1rem; border-radius: 8px;">
              <div style="color: rgba(255,255,255,0.5); font-size: 0.75rem; margin-bottom: 0.3rem; text-transform: uppercase; letter-spacing: 0.5px;"><i class="far fa-calendar-alt"></i> Date</div>
              <div style="font-weight: 600; color: #f0e6ff;">${dateStr}</div>
            </div>
            <div style="background: rgba(0,0,0,0.2); padding: 0.8rem 1rem; border-radius: 8px;">
              <div style="color: rgba(255,255,255,0.5); font-size: 0.75rem; margin-bottom: 0.3rem; text-transform: uppercase; letter-spacing: 0.5px;"><i class="far fa-clock"></i> Time</div>
              <div style="font-weight: 600; color: #f0e6ff;">${timeStr}</div>
            </div>
            <div style="background: rgba(0,0,0,0.2); padding: 0.8rem 1rem; border-radius: 8px;">
              <div style="color: rgba(255,255,255,0.5); font-size: 0.75rem; margin-bottom: 0.3rem; text-transform: uppercase; letter-spacing: 0.5px;"><i class="fas fa-user-graduate"></i> Student ID</div>
              <div style="font-weight: 600; color: #f0e6ff;">${bk.student_id || 'N/A'}</div>
            </div>
            <div style="background: rgba(0,0,0,0.2); padding: 0.8rem 1rem; border-radius: 8px;">
              <div style="color: rgba(255,255,255,0.5); font-size: 0.75rem; margin-bottom: 0.3rem; text-transform: uppercase; letter-spacing: 0.5px;"><i class="fas fa-chalkboard-teacher"></i> Class ID</div>
              <div style="font-weight: 600; color: #f0e6ff;">${bk.class_id || 'N/A'}</div>
            </div>
          </div>
          <div style="display: flex; gap: 0.8rem; flex-wrap: wrap;">
            ${bk.zoom_host_link ? `
              <a href="${bk.zoom_host_link}" target="_blank" style="flex: 1; min-width: 120px; display: flex; align-items: center; justify-content: center; gap: 0.5rem; background: linear-gradient(135deg, #2980b9, #3498db); color: white; padding: 0.7rem 1rem; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 0.9rem; transition: opacity 0.2s;">
                <i class="fas fa-video"></i> Start Zoom
              </a>
            ` : ''}
            <button onclick="cancelBookingInstructor(${bk.id})" ${isCancelled ? 'disabled' : ''} style="flex: 1; min-width: 100px; background: ${isCancelled ? 'rgba(100,100,100,0.2)' : 'rgba(231,76,60,0.15)'}; color: ${isCancelled ? '#888' : '#e74c3c'}; border: 1px solid ${isCancelled ? '#555' : '#e74c3c'}; padding: 0.7rem 1rem; border-radius: 8px; font-weight: 600; font-size: 0.9rem; cursor: ${isCancelled ? 'not-allowed' : 'pointer'}; transition: background 0.2s;">
              <i class="fas fa-ban"></i> ${isCancelled ? 'Cancelled' : 'Cancel'}
            </button>
            <button onclick="rescheduleBookingInstructor(${bk.id})" style="flex: 1; min-width: 100px; background: rgba(155,89,182,0.15); color: #d7bdf5; border: 1px solid rgba(155,89,182,0.5); padding: 0.7rem 1rem; border-radius: 8px; font-weight: 600; font-size: 0.9rem; cursor: pointer; transition: background 0.2s;">
              <i class="fas fa-calendar-alt"></i> Shift
            </button>
          </div>
        </div>
      `;
      container.appendChild(card);
    });
  } catch (err) {
    console.error('Load bookings error:', err);
    const container = document.getElementById('bookingsContainer');
    if (container) container.innerHTML = '<p class="empty-state">Error loading bookings.</p>';
  }
}

async function loadPayments() {
  try {
    const payments = await apiFetch('/api/payments');
    const container = document.getElementById('paymentsContainer');
    if (!container) return;

    container.innerHTML = '';
    container.style.cssText = 'display:grid; grid-template-columns:repeat(2,1fr); gap:1.5rem;';

    if (!payments || payments.length === 0) {
      container.innerHTML = '<p class="empty-state" style="grid-column:1/-1;">No completed payments yet.</p>';
      return;
    }

    const enriched = await Promise.all(payments.map(async (pm) => {
      try {
        const cls = await apiFetch(`/api/classes/${pm.class_id}`);
        return { ...pm, class_fee: pm.fee || cls.fee };
      } catch { return pm; }
    }));

    enriched.forEach(pm => {
      const dateStr = pm.class_date ? pm.class_date.split('T')[0] : 'N/A';
      const timeStr = pm.class_time ? pm.class_time.slice(0, 5) : 'N/A';
      const typeStr = (pm.class_type || 'Class').toUpperCase();
      const feeStr = pm.class_fee || pm.fee || '—';

      const card = document.createElement('div');
      card.className = 'class-card';
      card.style.cssText = 'padding: 0; overflow: hidden;';

      card.innerHTML = `
        <div style="background: linear-gradient(135deg, rgba(39,174,96,0.25), rgba(46,204,113,0.1)); padding: 1.2rem 1.5rem; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid rgba(46,204,113,0.2);">
          <div style="display: flex; align-items: center; gap: 0.8rem;">
            <span style="background: rgba(46,204,113,0.2); border: 1px solid #2ecc71; color: #2ecc71; padding: 4px 12px; border-radius: 20px; font-size: 0.8rem; font-weight: 700; letter-spacing: 0.5px;">
              <i class="fas fa-check-circle"></i> PAID
            </span>
            <span style="background: rgba(155,89,182,0.3); color: #d7bdf5; padding: 3px 10px; border-radius: 20px; font-size: 0.75rem; font-weight: 600;">${typeStr}</span>
          </div>
          <div style="display: flex; align-items: center; gap: 0.5rem; background: rgba(46,204,113,0.1); padding: 0.4rem 0.8rem; border-radius: 8px;">
            <i class="fas fa-money-bill-wave" style="color: #2ecc71; font-size: 1.1rem;"></i>
            <span style="color: #2ecc71; font-weight: 700; font-size: 1rem;">NPR ${feeStr}</span>
          </div>
        </div>
        <div style="padding: 1.4rem 1.5rem;">
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.8rem;">
            <div style="background: rgba(0,0,0,0.2); padding: 0.8rem 1rem; border-radius: 8px;">
              <div style="color: rgba(255,255,255,0.5); font-size: 0.75rem; margin-bottom: 0.3rem; text-transform: uppercase; letter-spacing: 0.5px;"><i class="far fa-calendar-alt"></i> Date</div>
              <div style="font-weight: 600; color: #f0e6ff;">${dateStr}</div>
            </div>
            <div style="background: rgba(0,0,0,0.2); padding: 0.8rem 1rem; border-radius: 8px;">
              <div style="color: rgba(255,255,255,0.5); font-size: 0.75rem; margin-bottom: 0.3rem; text-transform: uppercase; letter-spacing: 0.5px;"><i class="far fa-clock"></i> Time</div>
              <div style="font-weight: 600; color: #f0e6ff;">${timeStr}</div>
            </div>
            <div style="background: rgba(0,0,0,0.2); padding: 0.8rem 1rem; border-radius: 8px;">
              <div style="color: rgba(255,255,255,0.5); font-size: 0.75rem; margin-bottom: 0.3rem; text-transform: uppercase; letter-spacing: 0.5px;"><i class="fas fa-user-graduate"></i> Student ID</div>
              <div style="font-weight: 600; color: #f0e6ff;">${pm.student_id || 'N/A'}</div>
            </div>
            <div style="background: rgba(0,0,0,0.2); padding: 0.8rem 1rem; border-radius: 8px;">
              <div style="color: rgba(255,255,255,0.5); font-size: 0.75rem; margin-bottom: 0.3rem; text-transform: uppercase; letter-spacing: 0.5px;"><i class="fas fa-chalkboard-teacher"></i> Class ID</div>
              <div style="font-weight: 600; color: #f0e6ff;">${pm.class_id || 'N/A'}</div>
            </div>
          </div>
        </div>
      `;
      container.appendChild(card);
    });
  } catch (err) {
    console.error('Load payments error:', err);
    const container = document.getElementById('paymentsContainer');
    if (container) container.innerHTML = '<p class="empty-state">Error loading payments.</p>';
  }
}

async function cancelBookingInstructor(id) {
  if (!confirm('Cancel this booking?')) return;
  try {
    await apiFetch(`/api/bookings/cancel/${id}`, 'PUT');
    alert('Booking cancelled.');
    loadBookings();
  } catch (err) {
    alert('Error cancelling booking: ' + err.message);
  }
}

async function rescheduleBookingInstructor(id) {
  const newClassId = prompt('Enter new class ID to reschedule to:');
  if (newClassId) {
    try {
      await apiFetch(`/api/bookings/reschedule/${id}`, 'PUT', { new_class_id: newClassId });
      alert('Booking rescheduled.');
      loadBookings();
    } catch (err) {
      alert('Error rescheduling: ' + err.message);
    }
  }
}