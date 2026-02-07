let currentAction = null;
let currentClassId = null;
let currentBookingId = null;

document.addEventListener('DOMContentLoaded', () => {
  checkAuth();
  if (localStorage.getItem('role') !== 'student') {
    window.location.href = 'index.html';
    return;
  }

  document.querySelectorAll('.sidebar-link').forEach(link => {
    link.addEventListener('click', e => {
      if (link.href.endsWith('#')) e.preventDefault();
      document.querySelectorAll('.sidebar-link').forEach(l => l.classList.remove('active'));
      link.classList.add('active');
      document.querySelectorAll('.dashboard-section').forEach(s => s.classList.remove('active'));
      const target = link.dataset.section;
      if (target) document.getElementById(target).classList.add('active');
    });
  });

  loadUpcomingClasses();
  loadMyBookings();
  loadCompletedClassesForFeedback();

  document.getElementById('paymentForm').addEventListener('submit', async e => {
    e.preventDefault();
    const method = document.getElementById('paymentMethod').value;
    if (!method) return alert('Select a payment method');

    try {
      if (currentAction === 'book') {
        await apiFetch('/api/bookings/book', 'POST', {
          class_id: currentClassId,
          payment_method: method
        });
        alert('Class booked successfully!');
      } else if (currentAction === 'pay') {
        await apiFetch(`/api/bookings/pay/${currentBookingId}`, 'PUT', {
          payment_method: method
        });
        alert('Payment completed!');
      }
      closeModal('paymentModal');
      loadUpcomingClasses();
      loadMyBookings();
    } catch (err) {
      alert('Payment error: ' + (err.message || 'Failed to process'));
    }
  });

  document.querySelectorAll('.rating-stars i').forEach(star => {
    star.addEventListener('click', () => {
      const value = star.dataset.value;
      document.getElementById('rating').value = value;
      document.querySelectorAll('.rating-stars i').forEach(s => {
        s.className = s.dataset.value <= value ? 'fas fa-star' : 'far fa-star';
      });
    });
  });

  document.getElementById('feedbackForm').addEventListener('submit', async e => {
    e.preventDefault();
    const rating = document.getElementById('rating').value;
    const comment = document.getElementById('comment').value.trim();

    if (!rating) return alert('Select rating');
    if (!comment) return alert('Write comment');

    try {
      await apiFetch('/api/feedback/add', 'POST', {
        class_id: currentClassId,
        rating: parseInt(rating),
        comment
      });
      alert('Feedback submitted!');
      closeModal('feedbackModal');
      loadCompletedClassesForFeedback();
    } catch (err) {
      alert('Feedback error: ' + err.message);
    }
  });
});

function openPaymentModal(classId = null, bookingId = null) {
  currentAction = classId ? 'book' : 'pay';
  currentClassId = classId;
  currentBookingId = bookingId;
  document.getElementById('paymentModal').style.display = 'flex';
}

function openFeedbackModal(classId) {
  currentClassId = classId;
  document.getElementById('rating').value = '';
  document.getElementById('comment').value = '';
  document.querySelectorAll('.rating-stars i').forEach(s => s.className = 'far fa-star');
  document.getElementById('feedbackModal').style.display = 'flex';
}

function closeModal(id) {
  document.getElementById(id).style.display = 'none';
}

async function loadUpcomingClasses() {
  const container = document.getElementById('upcomingClassesContainer');
  container.innerHTML = '<div class="loading"><i class="fas fa-spinner fa-spin"></i> Loading upcoming classes...</div>';

  try {
    const [allClasses, myBookings] = await Promise.all([
      apiFetch('/api/classes'),
      apiFetch('/api/bookings')
    ]);

    console.log('All classes:', allClasses);
    console.log('My bookings:', myBookings);

    const bookedIds = new Set(myBookings.map(b => b.class_id));
    const now = new Date();

    const upcoming = allClasses.filter(cls => {
      let dateStr = cls.date;
      if (dateStr && dateStr.includes('T')) dateStr = dateStr.split('T')[0];

      const timeStr = cls.time ? cls.time.slice(0,5) : '00:00';
      const classDT = new Date(`${dateStr}T${timeStr}:00`);

      const isFuture = !isNaN(classDT.getTime()) && classDT > now;
      const notBooked = !bookedIds.has(cls.id);

      console.log(`Class ${cls.id} (${cls.type}): Date=${dateStr}, Time=${timeStr}, Future=${isFuture}, Not Booked=${notBooked}`);

      return isFuture && notBooked;
    });

    container.innerHTML = '';
    if (upcoming.length === 0) {
      container.innerHTML = '<p class="empty-state">No upcoming classes available.</p>';
      return;
    }

    upcoming.forEach(cls => {
      const card = document.createElement('div');
      card.className = 'class-card';
      card.innerHTML = `
        <img src="${cls.image_url || 'https://images.pexels.com/photos/3822904/pexels-photo-3822904.jpeg'}" alt="${cls.type}">
        <div class="class-info">
          <span class="tag">${cls.type}</span>
          <h3>${cls.type} • ${cls.mode}</h3>
          <p><strong>Date:</strong> ${cls.date ? cls.date.split('T')[0] : 'N/A'}</p>
          <p><strong>Time:</strong> ${cls.time ? cls.time.slice(0,5) : 'N/A'}</p>
          <p><strong>Fee:</strong> $${cls.fee || '0'}</p>
          <p><strong>Spots:</strong> ${cls.max_seats || 'N/A'}</p>
          <button class="btn-book" onclick="openPaymentModal(${cls.id})">
            <i class="fas fa-ticket-alt"></i> Book Now
          </button>
        </div>
      `;
      container.appendChild(card);
    });
  } catch (err) {
    container.innerHTML = `<p class="error">Error loading upcoming classes: ${err.message}</p>`;
    console.error('Upcoming classes error:', err);
  }
}

async function loadMyBookings() {
  const container = document.getElementById('bookingsContainer');
  container.innerHTML = '<div class="loading"><i class="fas fa-spinner fa-spin"></i> Loading your bookings...</div>';

  try {
    const bookings = await apiFetch('/api/bookings');
    container.innerHTML = '';
    if (bookings.length === 0) {
      container.innerHTML = '<p class="empty-state">No bookings yet. Check upcoming classes!</p>';
      return;
    }

    bookings.forEach(b => {
      const card = document.createElement('div');
      card.className = 'booking-card';
      card.innerHTML = `
        <h3>Booking #${b.id}</h3>
        <p>Class ID: ${b.class_id}</p>
        <p>Status: <span class="status ${b.status}">${b.status}</span></p>
        <p>Payment: <span class="status ${b.payment_status}">${b.payment_status}</span></p>
        <div class="booking-actions">
          ${b.payment_status === 'pending' ? `
            <button class="btn-pay" onclick="openPaymentModal(null, ${b.id})">
              <i class="fas fa-credit-card"></i> Pay Now
            </button>
          ` : ''}
          <button class="btn-cancel" onclick="cancelBooking(${b.id})">
            <i class="fas fa-ban"></i> Cancel
          </button>
        </div>
      `;
      container.appendChild(card);
    });
  } catch (err) {
    container.innerHTML = `<p class="error">Error loading bookings: ${err.message}</p>`;
    console.error('Bookings error:', err);
  }
}

async function loadCompletedClassesForFeedback() {
  const container = document.getElementById('completedClassesContainer');
  container.innerHTML = '<div class="loading"><i class="fas fa-spinner fa-spin"></i> Loading completed classes...</div>';

  try {
    const bookings = await apiFetch('/api/bookings');
    const now = new Date();

    const completed = [];
    for (const b of bookings) {
      try {
        const cls = await apiFetch(`/api/classes/${b.class_id}`);
        const dateStr = cls.date ? cls.date.split('T')[0] : null;
        const timeStr = cls.time ? cls.time.slice(0,5) : '00:00';

        const classDT = new Date(`${dateStr}T${timeStr}:00`);
        const isPast = !isNaN(classDT.getTime()) && classDT < now;

        console.log(`Feedback check - Booking ${b.id}, Class ${b.class_id}: Date=${dateStr}, Time=${timeStr}, Past=${isPast}`);

        if (isPast && b.status === 'booked') {
          completed.push({ ...b, class: cls });
        }
      } catch (fetchErr) {
        console.warn(`Failed to fetch class ${b.class_id}:`, fetchErr);
      }
    }

    container.innerHTML = '';
    if (completed.length === 0) {
      container.innerHTML = '<p class="empty-state">No completed classes to review yet.</p>';
      return;
    }

    completed.forEach(b => {
      const dateDisplay = b.class.date ? b.class.date.split('T')[0] : 'Unknown';
      const card = document.createElement('div');
      card.className = 'class-card feedback-card';
      card.innerHTML = `
        <h3>${b.class.type || 'Class'} #${b.class_id}</h3>
        <p>Date: ${dateDisplay}</p>
        <button class="btn-feedback" onclick="openFeedbackModal(${b.class_id})">
          <i class="fas fa-star"></i> Rate & Comment
        </button>
      `;
      container.appendChild(card);
    });
  } catch (err) {
    container.innerHTML = `<p class="error">Error loading completed classes: ${err.message}</p>`;
    console.error('Feedback classes error:', err);
  }
}

async function cancelBooking(id) {
  if (!confirm('Cancel this booking?')) return;
  try {
    await apiFetch(`/api/bookings/cancel/${id}`, 'PUT');
    alert('Booking cancelled!');
    loadMyBookings();
    loadUpcomingClasses();
  } catch (err) {
    alert('Cancel error: ' + err.message);
  }
}