// masked view: no contact details, resume or user id until unlocked
const { pick } = require('../utils/helpers');
exports.masked = p => pick(p, ['_id','headline','totalExp','expectedCtc','noticePeriod','location','skills','designation','education','lastActiveAt','completeness']);
