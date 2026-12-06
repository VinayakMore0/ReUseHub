const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });

const publicUser = (u) => ({
  _id: u._id,
  name: u.name,
  email: u.email,
  phone: u.phone,
  department: u.department,
  role: u.role,
  ratingAvg: u.ratingAvg,
  ratingCount: u.ratingCount,
  createdAt: u.createdAt,
});

// POST /api/auth/register
const register = asyncHandler(async (req, res) => {
  const { name, email, password, phone, department } = req.body;

  if (email && (await User.findOne({ email: String(email).toLowerCase().trim() }))) {
    throw new AppError('An account with this email already exists', 409, {
      email: 'An account with this email already exists',
    });
  }

  // role is never read from the request, so nobody can sign up as admin
  const user = await User.create({ name, email, password, phone, department });
  res.status(201).json({ token: signToken(user._id), user: publicUser(user) });
});

// POST /api/auth/login
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) throw new AppError('Enter your email and password', 400);

  const user = await User.findOne({ email: String(email).toLowerCase().trim() }).select('+password');
  if (!user || !(await user.matchPassword(String(password)))) {
    throw new AppError('Invalid email or password', 401);
  }

  res.json({ token: signToken(user._id), user: publicUser(user) });
});

// GET /api/auth/me
const getMe = asyncHandler(async (req, res) => {
  res.json({ user: publicUser(req.user) });
});

// PUT /api/auth/me  (name, phone, department, optional password change)
const updateMe = asyncHandler(async (req, res) => {
  const { name, phone, department, currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+password');

  if (name !== undefined) user.name = name;
  if (phone !== undefined) user.phone = phone;
  if (department !== undefined) user.department = department;

  if (newPassword) {
    if (!currentPassword || !(await user.matchPassword(String(currentPassword)))) {
      throw new AppError('Current password is incorrect', 400, { currentPassword: 'Current password is incorrect' });
    }
    user.password = newPassword;
  }

  await user.save();
  res.json({ user: publicUser(user) });
});

module.exports = { register, login, getMe, updateMe };
