const { ref, make } = require('./common');

module.exports = make('ProfileView', { profileId: ref('Profile'), companyId: ref('Company'), type: { type: String } });
