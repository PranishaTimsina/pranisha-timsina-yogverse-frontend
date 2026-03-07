let currentBookingId = null;

document.addEventListener('DOMContentLoaded', () => {
    checkAuth();
    loadBookings();
});

async function loadBookings() {
    try {
        const bookings = await apiFetch('/api/bookings');
        const container = document.getElementById('bookingsContainer');
        if (container) {
            container.innerHTML = '';

            if (bookings.length === 0) {
                container.innerHTML = '<p class="empty-state">No bookings found for your classes.</p>';
                return;
            }

            bookings.forEach(bk => {
                const dateStr = bk.class_date ? bk.class_date.split('T')[0] : 'N/A';
                const timeStr = bk.class_time ? bk.class_time.slice(0, 5) : 'N/A';
                const typeStr = bk.class_type ? bk.class_type.toUpperCase() : 'CLASS';

                const card = document.createElement('div');
                card.className = 'class-card';
                card.style.padding = '1.8rem';
                card.innerHTML = `
          <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 1rem;">
            <div>
              <span class="tag" style="background: #9b59b6; color: white; margin-bottom: 0.5rem;">${typeStr}</span>
              <h3 style="margin-top: 0.5rem;">Booking #${bk.id}</h3>
            </div>
            <i class="fas fa-calendar-check" style="font-size: 2rem; color: #d7bdf5; opacity: 0.5;"></i>
          </div>
          <div style="background: rgba(0,0,0,0.2); padding: 1rem; border-radius: 8px; margin-bottom: 1rem;">
            <p style="margin-bottom: 0.5rem; color: #d7bdf5;"><strong><i class="far fa-clock"></i> Scheduled:</strong> ${dateStr} at ${timeStr}</p>
            <p><strong><i class="fas fa-chalkboard-teacher"></i> Class ID:</strong> ${bk.class_id}</p>
          </div>
          <div style="display: flex; justify-content: space-between; align-items: center; border-top: 1px solid rgba(255,255,255,0.1); padding-top: 1rem; margin-bottom: 1rem;">
            <p style="margin: 0; display:flex; flex-direction:column; gap:0.2rem;">
              <span style="color: #d7bdf5; font-size: 0.85rem;">Booking Status</span>
              <span class="status ${bk.status}">${bk.status}</span>
            </p>
            <p style="margin: 0; display:flex; flex-direction:column; gap:0.2rem; text-align:right;">
              <span style="color: #d7bdf5; font-size: 0.85rem;">Payment</span>
              <span class="status ${bk.payment_status}">${bk.payment_status}</span>
            </p>
          </div>
          <div class="booking-actions" style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
            ${bk.zoom_host_link ? `<a href="${bk.zoom_host_link}" target="_blank" class="btn-book" style="text-decoration: none; flex: 1; text-align: center;"><i class="fas fa-video"></i> Start Zoom</a>` : ''}
            <button class="btn-cancel" style="flex: 1;" onclick="cancelBooking(${bk.id})"><i class="fas fa-ban"></i> Cancel</button>
            <button class="btn-primary" style="padding: 0.8rem 1rem; font-size: 0.9rem; flex: 1;" onclick="rescheduleBooking(${bk.id})"><i class="fas fa-calendar-alt"></i> Shift</button>
          </div>
        `;
                container.appendChild(card);
            });
        }
    } catch (err) {
        alert('Error loading bookings');
    }
}

async function cancelBooking(id) {
    if (confirm('Cancel booking?')) {
        try {
            await apiFetch(`/api/bookings/cancel/${id}`, 'PUT');
            alert('Cancelled');
            loadBookings();
        } catch (err) {
            alert('Error cancelling');
        }
    }
}

async function rescheduleBooking(id) {
    const newClassId = prompt('Enter new class ID to reschedule to:');
    if (newClassId) {
        try {
            await apiFetch(`/api/bookings/reschedule/${id}`, 'PUT', { new_class_id: newClassId });
            alert('Rescheduled');
            loadBookings();
        } catch (err) {
            alert('Error rescheduling');
        }
    }
}