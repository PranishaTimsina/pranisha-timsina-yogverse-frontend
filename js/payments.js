document.addEventListener('DOMContentLoaded', () => {
  if (localStorage.getItem('role') === 'instructor') {
    loadPayments();
  }
});

async function loadPayments() {
  try {
    const payments = await apiFetch('/api/payments');
    const container = document.getElementById('paymentsContainer');
    if (container) {
      container.innerHTML = '';
      payments.forEach(pm => {
        const card = document.createElement('div');
        card.className = 'card';
        card.innerHTML = `
          <h3>Payment for Booking ${pm.id}</h3>
          <p>Student ID: ${pm.student_id} | Class ID: ${pm.class_id}</p>
          <p>Status: Completed</p>
        `;
        container.appendChild(card);
      });
    }
  } catch (err) {
    alert('Error loading payments');
  }
}