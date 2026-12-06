const multer = require('multer');
const AppError = require('../utils/AppError');

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

// Files are held in memory first, then sent to Cloudinary or written to disk by utils/imageStorage.
// This means a listing that fails validation never leaves a photo behind.
module.exports = multer({
  storage: multer.memoryStorage(),
  fileFilter: (req, file, cb) => {
    if (ALLOWED.includes(file.mimetype)) return cb(null, true);
    cb(new AppError('Only JPG, PNG, WEBP or GIF images are allowed', 400));
  },
  limits: { fileSize: 3 * 1024 * 1024 }, // 3 MB
});
