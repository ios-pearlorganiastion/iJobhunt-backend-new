const reply = require('../utils/reply');
const Taxonomy = require('../models/taxonomy.model');
const { escapeRegex } = require('../utils/helpers');

exports.taxonomy = async req => reply(await Taxonomy.find({ type: req.params.type, active: true, name: new RegExp('^' + escapeRegex(req.query.q || ''), 'i') }).limit(20));
