const nodemailer = require('nodemailer');
exports.sendMail = async (to, subject, text) => {
  const { SMTP_URL, MAIL_FROM } = process.env;
  if (SMTP_URL) return nodemailer.createTransport(SMTP_URL).sendMail({ from: MAIL_FROM, to, subject, text });
  if (process.env.NODE_ENV === 'production') throw new Error('SMTP_URL is not configured');
  console.log(`[dev mail] ${to} | ${subject} | ${text}`);
};
