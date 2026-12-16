const service = require('../services/notification.service');
const handle = require('../utils/handle');

exports.notifications = handle(service.notifications);
exports.readNotification = handle(service.readNotification);
