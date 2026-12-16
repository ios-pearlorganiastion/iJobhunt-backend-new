const Job = require('../models/job.model');
const Profile = require('../models/profile.model');
// rewrite old aliases to the canonical name after a taxonomy change (runs in background)
module.exports = t => setImmediate(async () => {
  try {
    const name = t.name.toLowerCase(), old = t.aliases.map(a => a.toLowerCase());
    if (!old.length) return;
    for (const Model of [Job, Profile]) {
      if (t.type === 'city') await Model.updateMany({ 'location.city': { $in: old } }, { 'location.city': name });
      if (t.type === 'skill') {
        await Model.updateMany({ skills: { $in: old } }, { $addToSet: { skills: name } });
        await Model.updateMany({ skills: { $in: old } }, { $pull: { skills: { $in: old } } });
      }
    }
  } catch (e) { console.error(e); }
});
