const mongoose = require('mongoose');
const Item = require('../models/Item');
const Request = require('../models/Request');
const Report = require('../models/Report');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const notify = require('../utils/notify');
const { storeImage, removeImage } = require('../utils/imageStorage');

// A "both" listing (sell or swap) shows up under the Sell filter and the Exchange filter
const TYPE_MATCH = {
  donate: ['donate'],
  exchange: ['exchange', 'both'],
  sell: ['sell', 'both'],
};
const SORTS = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  price_asc: { price: 1, createdAt: -1 },
  price_desc: { price: -1, createdAt: -1 },
  popular: { views: -1, createdAt: -1 },
};
const EDITABLE_FIELDS = [
  'title', 'description', 'category', 'author', 'condition',
  'listingType', 'price', 'exchangeFor', 'pickupLocation',
];

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const asString = (value) => (typeof value === 'string' ? value : ''); // blocks query-object injection

// Only copy the fields a user is allowed to set
const pickFields = (body) =>
  EDITABLE_FIELDS.reduce((acc, key) => {
    if (body[key] !== undefined) acc[key] = body[key];
    return acc;
  }, {});

const findItemOr404 = async (id) => {
  if (!mongoose.isValidObjectId(id)) throw new AppError('Item not found', 404);
  const item = await Item.findById(id);
  if (!item) throw new AppError('Item not found', 404);
  return item;
};

// GET /api/items?search=&category=&type=&condition=&maxPrice=&sort=&page=&limit=
const getItems = asyncHandler(async (req, res) => {
  const search = asString(req.query.search).trim();
  const category = asString(req.query.category);
  const condition = asString(req.query.condition);
  const type = asString(req.query.type);
  const sort = asString(req.query.sort);
  const status = asString(req.query.status);
  const maxPrice = Number(asString(req.query.maxPrice));

  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 12, 1), 50);

  const filter = { status: status === 'completed' ? 'completed' : 'available' };
  if (category) filter.category = category;
  if (condition) filter.condition = condition;
  if (maxPrice > 0) filter.price = { $lte: maxPrice };

  // Every word must appear somewhere (title, description, author, category or swap wish)
  const words = search.split(/\s+/).filter(Boolean).slice(0, 6);
  if (words.length) {
    filter.$and = words.map((word) => {
      const rx = new RegExp(escapeRegex(word), 'i');
      return { $or: [{ title: rx }, { description: rx }, { author: rx }, { category: rx }, { exchangeFor: rx }] };
    });
  }

  const listFilter = TYPE_MATCH[type] ? { ...filter, listingType: { $in: TYPE_MATCH[type] } } : filter;

  const [items, total, countRows] = await Promise.all([
    Item.find(listFilter)
      .sort(SORTS[sort] || SORTS.newest)
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('owner', 'name department ratingAvg ratingCount'),
    Item.countDocuments(listFilter),
    // counts per type ignore the type filter, so the tabs always show their totals
    Item.aggregate([{ $match: filter }, { $group: { _id: '$listingType', count: { $sum: 1 } } }]),
  ]);

  const raw = { donate: 0, exchange: 0, sell: 0, both: 0 };
  countRows.forEach((row) => { raw[row._id] = row.count; });
  const counts = {
    total: raw.donate + raw.exchange + raw.sell + raw.both,
    donate: raw.donate,
    exchange: raw.exchange + raw.both,
    sell: raw.sell + raw.both,
  };

  res.json({ items, total, page, pages: Math.max(Math.ceil(total / limit), 1), counts });
});

// GET /api/items/stats  (public numbers for the home page)
const getPublicStats = asyncHandler(async (req, res) => {
  const [passedOn, active, students] = await Promise.all([
    Item.countDocuments({ status: 'completed' }),
    Item.countDocuments({ status: 'available' }),
    User.countDocuments({ role: 'student' }),
  ]);
  res.json({ passedOn, active, students });
});

// GET /api/items/mine
const getMyItems = asyncHandler(async (req, res) => {
  const [items, pending] = await Promise.all([
    Item.find({ owner: req.user._id }).sort({ createdAt: -1 }).lean(),
    Request.aggregate([
      { $match: { owner: req.user._id, status: 'pending' } },
      { $group: { _id: '$item', count: { $sum: 1 } } },
    ]),
  ]);

  const pendingByItem = {};
  pending.forEach((row) => { pendingByItem[String(row._id)] = row.count; });
  items.forEach((item) => { item.pendingCount = pendingByItem[String(item._id)] || 0; });

  res.json({ items });
});

// GET /api/items/:id
const getItemById = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new AppError('Item not found', 404);

  const item = await Item.findById(req.params.id).populate('owner', 'name department createdAt ratingAvg ratingCount');
  if (!item) throw new AppError('Item not found', 404);

  const isOwner = req.user && item.owner._id.equals(req.user._id);
  if (!isOwner) Item.updateOne({ _id: item._id }, { $inc: { views: 1 } }).exec(); // fire and forget

  // If the visitor is logged in, include their latest request for this item
  let myRequest = null;
  if (req.user) {
    myRequest = await Request.findOne({ item: item._id, requester: req.user._id })
      .sort({ createdAt: -1 })
      .select('status mode createdAt');
  }

  res.json({ item, myRequest });
});

// POST /api/items  (multipart/form-data, optional "image" file)
const createItem = asyncHandler(async (req, res) => {
  const item = new Item({ ...pickFields(req.body), owner: req.user._id });
  await item.validate(); // fail before anything is uploaded

  if (req.file) {
    const stored = await storeImage(req.file);
    item.image = stored.url;
    item.imagePublicId = stored.publicId;
  }

  try {
    await item.save();
  } catch (err) {
    await removeImage(item);
    throw err;
  }
  res.status(201).json({ item });
});

// PUT /api/items/:id  (owner only)
const updateItem = asyncHandler(async (req, res) => {
  const item = await findItemOr404(req.params.id);
  if (!item.owner.equals(req.user._id)) throw new AppError('You can only edit your own listings', 403);
  if (item.status === 'completed') throw new AppError('Completed listings can no longer be edited', 400);

  const oldPhoto = { image: item.image, imagePublicId: item.imagePublicId };
  const removeRequested = req.body.removeImage === 'true';

  item.set(pickFields(req.body));
  await item.validate();

  let stored = null;
  if (req.file) {
    stored = await storeImage(req.file);
    item.image = stored.url;
    item.imagePublicId = stored.publicId;
  } else if (removeRequested) {
    item.image = '';
    item.imagePublicId = '';
  }

  try {
    await item.save();
  } catch (err) {
    if (stored) await removeImage({ image: stored.url, imagePublicId: stored.publicId });
    throw err;
  }

  if ((stored || removeRequested) && oldPhoto.image) await removeImage(oldPhoto);
  res.json({ item });
});

// DELETE /api/items/:id  (owner or admin)
const deleteItem = asyncHandler(async (req, res) => {
  const item = await findItemOr404(req.params.id);
  const isOwner = item.owner.equals(req.user._id);
  if (!isOwner && req.user.role !== 'admin') {
    throw new AppError('You can only delete your own listings', 403);
  }

  await removeImage(item);
  await Promise.all([
    Request.deleteMany({ item: item._id }),
    Report.deleteMany({ item: item._id }),
    User.updateMany({ savedItems: item._id }, { $pull: { savedItems: item._id } }),
  ]);
  await item.deleteOne();

  if (!isOwner) {
    await notify(item.owner, 'listing_removed', `An admin removed your listing "${item.title}".`, '/my-listings');
  }
  res.json({ message: 'Listing deleted' });
});

module.exports = { getItems, getPublicStats, getMyItems, getItemById, createItem, updateItem, deleteItem };
