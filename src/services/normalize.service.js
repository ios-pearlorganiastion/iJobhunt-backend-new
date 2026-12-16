const Taxonomy = require('../models/taxonomy.model');
const { escapeRegex, toArray } = require('../utils/helpers');
// maps aliases to canonical names (Bangalore -> bengaluru, JS -> javascript)
const normalize = async (type, values) => Promise.all(toArray(values).map(async v => {
  const rx = new RegExp(`^${escapeRegex(v.trim())}$`, 'i');
  const hit = await Taxonomy.findOne({ type, active: true, $or: [{ name: rx }, { aliases: rx }] }).lean();
  return (hit?.name || v).trim().toLowerCase();
}));
// normalise on write for jobs and profiles
const normalizeDoc = async d => {
  if (d.skills !== undefined) d.skills = await normalize('skill', d.skills);
  if (d.preferredCities !== undefined) d.preferredCities = await normalize('city', d.preferredCities);
  if (d.location?.city) d.location.city = (await normalize('city', d.location.city))[0];
  for (const k of ['industry','designation','department']) if (d[k]) d[k] = String(d[k]).trim().toLowerCase();
  return d;
};
module.exports = { normalize, normalizeDoc };
