const express = require('express');
const {
  getItems, getMyItems, getItemById, createItem, updateItem, deleteItem,
} = require('../controllers/itemController');
const { protect, optionalAuth } = require('../middleware/auth');
const upload = require('../middleware/upload');

const router = express.Router();

router.get('/', getItems);
router.get('/mine', protect, getMyItems); // must stay above "/:id"
router.get('/:id', optionalAuth, getItemById);
router.post('/', protect, upload.single('image'), createItem);
router.put('/:id', protect, upload.single('image'), updateItem);
router.delete('/:id', protect, deleteItem);

module.exports = router;
