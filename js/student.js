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

    const pendingBooking = localStorage.getItem('pendingBookingClassId');
    if (pendingBooking) {
        localStorage.removeItem('pendingBookingClassId');
        setTimeout(() => {
            openPaymentModal(pendingBooking);
        }, 300);
    }

    document.getElementById('paymentForm').addEventListener('submit', async e => {
        e.preventDefault();
        const method = document.getElementById('paymentMethod').value;
        if (!method) return alert('Select a payment method');

        try {
            if (method === 'esewa') {
                const urlToFetch = currentAction === 'book' ? '/api/bookings/book' : `/api/bookings/pay/${currentBookingId}`;
                const requestMethod = currentAction === 'book' ? 'POST' : 'PUT';
                const requestBody = currentAction === 'book'
                    ? { class_id: currentClassId, payment_method: 'esewa' }
                    : { payment_method: 'esewa' };

                let bookingId = currentBookingId;

                if (currentAction === 'book') {
                    await apiFetch(urlToFetch, requestMethod, requestBody);
                    const bookings = await apiFetch('/api/bookings');
                    const latestBooking = bookings.sort((a, b) => b.id - a.id).find(b => Number(b.class_id) === Number(currentClassId) && b.payment_status === 'pending');
                    if (!latestBooking) throw new Error('Could not find created booking for eSewa');
                    bookingId = latestBooking.id;
                }

                const formData = await apiFetch('/api/payments/esewa/initiate', 'POST', { booking_id: bookingId });

                const form = document.createElement('form');
                form.method = 'POST';
                form.action = 'https://rc-epay.esewa.com.np/api/epay/main/v2/form';

                for (const key in formData) {
                    const input = document.createElement('input');
                    input.type = 'hidden';
                    input.name = key;
                    input.value = formData[key];
                    form.appendChild(input);
                }

                document.body.appendChild(form);
                form.submit();
                return;
            } else {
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
            }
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
    currentClassId = classId ? Number(classId) : null;
    currentBookingId = bookingId ? Number(bookingId) : null;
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

        const bookedIds = new Set(myBookings.map(b => b.class_id));
        const now = new Date();

        const upcoming = allClasses.filter(cls => {
            let dateStr = cls.date;
            if (dateStr && dateStr.includes('T')) dateStr = dateStr.split('T')[0];
            const timeStr = cls.time ? cls.time.slice(0, 5) : '00:00';
            const classDT = new Date(`${dateStr}T${timeStr}:00`);
            const isFuture = !isNaN(classDT.getTime()) && classDT > now;
            const notBooked = !bookedIds.has(cls.id);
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
          <h3>${cls.type} &bull; ${cls.mode}</h3>
          <p><strong>Date:</strong> ${cls.date ? cls.date.split('T')[0] : 'N/A'}</p>
          <p><strong>Time:</strong> ${cls.time ? cls.time.slice(0, 5) : 'N/A'}</p>
          <p><strong>Fee:</strong> NPR ${cls.fee || '0'}</p>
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
        container.style.cssText = 'display:grid; grid-template-columns:repeat(auto-fill, minmax(310px, 1fr)); gap:1.5rem;';

        if (bookings.length === 0) {
            container.innerHTML = '<p class="empty-state" style="grid-column:1/-1;">No bookings yet. Check upcoming classes!</p>';
            return;
        }

        const enriched = await Promise.all(bookings.map(async (b) => {
            try {
                const cls = await apiFetch(`/api/classes/${b.class_id}`);
                return {
                    ...b,
                    class_type: cls.type,
                    class_date: cls.date,
                    class_time: cls.time,
                    class_fee: cls.fee,
                    zoom_join_link: b.zoom_meeting_link || cls.zoom_meeting_link
                };
            } catch {
                return b;
            }
        }));

        const now = new Date();

        enriched.forEach(b => {
            const dateStr = b.class_date ? b.class_date.split('T')[0] : null;
            const timeStr = b.class_time ? b.class_time.slice(0, 5) : null;
            const classDT = dateStr && timeStr ? new Date(`${dateStr}T${timeStr}:00`) : null;
            const isExpired = classDT && !isNaN(classDT.getTime()) && classDT < now;
            const isCancelled = b.status === 'cancelled';
            const isPaid = b.payment_status === 'completed';
            const typeStr = (b.class_type || 'Class').toUpperCase();

            const statusColor = isCancelled ? '#e74c3c' : isExpired ? '#7f8c8d' : '#2ecc71';
            const statusLabel = isCancelled ? 'CANCELLED' : isExpired ? 'EXPIRED' : b.status.toUpperCase();
            const payColor = isPaid ? '#2ecc71' : '#f39c12';

            const card = document.createElement('div');
            card.className = 'class-card';
            card.style.cssText = `padding:0; overflow:hidden; ${isExpired || isCancelled ? 'opacity:0.75; filter:grayscale(20%);' : ''}`;

            card.innerHTML = `
        <div style="background:linear-gradient(135deg, rgba(155,89,182,0.25), rgba(142,68,173,0.15)); padding:1.1rem 1.4rem; display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid rgba(255,255,255,0.08);">
          <div style="display:flex; align-items:center; gap:0.6rem; flex-wrap:wrap;">
            <span style="background:rgba(155,89,182,0.35); color:#d7bdf5; padding:3px 10px; border-radius:20px; font-size:0.75rem; font-weight:700; letter-spacing:0.4px;">${typeStr}</span>
            <span style="background:${isExpired ? 'rgba(127,140,141,0.25)' : isCancelled ? 'rgba(231,76,60,0.2)' : 'rgba(46,204,113,0.2)'}; border:1px solid ${statusColor}; color:${statusColor}; padding:3px 10px; border-radius:20px; font-size:0.75rem; font-weight:700;">
              ${isExpired ? '<i class="fas fa-history"></i>' : isCancelled ? '<i class="fas fa-times-circle"></i>' : '<i class="fas fa-check-circle"></i>'} ${statusLabel}
            </span>
          </div>
          <span style="font-size:0.78rem; color:rgba(255,255,255,0.4);">Booking #${b.id}</span>
        </div>
        <div style="padding:1.2rem 1.4rem;">
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:0.7rem; margin-bottom:1.1rem;">
            <div style="background:rgba(0,0,0,0.2); padding:0.7rem 0.9rem; border-radius:8px;">
              <div style="color:rgba(255,255,255,0.45); font-size:0.7rem; margin-bottom:0.25rem; text-transform:uppercase; letter-spacing:0.5px;"><i class="far fa-calendar-alt"></i> Date</div>
              <div style="font-weight:600; color:#f0e6ff; font-size:0.88rem;">${dateStr || 'N/A'}</div>
            </div>
            <div style="background:rgba(0,0,0,0.2); padding:0.7rem 0.9rem; border-radius:8px;">
              <div style="color:rgba(255,255,255,0.45); font-size:0.7rem; margin-bottom:0.25rem; text-transform:uppercase; letter-spacing:0.5px;"><i class="far fa-clock"></i> Time</div>
              <div style="font-weight:600; color:#f0e6ff; font-size:0.88rem;">${timeStr || 'N/A'}</div>
            </div>
            <div style="background:rgba(0,0,0,0.2); padding:0.7rem 0.9rem; border-radius:8px;">
              <div style="color:rgba(255,255,255,0.45); font-size:0.7rem; margin-bottom:0.25rem; text-transform:uppercase; letter-spacing:0.5px;"><i class="fas fa-money-bill-wave"></i> Fee</div>
              <div style="font-weight:700; color:#a29bfe; font-size:0.9rem;">NPR ${b.class_fee || '—'}</div>
            </div>
            <div style="background:rgba(0,0,0,0.2); padding:0.7rem 0.9rem; border-radius:8px;">
              <div style="color:rgba(255,255,255,0.45); font-size:0.7rem; margin-bottom:0.25rem; text-transform:uppercase; letter-spacing:0.5px;"><i class="fas fa-credit-card"></i> Payment</div>
              <div style="font-weight:700; color:${payColor}; font-size:0.88rem;">${b.payment_status.toUpperCase()}</div>
            </div>
          </div>
          ${!isExpired && !isCancelled ? `
          <div style="display:flex; gap:0.7rem; flex-wrap:wrap;">
            ${b.payment_status === 'pending' ? `
              <button onclick="openPaymentModal(null, ${b.id})" style="flex:1; min-width:100px; background:linear-gradient(135deg,#8e44ad,#9b59b6); color:#fff; border:none; padding:0.7rem 1rem; border-radius:8px; font-weight:700; font-size:0.88rem; cursor:pointer;">
                <i class="fas fa-credit-card"></i> Pay Now
              </button>
            ` : ''}
            ${isPaid && b.zoom_join_link ? `
              <a href="${b.zoom_join_link}" target="_blank" style="flex:1; min-width:100px; display:flex; align-items:center; justify-content:center; gap:0.4rem; background:linear-gradient(135deg,#2980b9,#3498db); color:#fff; padding:0.7rem 1rem; border-radius:8px; font-weight:700; font-size:0.88rem; text-decoration:none;">
                <i class="fas fa-video"></i> Join Zoom
              </a>
            ` : ''}
            <button onclick="cancelBooking(${b.id})" style="flex:1; min-width:90px; background:rgba(231,76,60,0.12); color:#e74c3c; border:1px solid #e74c3c; padding:0.7rem 1rem; border-radius:8px; font-weight:700; font-size:0.88rem; cursor:pointer;">
              <i class="fas fa-ban"></i> Cancel
            </button>
          </div>
          ` : `
          <div style="text-align:center; padding:0.6rem 0.5rem; background:rgba(0,0,0,0.15); border-radius:8px; color:rgba(255,255,255,0.35); font-size:0.82rem; font-style:italic; pointer-events:none;">
            ${isExpired ? '<i class="fas fa-lock"></i> Class has ended — no actions available' : '<i class="fas fa-times-circle"></i> Booking cancelled'}
          </div>
          `}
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
        const [bookings, myFeedback] = await Promise.all([
            apiFetch('/api/bookings'),
            apiFetch('/api/feedback/my-feedback').catch(() => [])
        ]);

        const now = new Date();
        const completed = [];

        for (const b of bookings) {
            try {
                const cls = await apiFetch(`/api/classes/${b.class_id}`);
                const dateStr = cls.date ? cls.date.split('T')[0] : null;
                const timeStr = cls.time ? cls.time.slice(0, 5) : '00:00';
                const classDT = new Date(`${dateStr}T${timeStr}:00`);
                const isPast = !isNaN(classDT.getTime()) && classDT < now;

                if (isPast && b.payment_status === 'completed' && b.status !== 'cancelled') {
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

        const uniqueCompleted = completed.filter((c, index, self) =>
            index === self.findIndex((t) => (t.class_id === c.class_id))
        );

        uniqueCompleted.forEach(b => {
            const dateDisplay = b.class.date ? b.class.date.split('T')[0] : 'Unknown';
            const existingFeedback = myFeedback.find(f => f.class_id === b.class_id);

            const card = document.createElement('div');
            card.className = 'class-card feedback-card';

            if (existingFeedback) {
                let starsHtml = '';
                for (let i = 1; i <= 5; i++) {
                    starsHtml += i <= existingFeedback.rating
                        ? '<i class="fas fa-star" style="color:#f1c40f;"></i>'
                        : '<i class="far fa-star" style="color:#f1c40f;"></i>';
                }

                card.innerHTML = `
          <h3>${b.class.type || 'Class'} #${b.class_id}</h3>
          <p>Date: ${dateDisplay}</p>
          <div style="margin-top: 1rem; padding: 1rem; background: rgba(255,255,255,0.05); border-radius: 8px;">
            <div style="margin-bottom: 0.5rem; font-size: 1.2rem;">${starsHtml}</div>
            <p style="font-style: italic; color: #d7bdf5;">"${existingFeedback.comment}"</p>
          </div>
        `;
            } else {
                card.innerHTML = `
          <h3>${b.class.type || 'Class'} #${b.class_id}</h3>
          <p>Date: ${dateDisplay}</p>
          <button class="btn-feedback" onclick="openFeedbackModal(${b.class_id})" style="margin-top: 1rem;">
            <i class="fas fa-star"></i> Rate &amp; Comment
          </button>
        `;
            }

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