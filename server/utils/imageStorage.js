// Stores listing photos in Cloudinary when it is configured, otherwise on local disk.
// Every stored image is described by { url, publicId }:
//   Cloudinary -> url is https://res.cloudinary.com/..., publicId is set
//   Local disk -> url is /uploads/<file>, publicId is ''
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const AppError = require('./AppError');

const uploadDir = path.join(__dirname, '..', 'uploads');
fs.mkdirSync(uploadDir, { recursive: true });

const EXTENSIONS = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif' };

const cloudEnabled = () =>
  Boolean(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET);

let cloudinary = null;
const getCloudinary = () => {
  if (!cloudinary) {
    cloudinary = require('cloudinary').v2;
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
      secure: true,
    });
  }
  return cloudinary;
};

// file: { buffer, mimetype }.  options.publicId makes the name predictable (used by the seed script).
async function storeImage(file, options = {}) {
  if (cloudEnabled()) {
    try {
      const result = await new Promise((resolve, reject) => {
        const stream = getCloudinary().uploader.upload_stream(
          {
            folder: 'reusehub',
            resource_type: 'image',
            ...(options.publicId ? { public_id: options.publicId, overwrite: true } : {}),
            // Keep the stored copy small: max 1200px, automatic quality
            transformation: [{ width: 1200, height: 1200, crop: 'limit' }, { quality: 'auto' }],
          },
          (err, res) => (err ? reject(err) : resolve(res))
        );
        stream.end(file.buffer);
      });
      return { url: result.secure_url, publicId: result.public_id };
    } catch (err) {
      console.error('Cloudinary upload failed:', err.message);
      throw new AppError('Could not upload the photo. Please try again.', 502);
    }
  }

  const ext = EXTENSIONS[file.mimetype] || '.jpg';
  const name = options.publicId
    ? `${options.publicId}${ext}`
    : `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
  await fs.promises.writeFile(path.join(uploadDir, name), file.buffer);
  return { url: `/uploads/${name}`, publicId: '' };
}

// Accepts anything with { image, imagePublicId } (an item, or the result of storeImage mapped to that shape)
async function removeImage(item) {
  if (!item || !item.image) return;
  try {
    if (item.imagePublicId) {
      if (cloudEnabled()) await getCloudinary().uploader.destroy(item.imagePublicId);
    } else if (item.image.startsWith('/uploads/')) {
      await fs.promises.unlink(path.join(uploadDir, path.basename(item.image)));
    }
  } catch (err) {
    // A missing file is not worth failing the request for
  }
}

module.exports = { storeImage, removeImage, cloudEnabled };
