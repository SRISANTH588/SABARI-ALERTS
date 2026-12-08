// app.js - Sabarimala Ticket Tracker Frontend

let allTickets = [];

// ---------- Init ----------
window.addEventListener('load', () => {
  initFirebase();
  loadTickets();
  loadRecentReleases();
  listenForNewReleases();
});

// ---------- Load Tickets from Firestore ----------
async function loadTickets() {
  try {
    const snapshot = await db.collection('tickets').orderBy('date').get();
    allTickets = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    renderTickets(allTickets);
    updateStats(allTickets);
  } catch (e) {
    document.getElementById('ticketsGrid').innerHTML = `<div class="loading">Failed to load tickets. Check Firebase config.</div>`;
  }
}

// ---------- Render Tickets ----------
function renderTickets(tickets) {
  const grid = document.getElementById('ticketsGrid');
  if (!tickets.length) {
    grid.innerHTML = `<div class="loading">No tickets found.</div>`;
    return;
  }

  grid.innerHTML = tickets.map(t => {
    const dateObj = new Date(t.date);
    const day = dateObj.toLocaleDateString('en-IN', { weekday: 'long' });
    const formattedDate = dateObj.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

    return `
      <div class="ticket-card ${t.status}">
        <div class="ticket-date">${formattedDate}</div>
        <div class="ticket-day">${day}</div>
        <div class="ticket-count">${t.available ?? '--'}</div>
        <div class="ticket-count-label">tickets available</div>
        <span class="ticket-status status-${t.status}">${formatStatus(t.status)}</span>
      </div>
    `;
  }).join('');
}

// ---------- Update Stats ----------
function updateStats(tickets) {
  const total = tickets.reduce((sum, t) => sum + (t.available || 0), 0);
  const openDates = tickets.filter(t => t.status !== 'sold_out').length;
  document.getElementById('totalAvailable').textContent = total.toLocaleString();
  document.getElementById('totalDates').textContent = openDates;
  document.getElementById('lastUpdated').textContent = new Date().toLocaleTimeString('en-IN');
}

// ---------- Load Recent Releases ----------
async function loadRecentReleases() {
  try {
    const snapshot = await db.collection('releases')
      .orderBy('releasedAt', 'desc')
      .limit(10)
      .get();

    const list = document.getElementById('recentReleases');
    if (snapshot.empty) {
      list.innerHTML = `<div class="loading">No recent releases.</div>`;
      return;
    }

    list.innerHTML = snapshot.docs.map(doc => {
      const r = doc.data();
      const time = r.releasedAt?.toDate
        ? r.releasedAt.toDate().toLocaleString('en-IN')
        : 'Unknown time';
      return `
        <div class="release-item">
          <div class="release-info">
            <h4>📅 ${r.date} — ${r.count} tickets released</h4>
            <p>${time}</p>
          </div>
          <span class="release-badge">NEW</span>
        </div>
      `;
    }).join('');
  } catch (e) {
    document.getElementById('recentReleases').innerHTML = `<div class="loading">Failed to load releases.</div>`;
  }
}

// ---------- Real-time Listener for New Releases ----------
function listenForNewReleases() {
  db.collection('releases')
    .orderBy('releasedAt', 'desc')
    .limit(1)
    .onSnapshot(snapshot => {
      snapshot.docChanges().forEach(change => {
        if (change.type === 'added') {
          const r = change.doc.data();
          showToast(`🎉 New tickets released for ${r.date}! (${r.count} slots)`);
          loadTickets();
          loadRecentReleases();
        }
      });
    });
}

// ---------- Filter ----------
function filterTickets() {
  const dateVal = document.getElementById('filterDate').value;
  const statusVal = document.getElementById('filterStatus').value;

  let filtered = allTickets;

  if (dateVal) {
    filtered = filtered.filter(t => t.date === dateVal);
  }
  if (statusVal !== 'all') {
    filtered = filtered.filter(t => t.status === statusVal);
  }

  renderTickets(filtered);
}

// ---------- Refresh ----------
function refreshTickets() {
  showToast('🔄 Refreshing...');
  loadTickets();
  loadRecentReleases();
}

// ---------- Subscribe to Push Notifications ----------
async function subscribeNotifications() {
  const btn = document.getElementById('notifyBtn');

  if (!('Notification' in window)) {
    showToast('❌ Notifications not supported in this browser.');
    return;
  }

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    showToast('❌ Notification permission denied.');
    return;
  }

  try {
    const token = await messaging.getToken({ vapidKey: VAPID_KEY });
    if (token) {
      await db.collection('fcm_tokens').doc(token).set({
        token,
        subscribedAt: firebase.firestore.FieldValue.serverTimestamp()
      });
      btn.textContent = '✅ Notifications Enabled';
      btn.classList.add('subscribed');
      showToast('🔔 You will be notified when tickets are released!');
    }
  } catch (e) {
    showToast('❌ Failed to enable notifications. Check VAPID key.');
  }
}

// ---------- Toast ----------
function showToast(msg) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.classList.remove('hidden');
  setTimeout(() => toast.classList.add('hidden'), 4000);
}

// ---------- Helpers ----------
function formatStatus(status) {
  return { available: '✅ Available', limited: '⚠️ Limited', sold_out: '❌ Sold Out' }[status] || status;
}
