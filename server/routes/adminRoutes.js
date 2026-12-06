const express = require('express');
const { getStats, getUsers, deleteUser, getAllItems } = require('../controllers/adminController');
const { protect, adminOnly } = require('../middleware/auth');

const router = express.Router();

router.use(protect, adminOnly);

router.get('/stats', getStats);
router.get('/users', getUsers);
router.delete('/users/:id', deleteUser);
router.get('/items', getAllItems);

module.exports = router;
