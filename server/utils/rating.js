const Review = require('../models/Review');
const User = require('../models/User');

// Recomputes a user's average rating from their reviews
module.exports = async function recalcRating(userId) {
  const [row] = await Review.aggregate([
    { $match: { reviewee: userId } },
    { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  await User.updateOne(
    { _id: userId },
    { ratingAvg: row ? Math.round(row.avg * 10) / 10 : 0, ratingCount: row ? row.count : 0 }
  );
};
