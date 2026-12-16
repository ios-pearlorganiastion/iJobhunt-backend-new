const { Types } = require('mongoose');
const configs = require('../filters');
const FilterSetting = require('../models/filterSetting.model');
const { normalize } = require('./normalize.service');
const boolean = require('./booleanSearch.service');
const { toArray, escapeRegex, ApiError } = require('../utils/helpers');

const number = v => (v === undefined || v === '' || !Number.isFinite(+v)) ? null : +v;
const bounds = v => { const [a, b] = toArray(v).join(',').split(','); return [a, b]; };

// Builds one condition from whitelisted, type-coerced input. Raw objects never reach MongoDB.
async function clause(def, v, input, key) {
  const values = async () => {
    let list = toArray(v).flatMap(x => x.split(',')).slice(0, 30);
    if (def.tax) return normalize(def.tax, list);
    if (def.id) return list.filter(x => /^[a-f\d]{24}$/i.test(x)).map(x => new Types.ObjectId(x));
    if (def.number) return list.map(Number).filter(Number.isFinite);
    return def.lower ? list.map(x => x.toLowerCase()) : list;
  };
  const one = String(toArray(v)[0] ?? '');
  switch (def.type) {
    case 'multi': return { [def.path]: { $in: await values() } };
    case 'exclude': return { [def.path]: { $nin: await values() } };
    case 'multiMode': return { [def.path]: { [(input[key + 'Mode'] || def.mode) === 'all' ? '$all' : '$in']: await values() } };
    case 'text': { const rx = new RegExp(escapeRegex(one.slice(0, 200)), 'i');
      const [skill] = await normalize('skill', one);
      return { $or: [...def.fields.map(f => ({ [f]: rx })), ...(def.fields.includes('skills') ? [{ skills: skill }] : [])] }; }
    case 'boolean': return boolean(one, def.fields);
    case 'containsValue': { const n = number(one); return n === null ? null : { [def.min]: { $lte: n }, [def.max]: { $gte: n } }; }
    case 'range': { const [lo, hi] = bounds(v).map(number); const c = {};
      if (lo !== null) c.$gte = lo; if (hi !== null) c.$lte = hi;
      return Object.keys(c).length ? { [def.path]: c } : null; }
    case 'overlap': { const [lo, hi] = bounds(v).map(number); const c = {};
      if (lo !== null) c[def.max] = { $gte: lo }; if (hi !== null) c[def.min] = { $lte: hi };
      if (!Object.keys(c).length) return null;
      return input.includeHidden === 'true' || input.includeHidden === true ? { $or: [c, { hideSalary: true }] } : { $and: [c, { hideSalary: { $ne: true } }] }; }
    case 'daysAgo': return [1, 3, 7, 15, 30, 90].includes(+one) ? { [def.path]: { $gte: new Date(Date.now() - one * 864e5) } } : null;
    case 'dateRange': { const [from, to] = bounds(v).map(d => d ? new Date(d) : null); const c = {};
      if (from && !isNaN(from)) c.$gte = from; if (to && !isNaN(to)) c.$lte = to;
      return Object.keys(c).length ? { [def.path]: c } : null; }
    case 'flag': return one === 'true' ? { [def.path]: def.value } : null;
    case 'geo': { const [lng, lat, km] = toArray(v).join(',').split(',').map(number);
      if (lng === null || lat === null) return null;
      return { [def.path]: { $geoWithin: { $centerSphere: [[lng, lat], Math.min(km || 25, 100) / 6378.1] } } }; }
  }
}

async function buildMatch(resource, input, base = {}, skip) {
  const off = new Set((await FilterSetting.find({ resource, enabled: false }).lean()).map(s => s.key));
  const and = [base];
  for (const [key, def] of Object.entries(configs[resource].filters)) {
    if (key === skip || off.has(key) || input[key] === undefined || input[key] === '') continue;
    const c = await clause(def, input[key], input, key);
    if (c) and.push(c);
  }
  return { $and: and };
}

// cursor pagination on (sortField, _id) + disjunctive facet counts
async function search(Model, resource, input = {}, { base = {}, select, populate } = {}) {
  const config = configs[resource];
  const sortKey = Object.hasOwn(config.sorts, input.sort) ? input.sort : Object.keys(config.sorts)[0];
  const [[field, dir]] = Object.entries(config.sorts[sortKey]);
  const limit = Math.min(Math.max(parseInt(input.limit) || 20, 1), 50);
  const match = await buildMatch(resource, input, base);
  const page = [match];
  if (input.cursor) {
    let c; try { c = JSON.parse(Buffer.from(String(input.cursor), 'base64url')); } catch { throw new ApiError(400, 'Bad cursor'); }
    const value = Model.schema.path(field).instance === 'Date' ? new Date(c.v) : Number(c.v);
    const op = dir === 1 ? '$gt' : '$lt';
    page.push({ $or: [{ [field]: { [op]: value } }, { [field]: value, _id: { [op]: String(c.id) } }] });
  }
  let query = Model.find({ $and: page }).sort({ [field]: dir, _id: dir }).limit(limit + 1).select(select || '').lean();
  if (populate) query = query.populate(populate);
  const [rows, total] = await Promise.all([query, Model.countDocuments(match)]);
  const more = rows.length > limit, items = rows.slice(0, limit), last = items.at(-1);
  const nextCursor = more ? Buffer.from(JSON.stringify({ v: last[field], id: last._id })).toString('base64url') : null;
  const facets = {};
  await Promise.all((config.facets || []).map(async key => {
    const path = config.filters[key].path;
    const rowsF = await Model.aggregate([{ $match: await buildMatch(resource, input, base, key) }, { $unwind: '$' + path },
      { $group: { _id: '$' + path, count: { $sum: 1 } } }, { $sort: { count: -1 } }, { $limit: 30 }]);
    facets[key] = rowsF.map(r => ({ value: r._id, count: r.count }));
  }));
  const applied = Object.keys(config.filters).filter(k => input[k] !== undefined && input[k] !== '').map(key => ({ key, values: toArray(input[key]) }));
  const suggestions = [];
  if (!total) for (const { key } of applied) {
    const count = await Model.countDocuments(await buildMatch(resource, input, base, key));
    if (count) suggestions.push({ remove: key, count });
  }
  return { items, page: { nextCursor, total }, facets, applied, suggestions };
}
const send = (res, { items, ...extra }) => res.json({ success: true, data: items, ...extra });
module.exports = { search, buildMatch, send };
