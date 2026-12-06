const Notification = require('../models/Notification');

// Creates an in-app notification. It never throws: a failed notification must not break the main action.
module.exports = async function notify(userId, type, message, link = '') {
  try {
    await Notification.create({ user: userId, type, message, link });
  } catch (err) {
    console.error('Could not create notification:', err.message);
  }
};
