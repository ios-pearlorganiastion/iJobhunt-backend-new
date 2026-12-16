const { ApiError, escapeRegex } = require('../utils/helpers');
// (node OR express) AND mongodb NOT intern, "exact phrase", prefix*
module.exports = (input, fields) => {
  const tokens = String(input).slice(0, 200).match(/"[^"]*"|\(|\)|[^\s()"]+/g) || [];
  let i = 0;
  const bad = () => { throw new ApiError(400, 'Invalid search expression'); };
  const term = t => {
    const prefix = t.endsWith('*'), word = escapeRegex(t.replace(/^"|"$/g, '').replace(/\*$/, ''));
    const rx = new RegExp(`(^|[^a-z0-9])${word}${prefix ? '' : '($|[^a-z0-9])'}`, 'i');
    return { $or: fields.map(f => ({ [f]: rx })) };
  };
  const unary = () => {
    const t = tokens[i++];
    if (t === undefined || t === ')' || t === 'AND' || t === 'OR') bad();
    if (t === 'NOT') return { $nor: [unary()] };
    if (t === '(') { const e = or(); if (tokens[i++] !== ')') bad(); return e; }
    return term(t);
  };
  const and = () => {
    const parts = [unary()];
    while (i < tokens.length && tokens[i] !== 'OR' && tokens[i] !== ')') { if (tokens[i] === 'AND') i++; parts.push(unary()); }
    return parts.length > 1 ? { $and: parts } : parts[0];
  };
  const or = () => {
    const parts = [and()];
    while (tokens[i] === 'OR') { i++; parts.push(and()); }
    return parts.length > 1 ? { $or: parts } : parts[0];
  };
  if (!tokens.length) return {};
  const result = or();
  if (i < tokens.length) bad();
  return result;
};
