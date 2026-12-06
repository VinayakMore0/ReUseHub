const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [60, 'Name can be at most 60 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Enter a valid email address'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false, // never returned unless explicitly requested
    },
    phone: {
      type: String,
      trim: true,
      default: '',
      match: [/^[0-9+\-\s]{10,15}$/, 'Enter a valid phone number'],
    },
    department: {
      type: String,
      trim: true,
      default: '',
      maxlength: [60, 'Department can be at most 60 characters'],
    },
    role: { type: String, enum: ['student', 'admin'], default: 'student' },
    savedItems: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Item' }],
    ratingAvg: { type: Number, default: 0 },   // updated whenever someone reviews this user
    ratingCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

// Hash the password whenever it is new or changed
userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.matchPassword = function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
