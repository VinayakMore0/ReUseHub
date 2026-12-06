const mongoose = require('mongoose');

const REASONS = ['spam', 'misleading', 'inappropriate', 'prohibited', 'other'];

const reportSchema = new mongoose.Schema(
  {
    item: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true, index: true },
    reporter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    reason: { type: String, required: [true, 'Choose a reason'], enum: { values: REASONS, message: 'Choose a valid reason' } },
    details: { type: String, trim: true, default: '', maxlength: [300, 'Details can be at most 300 characters'] },
    status: { type: String, enum: ['open', 'resolved', 'dismissed'], default: 'open' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Report', reportSchema);
