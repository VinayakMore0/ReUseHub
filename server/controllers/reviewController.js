const mongoose = require('mongoose');
const Request = require('../models/Request');
const Review = require('../models/Review');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const notify = require('../utils/notify');
const recalcRating = require('../utils/rating');

// POST /api/reviews   { requestId, rating, comment }
const createReview = asyncHandler(async (req, res) => {
  const { requestId, comment = '' } = req.body;
  const rating = Number(req.body.rating);

  if (!mongoose.isValidObjectId(requestId)) throw new AppError('Request not found', 404);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new AppError('Choose a rating from 1 to 5', 400, { rating: 'Choose a rating from 1 to 5' });
  }

  const request = await Request.findById(requestId);
  if (!request) throw new AppError('Request not found', 404);

  const isOwner = request.owner.equals(req.user._id);
  const isRequester = request.requester.equals(req.user._id);
  if (!isOwner && !isRequester) throw new AppError('You can only review people you traded with', 403);
  if (request.status !== 'accepted' || !request.handoverDone) {
    throw new AppError('You can leave a review once the handover is marked as done', 400);
  }

  if (await Review.findOne({ request: request._id, reviewer: req.user._id })) {
    throw new AppError('You have already reviewed this handover', 409);
  }

  const reviewee = isOwner ? request.requester : request.owner;
  const review = await Review.create({ request: request._id, reviewer: req.user._id, reviewee, rating, comment });
  await recalcRating(reviewee);
  await notify(reviewee, 'review', `${req.user.name} rated you ${rating} out of 5.`, '/profile');

  res.status(201).json({ review });
});

module.exports = { createReview };
