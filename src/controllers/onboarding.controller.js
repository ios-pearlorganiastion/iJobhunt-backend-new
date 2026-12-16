const service = require('../services/onboarding.service');
const handle = require('../utils/handle');

exports.guestFeatures = handle(service.guestFeatures);
