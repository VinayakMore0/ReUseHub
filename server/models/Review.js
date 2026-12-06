const mongoose = require('mongoose');

// After a handover, each person can rate the other once
const reviewSchema = new mongoose.Schema(
  {
    request: { type: mongoose.Schema.Types.ObjectId, ref: 'Request', required: true },
    reviewer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    reviewee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    rating: { type: Number, required: [true, 'Choose a rating'], min: [1, 'Rating must be 1 to 5'], max: [5, 'Rating must be 1 to 5'] },
    comment: { type: String, trim: true, default: '', maxlength: [300, 'Comment can be at most 300 characters'] },
  },
  { timestamps: true }
);

reviewSchema.index({ request: 1, reviewer: 1 }, { unique: true });

module.exports = mongoose.model('Review', reviewSchema);
