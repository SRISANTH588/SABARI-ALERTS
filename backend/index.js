// index.js - Main entry point, runs scraper on schedule

const cron = require('node-cron');
const { scrapeTickets } = require('./scraper');
const { notifyAllUsers } = require('./notify');
const { db } = require('./firebaseAdmin');

// Store previous ticket state to detect new releases
let previousTickets = {};

async function run() {
  console.log(`\n========== Sabarimala Ticket Checker ==========`);
  console.log(`Time: ${new Date().toLocaleString('en-IN')}`);

  const tickets = await scrapeTickets();

  if (!tickets.length) {
    console.log('[Main] No tickets scraped. Skipping update.');
    return;
  }

  const batch = db.batch();
  const newReleases = [];

  for (const ticket of tickets) {
    const ref = db.collection('tickets').doc(ticket.date);
    const prev = previousTickets[ticket.date];

    // Detect new release: previously sold out or not seen, now available
    const isNewRelease = ticket.available > 0 &&
      (!prev || prev.available === 0) &&
      ticket.status !== 'sold_out';

    if (isNewRelease) {
      newReleases.push(ticket);

      // Log to releases collection
      await db.collection('releases').add({
        date: ticket.date,
        count: ticket.available,
        releasedAt: new Date()
      });

      console.log(`[Main] 🎉 New release detected: ${ticket.date} — ${ticket.available} tickets`);
    }

    batch.set(ref, {
      date: ticket.date,
      available: ticket.available,
      status: ticket.status,
      updatedAt: new Date()
    }, { merge: true });

    previousTickets[ticket.date] = ticket;
  }

  await batch.commit();
  console.log(`[Main] ✅ Firestore updated with ${tickets.length} ticket entries`);

  // Send notifications for all new releases
  for (const release of newReleases) {
    await notifyAllUsers(release.date, release.available);
  }
}

// Run immediately on start
run();

// Then run every 5 minutes
// Cron format: '*/5 * * * *' = every 5 minutes
cron.schedule('*/5 * * * *', () => {
  run();
});

console.log('🚀 Sabarimala Ticket Tracker backend started. Checking every 5 minutes...');
