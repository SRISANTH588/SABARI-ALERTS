// scraper.js - Scrapes Sabarimala booking site for ticket availability

const { chromium } = require('playwright');

// Official Sabarimala booking URL
const BOOKING_URL = 'https://www.sabarimalaonline.org/';

async function scrapeTickets() {
  console.log(`[${new Date().toLocaleString()}] Starting scrape...`);

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  try {
    await page.goto(BOOKING_URL, { waitUntil: 'networkidle', timeout: 30000 });

    // Wait for ticket table/grid to load
    await page.waitForSelector('table, .booking-table, .date-slot, .availability', {
      timeout: 15000
    }).catch(() => console.log('Selector timeout - page structure may have changed'));

    // Get full page HTML and pass to parser
    const html = await page.content();
    const tickets = parseTickets(html, page);

    console.log(`[Scraper] Found ${tickets.length} ticket entries`);
    return tickets;

  } catch (err) {
    console.error('[Scraper] Error:', err.message);
    return [];
  } finally {
    await browser.close();
  }
}

async function parseTickets(html, page) {
  const tickets = [];

  try {
    // Try to extract date-wise availability from the page
    // This selector may need adjustment based on actual site structure
    const rows = await page.$$eval(
      'tr, .slot-row, .date-row, .booking-row',
      rows => rows.map(row => ({
        text: row.innerText,
        html: row.innerHTML
      }))
    );

    for (const row of rows) {
      const ticket = extractTicketData(row.text);
      if (ticket) tickets.push(ticket);
    }

  } catch (e) {
    console.error('[Parser] Error parsing tickets:', e.message);
  }

  return tickets;
}

function extractTicketData(text) {
  // Regex to find date patterns like DD/MM/YYYY or DD-MM-YYYY
  const dateMatch = text.match(/(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{4})/);
  // Regex to find numbers (ticket counts)
  const countMatch = text.match(/(\d+)\s*(available|slots|tickets|remaining)?/i);

  if (!dateMatch) return null;

  const rawDate = dateMatch[1];
  const count = countMatch ? parseInt(countMatch[1]) : 0;

  // Normalize date to YYYY-MM-DD
  const parts = rawDate.split(/[\/\-]/);
  const date = `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;

  const status = count === 0 ? 'sold_out' : count < 50 ? 'limited' : 'available';

  return { date, available: count, status };
}

module.exports = { scrapeTickets };
