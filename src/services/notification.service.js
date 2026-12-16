const reply = require('../utils/reply');
const Notification = require('../models/notification.model');
const { found } = require('../utils/helpers');

exports.notifications = async req => reply(await Notification.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(50));

exports.readNotification = async req => reply(found(await Notification.findOneAndUpdate({ _id: req.params.id, userId: req.user._id }, { read: true }, { new: true })));
