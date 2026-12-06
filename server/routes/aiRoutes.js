const express = require('express');
const { getStatus, listingAssist, smartSearch, requestMessage } = require('../controllers/aiController');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');
const rateLimit = require('../middleware/rateLimit');

const router = express.Router();
const HOUR = 60 * 60 * 1000;

// Limits keep everyone inside the free Gemini quota
router.get('/status', getStatus);
router.post('/search', rateLimit({ windowMs: HOUR, max: 40, message: 'You have used the AI search a lot. Try again later.' }), smartSearch);
router.post('/listing-assist', protect, rateLimit({ windowMs: HOUR, max: 15, message: 'AI listing help is limited to 15 uses per hour.' }), upload.single('image'), listingAssist);
router.post('/request-message', protect, rateLimit({ windowMs: HOUR, max: 20, message: 'AI message help is limited to 20 uses per hour.' }), requestMessage);

module.exports = router;
