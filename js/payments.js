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

            if (payments.length === 0) {
                container.innerHTML = '<p class="empty-state">No completed payments yet.</p>';
                return;
            }

            payments.forEach(pm => {
                const dateStr = pm.class_date ? pm.class_date.split('T')[0] : 'N/A';
                const timeStr = pm.class_time ? pm.class_time.slice(0, 5) : 'N/A';
                const typeStr = pm.class_type ? pm.class_type.toUpperCase() : 'CLASS';

                const card = document.createElement('div');
                card.className = 'class-card';
                card.style.padding = '1.8rem';
                card.innerHTML = `
          <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 1rem;">
            <div>
              <span class="tag" style="background: #27ae60; color: white; margin-bottom: 0.5rem;"><i class="fas fa-check-circle"></i> PAID</span>
              <h3 style="margin-top: 0.5rem;">${typeStr} Booking #${pm.id}</h3>
            </div>
            <i class="fas fa-money-bill-wave" style="font-size: 2rem; color: #d7bdf5; opacity: 0.5;"></i>
          </div>
          <div style="background: rgba(0,0,0,0.2); padding: 1rem; border-radius: 8px; margin-bottom: 1rem;">
            <p style="margin-bottom: 0.5rem; color: #d7bdf5;"><strong><i class="far fa-clock"></i> Scheduled:</strong> ${dateStr} at ${timeStr}</p>
            <p style="margin-bottom: 0.5rem;"><strong><i class="fas fa-user"></i> Student ID:</strong> ${pm.student_id}</p>
            <p><strong><i class="fas fa-chalkboard-teacher"></i> Class ID:</strong> ${pm.class_id}</p>
          </div>
          <div style="display: flex; justify-content: space-between; align-items: center; border-top: 1px solid rgba(255,255,255,0.1); padding-top: 1rem;">
            <span style="color: #d7bdf5; font-size: 0.9rem;">Payment Status</span>
            <span style="font-weight: bold; color: #2ecc71;">Completed</span>
          </div>
        `;
                container.appendChild(card);
            });
        }
    } catch (err) {
        alert('Error loading payments');
    }
}