document.addEventListener('DOMContentLoaded', () => {
    checkAuth();
    loadFeedbackClasses();
});

async function loadFeedbackClasses() {
    const container = document.getElementById('feedbackContainer');
    container.innerHTML = '<p class="empty-state">Loading classes for feedback...</p>';

    try {
        const bookings = await apiFetch('/api/bookings/my');
        const today = new Date().toISOString().split('T')[0];

        const expired = [];
        for (let bk of bookings) {
            const cls = await apiFetch('/api/classes/' + bk.class_id);
            if (cls.date < today) {
                expired.push({ ...bk, class_name: cls.type });
            }
        }

        container.innerHTML = '';
        if (expired.length === 0) {
            container.innerHTML = '<p class="empty-state">No classes available for feedback yet.</p>';
            return;
        }

        expired.forEach(item => {
            const card = document.createElement('div');
            card.className = 'feedback-card';
            card.innerHTML = `
        <h3>${item.class_name} Booking #${item.id}</h3>
        <p>Date: ${new Date(item.date).toLocaleDateString()}</p>
        <button onclick="showFeedbackModal(${item.class_id})">Leave Feedback</button>
      `;
            container.appendChild(card);
        });
    } catch (err) {
        container.innerHTML = '<p class="empty-state">Error loading feedback classes: ' + err.message + '</p>';
        console.error(err);
    }
}

async function submitFeedback() {
    const rating = document.querySelector('input[name="rating"]:checked')?.value;
    const comment = document.getElementById('feedbackComment').value.trim();

    if (!rating) return alert('Please select a rating');
    if (!comment) return alert('Please write a comment');

    try {
        await apiFetch('/api/feedback/add', 'POST', { class_id: currentClassId, rating, comment });
        alert('Feedback submitted successfully!');
        closeModal('feedbackModal');
        loadFeedbackClasses();
    } catch (err) {
        alert('Error submitting feedback: ' + err.message);
    }
}