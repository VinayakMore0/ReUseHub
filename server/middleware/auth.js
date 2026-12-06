const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const getToken = (req) => {
  const header = req.headers.authorization || '';
  return header.startsWith('Bearer ') ? header.slice(7) : null;
};

// Requires a valid JWT; attaches the user to req.user
const protect = asyncHandler(async (req, res, next) => {
  const token = getToken(req);
  if (!token) throw new AppError('Please log in to continue', 401);

  const decoded = jwt.verify(token, process.env.JWT_SECRET); // throws if invalid or expired
  const user = await User.findById(decoded.id);
  if (!user) throw new AppError('This account no longer exists', 401);

  req.user = user;
  next();
});

// Attaches req.user when a valid token is sent, otherwise treats the visitor as a guest
const optionalAuth = asyncHandler(async (req, res, next) => {
  const token = getToken(req);
  if (token) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = await User.findById(decoded.id);
    } catch (err) {
      req.user = null;
    }
  }
  next();
});

const adminOnly = (req, res, next) => {
  if (req.user && req.user.role === 'admin') return next();
  next(new AppError('Admin access required', 403));
};

module.exports = { protect, optionalAuth, adminOnly };
