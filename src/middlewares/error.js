module.exports = (err, req, res, next) => {
  let status = err.status || err.statusCode || 500, message = err.message;
  if (err.name === 'ValidationError' || err.name === 'CastError' || err.name === 'MulterError') status = 400;
  if (err.code === 11000) { status = 409; message = 'Already exists'; }
  if (status >= 500) { console.error(err); message = 'Server error'; }
  res.status(status).json({ success: false, message, ...(status < 500 ? err.extra : null) });
};
