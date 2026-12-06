const express = require('express');
const {
  getSavedIds, getSaved, saveItem, unsaveItem, getPublicProfile,
} = require('../controllers/userController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.get('/saved/ids', protect, getSavedIds);
router.get('/saved', protect, getSaved);
router.post('/saved/:itemId', protect, saveItem);
router.delete('/saved/:itemId', protect, unsaveItem);
router.get('/:id/public', getPublicProfile);

module.exports = router;
