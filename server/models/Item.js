const mongoose = require('mongoose');

const CATEGORIES = [
  'Books', 'Electronics', 'Stationery', 'Lab Equipment', 'Clothing',
  'Furniture', 'Sports', 'Hostel Essentials', 'Other',
];
const CONDITIONS = ['New', 'Like New', 'Good', 'Fair'];
// 'both' = the owner is happy to sell it or swap it
const LISTING_TYPES = ['donate', 'exchange', 'sell', 'both'];

const itemSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [100, 'Title can be at most 100 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      minlength: [10, 'Describe the item in at least 10 characters'],
      maxlength: [1000, 'Description can be at most 1000 characters'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: { values: CATEGORIES, message: 'Choose a valid category' },
    },
    author: { type: String, trim: true, default: '', maxlength: [80, 'Author can be at most 80 characters'] }, // for books
    condition: {
      type: String,
      enum: { values: CONDITIONS, message: 'Choose a valid condition' },
      default: 'Good',
    },
    listingType: {
      type: String,
      required: [true, 'Choose whether to donate, exchange or sell'],
      enum: { values: LISTING_TYPES, message: 'Choose how you want to pass this item on' },
    },
    price: {
      type: Number,
      default: 0,
      min: [0, 'Price cannot be negative'],
      max: [1000000, 'Price is too high'],
    },
    exchangeFor: { type: String, trim: true, default: '', maxlength: [150, 'Keep this under 150 characters'] },
    pickupLocation: { type: String, trim: true, default: '', maxlength: [100, 'Keep this under 100 characters'] },
    image: { type: String, default: '' },         // Cloudinary URL, or /uploads/<file> when stored locally
    imagePublicId: { type: String, default: '' }, // Cloudinary id (empty for local files)
    views: { type: Number, default: 0 },
    status: { type: String, enum: ['available', 'completed'], default: 'available' },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  },
  { timestamps: true }
);

// Rules that depend on the listing type
itemSchema.pre('validate', function () {
  const type = this.listingType;
  if ((type === 'sell' || type === 'both') && !(this.price > 0)) {
    this.invalidate('price', 'Enter a price greater than 0');
  }
  if (type === 'exchange' && !this.exchangeFor) {
    this.invalidate('exchangeFor', 'Say what you would like in exchange');
  }
  if (type === 'donate' || type === 'exchange') this.price = 0;
  if (type === 'donate' || type === 'sell') this.exchangeFor = '';
});

itemSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('Item', itemSchema);
