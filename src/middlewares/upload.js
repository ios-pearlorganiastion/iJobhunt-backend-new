const multer = require('multer');
const { ApiError } = require('../utils/helpers');
const make = (types, mb) => multer({ storage: multer.memoryStorage(), limits: { fileSize: mb * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => types.includes(file.mimetype) ? cb(null, true) : cb(new ApiError(400, 'File type not allowed')) }).single('file');
const images = ['image/jpeg','image/png','image/webp'];
const docs = ['application/pdf','application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
exports.image = make(images, 5);
exports.resume = make(docs, 5);
exports.document = make([...docs, ...images], 10);
exports.video = make(['video/mp4','video/webm','video/quicktime'], 50);
