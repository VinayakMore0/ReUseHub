const mongoose = require('mongoose');
const Item = require('../models/Item');
const Report = require('../models/Report');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const notify = require('../utils/notify');

// POST /api/reports   { itemId, reason, details }
const createReport = asyncHandler(async (req, res) => {
  const { itemId, reason, details = '' } = req.body;
  if (!mongoose.isValidObjectId(itemId)) throw new AppError('Item not found', 404);

  const item = await Item.findById(itemId);
  if (!item) throw new AppError('Item not found', 404);
  if (item.owner.equals(req.user._id)) throw new AppError("You can't report your own listing", 400);

  if (await Report.findOne({ item: item._id, reporter: req.user._id, status: 'open' })) {
    throw new AppError('You have already reported this listing. An admin will review it.', 409);
  }

  const report = await Report.create({ item: item._id, reporter: req.user._id, reason, details });

  const admins = await User.find({ role: 'admin' }).select('_id');
  await Promise.all(admins.map((a) => notify(a._id, 'report', `New report on "${item.title}" (${reason}).`, '/admin')));

  res.status(201).json({ report, message: 'Thanks. An admin will review this listing.' });
});

module.exports = { createReport };
