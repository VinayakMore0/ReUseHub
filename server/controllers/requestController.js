const mongoose = require('mongoose');
const Item = require('../models/Item');
const Request = require('../models/Request');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

// Contact details are only revealed once the owner has accepted the request
const hideContactUnlessAccepted = (request, personKey) => {
  if (request.status !== 'accepted' && request[personKey]) {
    delete request[personKey].email;
    delete request[personKey].phone;
  }
  return request;
};

// POST /api/requests   { itemId, message, offer }
const createRequest = asyncHandler(async (req, res) => {
  const { itemId, message = '', offer = '' } = req.body;
  if (!mongoose.isValidObjectId(itemId)) throw new AppError('Item not found', 404);

  const item = await Item.findById(itemId);
  if (!item) throw new AppError('Item not found', 404);
  if (item.status !== 'available') throw new AppError('This item is no longer available', 400);
  if (item.owner.equals(req.user._id)) throw new AppError("You can't request your own item", 400);

  if (item.listingType === 'exchange' && !String(offer).trim()) {
    throw new AppError('Describe what you can offer in exchange', 400, {
      offer: 'Describe what you can offer in exchange',
    });
  }

  const existing = await Request.findOne({
    item: item._id,
    requester: req.user._id,
    status: { $in: ['pending', 'accepted'] },
  });
  if (existing) throw new AppError('You have already requested this item', 409);

  const request = await Request.create({
    item: item._id,
    requester: req.user._id,
    owner: item.owner,
    message,
    offer: item.listingType === 'exchange' ? offer : '',
  });

  res.status(201).json({ request });
});

// GET /api/requests/received  (requests for my items)
const getReceived = asyncHandler(async (req, res) => {
  const requests = await Request.find({ owner: req.user._id })
    .sort({ createdAt: -1 })
    .populate('item', 'title image category listingType price status')
    .populate('requester', 'name department email phone')
    .lean();

  res.json({ requests: requests.map((r) => hideContactUnlessAccepted(r, 'requester')) });
});

// GET /api/requests/sent  (requests I made)
const getSent = asyncHandler(async (req, res) => {
  const requests = await Request.find({ requester: req.user._id })
    .sort({ createdAt: -1 })
    .populate('item', 'title image category listingType price status')
    .populate('owner', 'name department email phone')
    .lean();

  res.json({ requests: requests.map((r) => hideContactUnlessAccepted(r, 'owner')) });
});

// GET /api/requests/summary  (number shown in the navbar badge)
const getSummary = asyncHandler(async (req, res) => {
  const pendingReceived = await Request.countDocuments({ owner: req.user._id, status: 'pending' });
  res.json({ pendingReceived });
});

// PUT /api/requests/:id/respond   { status: 'accepted' | 'rejected' }
const respondToRequest = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!['accepted', 'rejected'].includes(status)) {
    throw new AppError('Status must be accepted or rejected', 400);
  }
  if (!mongoose.isValidObjectId(req.params.id)) throw new AppError('Request not found', 404);

  const request = await Request.findById(req.params.id);
  if (!request) throw new AppError('Request not found', 404);
  if (!request.owner.equals(req.user._id)) throw new AppError('Only the item owner can respond', 403);
  if (request.status !== 'pending') throw new AppError(`This request was already ${request.status}`, 400);

  if (status === 'accepted') {
    const item = await Item.findById(request.item);
    if (!item || item.status !== 'available') throw new AppError('This item is no longer available', 400);

    item.status = 'completed';
    await item.save();

    request.status = 'accepted';
    await request.save();

    // Everyone else waiting for the same item is turned down automatically
    await Request.updateMany(
      { item: item._id, _id: { $ne: request._id }, status: 'pending' },
      { status: 'rejected' }
    );
  } else {
    request.status = 'rejected';
    await request.save();
  }

  res.json({ message: `Request ${status}`, request });
});

// DELETE /api/requests/:id  (requester cancels a pending request)
const cancelRequest = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new AppError('Request not found', 404);

  const request = await Request.findById(req.params.id);
  if (!request) throw new AppError('Request not found', 404);
  if (!request.requester.equals(req.user._id)) throw new AppError('You can only cancel your own requests', 403);
  if (request.status !== 'pending') throw new AppError('Only pending requests can be cancelled', 400);

  await request.deleteOne();
  res.json({ message: 'Request cancelled' });
});

module.exports = {
  createRequest, getReceived, getSent, getSummary, respondToRequest, cancelRequest,
};
