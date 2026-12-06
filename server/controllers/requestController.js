const mongoose = require('mongoose');
const Item = require('../models/Item');
const Request = require('../models/Request');
const Review = require('../models/Review');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const notify = require('../utils/notify');
const formatDate = require('../utils/formatDate');

// Which ways of getting an item are allowed for each listing type
const MODES_BY_TYPE = {
  donate: ['receive'],
  sell: ['buy'],
  exchange: ['exchange'],
  both: ['buy', 'exchange'],
};
const MODE_PHRASE = { receive: 'for', buy: 'to buy', exchange: 'to swap for' };

// Contact details are only revealed once the owner has accepted the request
const hideContactUnlessAccepted = (request, personKey) => {
  if (request.status !== 'accepted' && request[personKey]) {
    delete request[personKey].email;
    delete request[personKey].phone;
  }
  return request;
};

// Validates the meeting details the owner enters when accepting (or rescheduling)
const parseMeetup = (input = {}) => {
  const place = String(input.place || '').trim();
  const note = String(input.note || '').trim();
  const when = new Date(input.dateTime);
  const errors = {};

  if (place.length < 2 || place.length > 100) errors.place = 'Enter a meeting point (2 to 100 characters)';
  if (Number.isNaN(when.getTime())) errors.dateTime = 'Choose a date and time';
  else if (when.getTime() < Date.now() - 5 * 60 * 1000) errors.dateTime = 'Choose a time in the future';
  if (note.length > 300) errors.note = 'Keep the note under 300 characters';

  if (Object.keys(errors).length) throw new AppError(Object.values(errors)[0], 400, errors);
  return { place, dateTime: when, note };
};

const findRequestOr404 = async (id) => {
  if (!mongoose.isValidObjectId(id)) throw new AppError('Request not found', 404);
  const request = await Request.findById(id);
  if (!request) throw new AppError('Request not found', 404);
  return request;
};

// Adds `reviewed: true/false` so the client knows whether to offer the review button
const markReviewed = async (requests, userId) => {
  const ids = requests.map((r) => r._id);
  const mine = await Review.find({ reviewer: userId, request: { $in: ids } }).select('request').lean();
  const done = new Set(mine.map((r) => String(r.request)));
  requests.forEach((r) => { r.reviewed = done.has(String(r._id)); });
  return requests;
};

// POST /api/requests   { itemId, message, offer, mode }
const createRequest = asyncHandler(async (req, res) => {
  const { itemId, message = '', offer = '' } = req.body;
  if (!mongoose.isValidObjectId(itemId)) throw new AppError('Item not found', 404);

  const item = await Item.findById(itemId);
  if (!item) throw new AppError('Item not found', 404);
  if (item.status !== 'available') throw new AppError('This item is no longer available', 400);
  if (item.owner.equals(req.user._id)) throw new AppError("You can't request your own item", 400);

  const allowed = MODES_BY_TYPE[item.listingType];
  const mode = allowed.includes(req.body.mode) ? req.body.mode : allowed[0];

  if (mode === 'exchange' && !String(offer).trim()) {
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
    mode,
    message,
    offer: mode === 'exchange' ? offer : '',
  });

  await notify(item.owner, 'request', `${req.user.name} sent a request ${MODE_PHRASE[mode]} "${item.title}".`, '/requests');
  res.status(201).json({ request });
});

// GET /api/requests/received  (requests for my items)
const getReceived = asyncHandler(async (req, res) => {
  const requests = await Request.find({ owner: req.user._id })
    .sort({ createdAt: -1 })
    .populate('item', 'title image category listingType price status')
    .populate('requester', 'name department email phone ratingAvg ratingCount')
    .lean();

  requests.forEach((r) => hideContactUnlessAccepted(r, 'requester'));
  res.json({ requests: await markReviewed(requests, req.user._id) });
});

// GET /api/requests/sent  (requests I made)
const getSent = asyncHandler(async (req, res) => {
  const requests = await Request.find({ requester: req.user._id })
    .sort({ createdAt: -1 })
    .populate('item', 'title image category listingType price status')
    .populate('owner', 'name department email phone ratingAvg ratingCount')
    .lean();

  requests.forEach((r) => hideContactUnlessAccepted(r, 'owner'));
  res.json({ requests: await markReviewed(requests, req.user._id) });
});

// GET /api/requests/summary  (number shown in the navbar badge)
const getSummary = asyncHandler(async (req, res) => {
  const pendingReceived = await Request.countDocuments({ owner: req.user._id, status: 'pending' });
  res.json({ pendingReceived });
});

// PUT /api/requests/:id/respond   { status: 'accepted' | 'rejected', meetup?, reply? }
const respondToRequest = asyncHandler(async (req, res) => {
  const { status, reply } = req.body;
  if (!['accepted', 'rejected'].includes(status)) {
    throw new AppError('Status must be accepted or rejected', 400);
  }

  const request = await findRequestOr404(req.params.id);
  if (!request.owner.equals(req.user._id)) throw new AppError('Only the item owner can respond', 403);
  if (request.status !== 'pending') throw new AppError(`This request was already ${request.status}`, 400);

  const item = await Item.findById(request.item);
  if (!item) throw new AppError('Item not found', 404);

  if (status === 'accepted') {
    const meetup = parseMeetup(req.body.meetup); // owner must say where and when
    if (item.status !== 'available') throw new AppError('This item is no longer available', 400);

    item.status = 'completed';
    await item.save();

    request.status = 'accepted';
    request.meetup = meetup;
    await request.save();

    // Everyone else waiting for the same item is turned down automatically
    const others = await Request.find({ item: item._id, _id: { $ne: request._id }, status: 'pending' });
    if (others.length) {
      await Request.updateMany({ _id: { $in: others.map((o) => o._id) } }, { status: 'rejected' });
      await Promise.all(
        others.map((o) => notify(o.requester, 'declined', `"${item.title}" has been given to someone else.`, '/requests'))
      );
    }

    await notify(
      request.requester,
      'accepted',
      `Your request for "${item.title}" was accepted. Meet at ${meetup.place} on ${formatDate(meetup.dateTime)}.`,
      '/requests'
    );
  } else {
    request.status = 'rejected';
    request.ownerReply = String(reply || '').trim().slice(0, 300);
    await request.save();
    await notify(request.requester, 'declined', `Your request for "${item.title}" was declined.`, '/requests');
  }

  res.json({ message: `Request ${status}`, request });
});

// PUT /api/requests/:id/meetup   { place, dateTime, note }  (owner reschedules after accepting)
const updateMeetup = asyncHandler(async (req, res) => {
  const request = await findRequestOr404(req.params.id);
  if (!request.owner.equals(req.user._id)) throw new AppError('Only the item owner can change the meetup', 403);
  if (request.status !== 'accepted') throw new AppError('Only accepted requests have a meetup', 400);
  if (request.handoverDone) throw new AppError('The handover is already done', 400);

  request.meetup = parseMeetup(req.body);
  await request.save();

  const item = await Item.findById(request.item).select('title');
  await notify(
    request.requester,
    'meetup',
    `Meetup updated for "${item ? item.title : 'your item'}": ${request.meetup.place}, ${formatDate(request.meetup.dateTime)}.`,
    '/requests'
  );
  res.json({ message: 'Meetup updated', request });
});

// PUT /api/requests/:id/handover   (either person confirms the item changed hands)
const markHandover = asyncHandler(async (req, res) => {
  const request = await findRequestOr404(req.params.id);
  const isOwner = request.owner.equals(req.user._id);
  const isRequester = request.requester.equals(req.user._id);
  if (!isOwner && !isRequester) throw new AppError('This request is not yours', 403);
  if (request.status !== 'accepted') throw new AppError('Only accepted requests can be marked as handed over', 400);
  if (request.handoverDone) throw new AppError('The handover is already marked as done', 400);

  request.handoverDone = true;
  request.handoverAt = new Date();
  await request.save();

  const other = isOwner ? request.requester : request.owner;
  const item = await Item.findById(request.item).select('title');
  await notify(
    other,
    'handover',
    `${req.user.name} marked the handover of "${item ? item.title : 'the item'}" as done. You can now leave a review.`,
    '/requests'
  );
  res.json({ message: 'Handover marked as done', request });
});

// DELETE /api/requests/:id  (requester cancels a pending request)
const cancelRequest = asyncHandler(async (req, res) => {
  const request = await findRequestOr404(req.params.id);
  if (!request.requester.equals(req.user._id)) throw new AppError('You can only cancel your own requests', 403);
  if (request.status !== 'pending') throw new AppError('Only pending requests can be cancelled', 400);

  await request.deleteOne();
  res.json({ message: 'Request cancelled' });
});

module.exports = {
  createRequest, getReceived, getSent, getSummary,
  respondToRequest, updateMeetup, markHandover, cancelRequest,
};
