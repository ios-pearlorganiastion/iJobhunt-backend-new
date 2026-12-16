const { ApiError } = require('../utils/helpers');
const razorpay = async (path, body) => {
  const { RAZORPAY_KEY_ID: id, RAZORPAY_KEY_SECRET: key } = process.env;
  if (!id || !key) throw new ApiError(503, 'Payments are not configured');
  const r = await fetch('https://api.razorpay.com/v1' + path, { method: 'POST', body: JSON.stringify(body),
    headers: { 'Content-Type': 'application/json', Authorization: 'Basic ' + Buffer.from(`${id}:${key}`).toString('base64') } });
  if (!r.ok) throw new ApiError(502, 'Payment gateway error');
  return r.json();
};
module.exports = razorpay;
