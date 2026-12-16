const reply = require('../utils/reply');
const FilterSetting = require('../models/filterSetting.model');
const M = require('../models');
const audit = require('./audit.service');
const configs = require('../filters');
const { found, ApiError, pick } = require('../utils/helpers');

exports.filters = async req => {
  const config = found(Object.hasOwn(configs, req.params.resource) && configs[req.params.resource], 'Resource');
  const settings = await FilterSetting.find({ resource: req.params.resource }).lean();
  const list = Object.entries(config.filters).map(([key, d]) => ({ key, type: d.type, label: key, enabled: true, order: 0, ...Object.fromEntries(Object.entries(settings.find(s => s.key === key) || {}).filter(([k]) => ['label','enabled','order'].includes(k))) }));
  return reply(list.filter(f => f.enabled).sort((a, b) => a.order - b.order), { sorts: Object.keys(config.sorts) });
};

exports.getFilters = async req => reply(await M.FilterSetting.find({ resource: req.params.resource }));

exports.putFilter = async req => {
  if (!req.body.key) throw new ApiError(400, 'key required');
  const d = await M.FilterSetting.findOneAndUpdate({ resource: req.params.resource, key: String(req.body.key) }, pick(req.body, ['enabled','order','label']), { upsert: true, new: true });
  await audit(req, 'filter.update', d._id, req.body); return reply(d);
};
