const mongoose = require('mongoose');

// A request is one student asking for one item (to receive, buy or swap)
const requestSchema = new mongoose.Schema(
  {
    item: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true, index: true },
    requester: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    mode: { type: String, enum: ['receive', 'buy', 'exchange'], default: 'receive' },
    message: { type: String, trim: true, default: '', maxlength: [500, 'Message can be at most 500 characters'] },
    offer: { type: String, trim: true, default: '', maxlength: [200, 'Offer can be at most 200 characters'] }, // what the requester gives in a swap
    status: { type: String, enum: ['pending', 'accepted', 'rejected'], default: 'pending' },
    ownerReply: { type: String, trim: true, default: '', maxlength: [300, 'Reply can be at most 300 characters'] },
    // Filled in by the owner when accepting
    meetup: {
      place: { type: String, trim: true },
      dateTime: { type: Date },
      note: { type: String, trim: true },
    },
    handoverDone: { type: Boolean, default: false },
    handoverAt: { type: Date },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Request', requestSchema);
