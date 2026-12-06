const fs = require('fs');
const path = require('path');

const uploadDir = path.join(__dirname, '..', 'uploads');

// Removes an uploaded image from disk. Accepts "/uploads/name.jpg" or "name.jpg".
module.exports = function deleteImage(imagePath) {
  if (!imagePath) return;
  fs.unlink(path.join(uploadDir, path.basename(imagePath)), () => {});
};
