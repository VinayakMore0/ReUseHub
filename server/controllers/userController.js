const mongoose = require('mongoose');
const User = require('../models/User');
const Item = require('../models/Item');
const Review = require('../models/Review');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const findItemOr404 = async (id) => {
  if (!mongoose.isValidObjectId(id)) throw new AppError('Item not found', 404);
  const item = await Item.findById(id).select('_id');
  if (!item) throw new AppError('Item not found', 404);
  return item;
};

// GET /api/users/saved/ids   (lets the client draw filled hearts)
const getSavedIds = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('savedItems').lean();
  res.json({ ids: (user.savedItems || []).map(String) });
});

// GET /api/users/saved
const getSaved = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate({
    path: 'savedItems',
    populate: { path: 'owner', select: 'name department ratingAvg ratingCount' },
  });
  res.json({ items: user.savedItems.filter(Boolean).reverse() }); // newest saved first
});

// POST /api/users/saved/:itemId
const saveItem = asyncHandler(async (req, res) => {
  const item = await findItemOr404(req.params.itemId);
  await User.updateOne({ _id: req.user._id }, { $addToSet: { savedItems: item._id } });
  res.json({ message: 'Saved' });
});

// DELETE /api/users/saved/:itemId
const unsaveItem = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.itemId)) throw new AppError('Item not found', 404);
  await User.updateOne({ _id: req.user._id }, { $pull: { savedItems: req.params.itemId } });
  res.json({ message: 'Removed' });
});

// GET /api/users/:id/public   (profile page of any student: no email or phone)
const getPublicProfile = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new AppError('User not found', 404);

  const user = await User.findById(req.params.id).select('name department createdAt ratingAvg ratingCount role');
  if (!user) throw new AppError('User not found', 404);

  const [items, passedOn, reviews] = await Promise.all([
    Item.find({ owner: user._id, status: 'available' }).sort({ createdAt: -1 }),
    Item.countDocuments({ owner: user._id, status: 'completed' }),
    Review.find({ reviewee: user._id }).sort({ createdAt: -1 }).limit(20).populate('reviewer', 'name'),
  ]);

  res.json({ user, items, passedOn, reviews });
});

module.exports = { getSavedIds, getSaved, saveItem, unsaveItem, getPublicProfile };
