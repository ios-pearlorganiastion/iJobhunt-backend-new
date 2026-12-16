require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const connectDB = require('../src/config/database');
const { User, Taxonomy, Plan } = require('../src/models');
(async () => {
  const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD');
  await connectDB();
  if (!await User.exists({ email: ADMIN_EMAIL.toLowerCase() })) await User.create({ name: 'Admin', email: ADMIN_EMAIL, role: 'admin', passwordHash: await bcrypt.hash(ADMIN_PASSWORD, 12) });
  for (const [type, name, aliases] of [['city','bengaluru',['bangalore','blr']], ['city','mumbai',['bombay']], ['city','dehradun',[]], ['skill','javascript',['js','java script']], ['skill','node.js',['node','nodejs']], ['skill','mongodb',['mongo']]])
    await Taxonomy.updateOne({ type, name }, { aliases }, { upsert: true });
  if (!await Plan.exists({})) await Plan.create([{ name: 'Starter', price: 999, credits: 25 }, { name: 'Growth', price: 3999, credits: 150 }]);
  console.log('Seeded'); await mongoose.disconnect();
})().catch(e => { console.error(e); process.exit(1); });
