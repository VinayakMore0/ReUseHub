const express = require('express');
const {
  createRequest, getReceived, getSent, getSummary, respondToRequest, cancelRequest,
} = require('../controllers/requestController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.post('/', createRequest);
router.get('/received', getReceived);
router.get('/sent', getSent);
router.get('/summary', getSummary);
router.put('/:id/respond', respondToRequest);
router.delete('/:id', cancelRequest);

module.exports = router;
