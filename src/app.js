const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cookies = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const app = express();
app.set('trust proxy', 1);
app.use(helmet(), cors({ origin: process.env.CLIENT_URL || 'http://localhost:3000', credentials: true }));
app.post('/api/v1/payments/webhook', express.raw({ type: '*/*' }), require('./controllers/payment.controller').webhook);
app.use(express.json({ limit: '200kb' }), cookies(), (req, res, next) => { req.body ||= {}; next(); });
app.use(rateLimit({ windowMs: 60000, limit: 200 }));
app.use('/api/v1/auth', rateLimit({ windowMs: 15 * 60000, limit: 50 }));
app.use('/api/v1', require('./routes'));
app.use((req, res) => res.status(404).json({ success: false, message: 'Route not found' }));
app.use(require('./middlewares/error'));
module.exports = app;
   