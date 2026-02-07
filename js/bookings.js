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
      bookings.forEach(bk => {
        const card = document.createElement('div');
        card.className = 'booking-card';
        card.innerHTML = `
          <h3>Booking #${bk.id}</h3>
          <p>Class ID: ${bk.class_id} | Status: ${bk.status}</p>
          <p>Payment: ${bk.payment_status}</p>
          ${bk.payment_status === 'pending' ? `` : ''}
          <button onclick="cancelBooking(${bk.id})">Cancel</button>
          <button onclick="rescheduleBooking(${bk.id})">Reschedule</button>
        `;
        container.appendChild(card);
      });
    }
  } catch (err) {
    alert('Error loading bookings');
  }
}

function showPaymentOptions(bookingId) {
  currentBookingId = bookingId;
  document.getElementById('paymentModal').style.display = 'flex';
}

async function confirmPayment() {
  const method = document.getElementById('paymentMethod').value;
  if (!method) {
    alert('Please select a payment method');
    return;
  }

  try {
    await apiFetch('/api/payments/simulate', 'POST', { booking_id: currentBookingId });
    alert('Payment successful');
    closePaymentModal();
    loadBookings();
  } catch (err) {
    alert('Error paying');
  }
}

function closePaymentModal() {
  document.getElementById('paymentModal').style.display = 'none';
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