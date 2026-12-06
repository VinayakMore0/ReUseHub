const mongoose = require('mongoose');

// A request is one student asking for one item (to receive, swap or buy)
const requestSchema = new mongoose.Schema(
  {
    item: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true, index: true },
    requester: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    message: { type: String, trim: true, default: '', maxlength: [500, 'Message can be at most 500 characters'] },
    offer: { type: String, trim: true, default: '', maxlength: [200, 'Offer can be at most 200 characters'] }, // what the requester gives in an exchange
    status: { type: String, enum: ['pending', 'accepted', 'rejected'], default: 'pending' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Request', requestSchema);
