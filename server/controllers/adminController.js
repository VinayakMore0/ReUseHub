const mongoose = require('mongoose');
const User = require('../models/User');
const Item = require('../models/Item');
const Request = require('../models/Request');
const Review = require('../models/Review');
const Report = require('../models/Report');
const Notification = require('../models/Notification');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { removeImage } = require('../utils/imageStorage');
const recalcRating = require('../utils/rating');

// GET /api/admin/stats
const getStats = asyncHandler(async (req, res) => {
  const [totalUsers, totalItems, availableItems, completedItems, totalRequests, pendingRequests, openReports, typeRows] =
    await Promise.all([
      User.countDocuments(),
      Item.countDocuments(),
      Item.countDocuments({ status: 'available' }),
      Item.countDocuments({ status: 'completed' }),
      Request.countDocuments(),
      Request.countDocuments({ status: 'pending' }),
      Report.countDocuments({ status: 'open' }),
      Item.aggregate([{ $group: { _id: '$listingType', count: { $sum: 1 } } }]),
    ]);

  const byType = { donate: 0, exchange: 0, sell: 0, both: 0 };
  typeRows.forEach((row) => { byType[row._id] = row.count; });

  res.json({
    totalUsers, totalItems, availableItems, completedItems,
    totalRequests, pendingRequests, openReports, byType,
  });
});

// GET /api/admin/users
const getUsers = asyncHandler(async (req, res) => {
  const [users, countRows] = await Promise.all([
    User.find().sort({ createdAt: -1 }).select('-savedItems').lean(),
    Item.aggregate([{ $group: { _id: '$owner', count: { $sum: 1 } } }]),
  ]);

  const counts = {};
  countRows.forEach((row) => { counts[String(row._id)] = row.count; });
  users.forEach((u) => { u.itemCount = counts[String(u._id)] || 0; });

  res.json({ users });
});

// DELETE /api/admin/users/:id  (also removes their listings, requests, reviews and reports)
const deleteUser = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new AppError('User not found', 404);

  const user = await User.findById(req.params.id);
  if (!user) throw new AppError('User not found', 404);
  if (user.role === 'admin') throw new AppError('Admin accounts cannot be removed', 400);

  const items = await Item.find({ owner: user._id });
  const itemIds = items.map((i) => i._id);
  await Promise.all(items.map((item) => removeImage(item)));

  const ratedByUser = await Review.distinct('reviewee', { reviewer: user._id });

  await Promise.all([
    Request.deleteMany({ $or: [{ requester: user._id }, { owner: user._id }, { item: { $in: itemIds } }] }),
    Review.deleteMany({ $or: [{ reviewer: user._id }, { reviewee: user._id }] }),
    Report.deleteMany({ $or: [{ reporter: user._id }, { item: { $in: itemIds } }] }),
    Notification.deleteMany({ user: user._id }),
    User.updateMany({ savedItems: { $in: itemIds } }, { $pull: { savedItems: { $in: itemIds } } }),
    Item.deleteMany({ owner: user._id }),
  ]);
  await user.deleteOne();
  await Promise.all(ratedByUser.map((id) => recalcRating(id))); // their reviews are gone, so refresh averages

  res.json({ message: 'User and their data removed' });
});

// GET /api/admin/items  (every listing, any status)
const getAllItems = asyncHandler(async (req, res) => {
  const items = await Item.find().sort({ createdAt: -1 }).populate('owner', 'name email');
  res.json({ items });
});

// GET /api/admin/reports  (open reports first)
const getReports = asyncHandler(async (req, res) => {
  const reports = await Report.find()
    .sort({ status: 1, createdAt: -1 }) // 'open' sorts before 'resolved' and 'dismissed'
    .limit(100)
    .populate({ path: 'item', select: 'title image status owner', populate: { path: 'owner', select: 'name' } })
    .populate('reporter', 'name');
  res.json({ reports });
});

// PUT /api/admin/reports/:id   { status: 'resolved' | 'dismissed' }
const updateReport = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!['resolved', 'dismissed'].includes(status)) throw new AppError('Status must be resolved or dismissed', 400);
  if (!mongoose.isValidObjectId(req.params.id)) throw new AppError('Report not found', 404);

  const report = await Report.findByIdAndUpdate(req.params.id, { status }, { new: true });
  if (!report) throw new AppError('Report not found', 404);
  res.json({ report });
});

module.exports = { getStats, getUsers, deleteUser, getAllItems, getReports, updateReport };
