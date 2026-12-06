// server/services/pushService.js
let webpush = null;
let configured = false;

try {
  webpush = require('web-push');
  if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
    webpush.setVapidDetails(
      process.env.VAPID_EMAIL || 'mailto:support@bustracker.lk',
      process.env.VAPID_PUBLIC_KEY,
      process.env.VAPID_PRIVATE_KEY
    );
    configured = true;
  }
} catch (err) {
  // web-push optional when VAPID is not configured
}

const sendNotification = async (subscription, payload) => {
  if (!webpush || !configured || !subscription) {
    return null;
  }
  return webpush.sendNotification(subscription, JSON.stringify(payload));
};

module.exports = { sendNotification, isConfigured: () => configured };
