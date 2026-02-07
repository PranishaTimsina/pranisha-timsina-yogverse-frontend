document.addEventListener('DOMContentLoaded', () => {
  checkAuth();
  if (localStorage.getItem('role') !== 'instructor') {
    alert('Access denied. Instructor only.');
    return window.location.href = 'index.html';
  }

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
        video_link: document.getElementById('classVideoLink').value || null,
        image_url: document.getElementById('classImageUrl').value || null
      };

      console.log('Creating class with data:', data);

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
});