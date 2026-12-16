const { ref, make } = require('./common');

module.exports = make('FavouriteJob', {
  userId: ref('User'),
  guestId: { type: String, trim: true },
  jobId: ref('Job', { required: true })
}, [
  [{ userId: 1, jobId: 1 }, { unique: true, partialFilterExpression: { userId: { $exists: true } } }],
  [{ guestId: 1, jobId: 1 }, { unique: true, partialFilterExpression: { guestId: { $exists: true } } }],
  { userId: 1, createdAt: -1 },
  { guestId: 1, createdAt: -1 }
]);
