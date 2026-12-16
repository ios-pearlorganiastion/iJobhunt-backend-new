// controller adapter: runs a service and turns its result into the HTTP response
module.exports = service => async (req, res) => {
  const r = await service(req);
  if (r.cookie) res.cookie('refresh', ...r.cookie);
  if (r.cookies) for (const c of r.cookies) res.cookie(...c);
  if (r.clearCookie) res.clearCookie('refresh', r.clearCookie);
  if (r.file) return res.type('text/csv').attachment(r.file.name).send(r.file.body);
  if (r.list) { const { items, ...rest } = r.list; return res.json({ success: true, data: items, ...rest }); }
  res.status(r.status || 200).json({ success: true, data: r.data, ...r.extra });
};
