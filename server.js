require('dotenv').config();
const dns = require("node:dns");
dns.setServers(["8.8.8.8", "1.1.1.1"]);
for (const k of ['MONGO_URI','JWT_SECRET','JWT_REFRESH_SECRET']) if (!process.env[k]) throw new Error(`Missing env ${k}`);
const app = require('./src/app');
const { runAlerts } = require('./src/services/alert.service');
const connectDB = require('./src/config/database');
connectDB().then(() => {
  const port = process.env.PORT || 5000;
  app.listen(port, () => console.log(`API on :${port}`));
  setInterval(() => runAlerts().catch(console.error), 15 * 60 * 1000);
}).catch(error => { console.error(error); process.exit(1); });
