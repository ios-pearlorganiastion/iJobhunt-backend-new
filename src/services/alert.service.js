const SavedFilter = require('../models/savedFilter.model');
const Notification = require('../models/notification.model');
const Job = require('../models/job.model');
const Profile = require('../models/profile.model');
const User = require('../models/user.model');
const { buildMatch } = require('./filterEngine.service');
exports.runAlerts = async () => {
  for await (const s of SavedFilter.find({ alert: true })) {
    if (!await User.exists({ _id: s.userId, status: 'active' })) continue;
    const jobs = s.resource === 'jobs', now = new Date();
    const base = jobs ? { status: 'live', postedAt: { $gt: s.lastRunAt } } : { visibility: 'public', createdAt: { $gt: s.lastRunAt } };
    const count = await (jobs ? Job : Profile).countDocuments(await buildMatch(s.resource, s.filters || {}, base));
    if (count) await Notification.create({ userId: s.userId, title: `${count} new ${s.resource} for "${s.name}"`, data: { savedFilterId: s._id } });
    s.lastRunAt = now; await s.save();
  }
};
