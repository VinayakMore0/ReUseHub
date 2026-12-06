// "12 Dec 2026, 4:30 pm" in the campus time zone, for notification text
module.exports = (date) =>
  new Date(date).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: process.env.APP_TIMEZONE || 'Asia/Kolkata',
  });
