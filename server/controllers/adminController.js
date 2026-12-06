const mongoose = require('mongoose');
const User = require('../models/User');
const Item = require('../models/Item');
const Request = require('../models/Request');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const deleteImage = require('../utils/deleteImage');

// GET /api/admin/stats
const getStats = asyncHandler(async (req, res) => {
  const [totalUsers, totalItems, availableItems, completedItems, totalRequests, pendingRequests, typeRows] =
    await Promise.all([
      User.countDocuments(),
      Item.countDocuments(),
      Item.countDocuments({ status: 'available' }),
      Item.countDocuments({ status: 'completed' }),
      Request.countDocuments(),
      Request.countDocuments({ status: 'pending' }),
      Item.aggregate([{ $group: { _id: '$listingType', count: { $sum: 1 } } }]),
    ]);

  const byType = { donate: 0, exchange: 0, sell: 0 };
  typeRows.forEach((row) => { byType[row._id] = row.count; });

  res.json({ totalUsers, totalItems, availableItems, completedItems, totalRequests, pendingRequests, byType });
});

// GET /api/admin/users
const getUsers = asyncHandler(async (req, res) => {
  const [users, countRows] = await Promise.all([
    User.find().sort({ createdAt: -1 }).lean(),
    Item.aggregate([{ $group: { _id: '$owner', count: { $sum: 1 } } }]),
  ]);

  const counts = {};
  countRows.forEach((row) => { counts[String(row._id)] = row.count; });
  users.forEach((u) => { u.itemCount = counts[String(u._id)] || 0; });

  res.json({ users });
});

// DELETE /api/admin/users/:id  (also removes their listings and requests)
const deleteUser = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new AppError('User not found', 404);

  const user = await User.findById(req.params.id);
  if (!user) throw new AppError('User not found', 404);
  if (user.role === 'admin') throw new AppError('Admin accounts cannot be removed', 400);

  const items = await Item.find({ owner: user._id });
  items.forEach((item) => deleteImage(item.image));

  await Request.deleteMany({
    $or: [{ requester: user._id }, { owner: user._id }, { item: { $in: items.map((i) => i._id) } }],
  });
  await Item.deleteMany({ owner: user._id });
  await user.deleteOne();

  res.json({ message: 'User and their listings removed' });
});

// GET /api/admin/items  (every listing, any status)
const getAllItems = asyncHandler(async (req, res) => {
  const items = await Item.find().sort({ createdAt: -1 }).populate('owner', 'name email');
  res.json({ items });
});

module.exports = { getStats, getUsers, deleteUser, getAllItems };
