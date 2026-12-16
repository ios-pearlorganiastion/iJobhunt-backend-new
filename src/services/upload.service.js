const cloudinary = require('../config/cloudinary');
const { ApiError } = require('../utils/helpers');
exports.upload = (file, folder, { resource_type = 'image', type = 'upload' } = {}) => {
  if (!file) throw new ApiError(400, 'file is required (multipart field "file")');
  const opts = { folder: `jobportal/${folder}`, resource_type, type };
  if (resource_type === 'raw') opts.public_id = `${Date.now()}-${Math.random().toString(36).slice(2)}.${file.originalname.split('.').pop().replace(/\W/g, '')}`;
  return new Promise((resolve, reject) => cloudinary.uploader.upload_stream(opts, (e, r) => e ? reject(e) : resolve(
    { url: r.secure_url, publicId: r.public_id, resourceType: r.resource_type, type, format: r.format, name: file.originalname })).end(file.buffer));
};
exports.signedUrl = f => cloudinary.utils.private_download_url(f.publicId, f.format || '', { resource_type: f.resourceType, type: f.type, expires_at: Math.floor(Date.now() / 1000) + 300 });
exports.remove = f => f?.publicId && cloudinary.uploader.destroy(f.publicId, { resource_type: f.resourceType, type: f.type }).catch(console.error);
