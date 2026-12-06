const mongoose = require('mongoose');
const Item = require('../models/Item');
const Request = require('../models/Request');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const deleteImage = require('../utils/deleteImage');

const LISTING_TYPES = ['donate', 'exchange', 'sell'];
const SORTS = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  price_asc: { price: 1, createdAt: -1 },
  price_desc: { price: -1, createdAt: -1 },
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

// GET /api/items?search=&category=&type=&condition=&sort=&page=&limit=
const getItems = asyncHandler(async (req, res) => {
  const search = asString(req.query.search).trim();
  const category = asString(req.query.category);
  const condition = asString(req.query.condition);
  const type = asString(req.query.type);
  const sort = asString(req.query.sort);
  const status = asString(req.query.status);

  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 12, 1), 50);

  const filter = { status: status === 'completed' ? 'completed' : 'available' };
  if (category) filter.category = category;
  if (condition) filter.condition = condition;
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ title: rx }, { description: rx }, { author: rx }];
  }

  const listFilter = LISTING_TYPES.includes(type) ? { ...filter, listingType: type } : filter;

  const [items, total, countRows] = await Promise.all([
    Item.find(listFilter)
      .sort(SORTS[sort] || SORTS.newest)
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('owner', 'name department'),
    Item.countDocuments(listFilter),
    // counts per listing type (ignores the type filter so the tabs always show totals)
    Item.aggregate([{ $match: filter }, { $group: { _id: '$listingType', count: { $sum: 1 } } }]),
  ]);

  const counts = { donate: 0, exchange: 0, sell: 0 };
  countRows.forEach((row) => { counts[row._id] = row.count; });

  res.json({ items, total, page, pages: Math.max(Math.ceil(total / limit), 1), counts });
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

  const item = await Item.findById(req.params.id).populate('owner', 'name department createdAt');
  if (!item) throw new AppError('Item not found', 404);

  // If the visitor is logged in, include their latest request for this item
  let myRequest = null;
  if (req.user) {
    myRequest = await Request.findOne({ item: item._id, requester: req.user._id })
      .sort({ createdAt: -1 })
      .select('status createdAt');
  }

  res.json({ item, myRequest });
});

// POST /api/items  (multipart/form-data, optional "image" file)
const createItem = asyncHandler(async (req, res) => {
  try {
    const item = new Item({
      ...pickFields(req.body),
      owner: req.user._id,
      image: req.file ? `/uploads/${req.file.filename}` : '',
    });
    await item.save();
    res.status(201).json({ item });
  } catch (err) {
    if (req.file) deleteImage(req.file.filename); // don't keep a photo for a listing that failed
    throw err;
  }
});

// PUT /api/items/:id  (owner only)
const updateItem = asyncHandler(async (req, res) => {
  try {
    const item = await findItemOr404(req.params.id);
    if (!item.owner.equals(req.user._id)) throw new AppError('You can only edit your own listings', 403);
    if (item.status === 'completed') throw new AppError('Completed listings can no longer be edited', 400);

    const oldImage = item.image;
    const removeImage = req.body.removeImage === 'true';

    item.set(pickFields(req.body));
    if (req.file) item.image = `/uploads/${req.file.filename}`;
    else if (removeImage) item.image = '';

    await item.save();
    if ((req.file || removeImage) && oldImage) deleteImage(oldImage);

    res.json({ item });
  } catch (err) {
    if (req.file) deleteImage(req.file.filename);
    throw err;
  }
});

// DELETE /api/items/:id  (owner or admin)
const deleteItem = asyncHandler(async (req, res) => {
  const item = await findItemOr404(req.params.id);
  const isOwner = item.owner.equals(req.user._id);
  if (!isOwner && req.user.role !== 'admin') {
    throw new AppError('You can only delete your own listings', 403);
  }

  deleteImage(item.image);
  await Request.deleteMany({ item: item._id });
  await item.deleteOne();

  res.json({ message: 'Listing deleted' });
});

module.exports = { getItems, getMyItems, getItemById, createItem, updateItem, deleteItem };
