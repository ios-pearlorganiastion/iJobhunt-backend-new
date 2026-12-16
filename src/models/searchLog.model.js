const { make } = require('./common');

module.exports = make('SearchLog', { resource: String, role: String, keys: [String], q: String, total: Number }, [{ createdAt: -1 }]);
