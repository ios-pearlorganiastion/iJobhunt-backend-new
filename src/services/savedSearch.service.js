const reply = require('../utils/reply');
const SavedFilter = require('../models/savedFilter.model');
const { ApiError, found, pick } = require('../utils/helpers');

exports.listSaved = async req => reply(await SavedFilter.find({ userId: req.user._id }));

exports.createSaved = async req => {
  if (await SavedFilter.countDocuments({ userId: req.user._id }) >= 20) throw new ApiError(400, 'Limit of 20 saved searches');
  const resource = req.user.role === 'employer' ? 'candidates' : 'jobs';
  return reply(await SavedFilter.create({ ...pick(req.body, ['name','filters','alert']), resource, userId: req.user._id }), {}, 201);
};

exports.deleteSaved = async req => reply(found(await SavedFilter.findOneAndDelete({ _id: req.params.id, userId: req.user._id })));
