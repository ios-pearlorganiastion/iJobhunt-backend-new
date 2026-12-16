const pdf = require('pdf-parse/lib/pdf-parse.js');
const mammoth = require('mammoth');
const Taxonomy = require('../models/taxonomy.model');
const { escapeRegex } = require('../utils/helpers');
// fills only empty profile fields; the seeker reviews them afterwards
module.exports = async (file, profile) => {
  const text = file.mimetype === 'application/pdf' ? (await pdf(file.buffer)).text : (await mammoth.extractRawText({ buffer: file.buffer })).value;
  if (!profile.skills.length) {
    const skills = await Taxonomy.find({ type: 'skill', active: true }).lean();
    profile.skills = skills.filter(s => [s.name, ...s.aliases].some(n => new RegExp(`(^|[^a-z0-9])${escapeRegex(n)}($|[^a-z0-9+#])`, 'i').test(text))).map(s => s.name);
  }
  const years = text.match(/(\d+(\.\d)?)\+?\s*years?( of)? experience/i);
  if (!profile.totalExp && years) profile.totalExp = Number(years[1]);
};
