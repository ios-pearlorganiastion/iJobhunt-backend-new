class ApiError extends Error { constructor(status, message, extra) { super(message); this.status = status; this.extra = extra; } }
const toArray = v => [v].flat().filter(x => ['string','number','boolean'].includes(typeof x) && x !== '').map(String).slice(0, 30);
const pick = (obj = {}, keys) => Object.fromEntries(keys.filter(k => obj[k] !== undefined).map(k => [k, obj[k]]));
const escapeRegex = s => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const ok = (res, data, extra = {}, status = 200) => res.status(status).json({ success: true, data, ...extra });
const found = (doc, name = 'Record') => { if (!doc) throw new ApiError(404, `${name} not found`); return doc; };
module.exports = { ApiError, toArray, pick, escapeRegex, ok, found };
