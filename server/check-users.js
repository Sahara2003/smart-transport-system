require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');

async function checkUsers() {
  const uri = process.env.MONGO_URI || process.env.MONGODB_URI;

  if (!uri) {
    throw new Error('MongoDB connection variable not found');
  }

  await mongoose.connect(uri);

  const users = await User.find(
    {},
    { name: 1, email: 1, role: 1, _id: 0 }
  ).lean();

  console.table(users);

  await mongoose.disconnect();
}

checkUsers().catch(async (error) => {
  console.error('Database check failed:', error.message);
  await mongoose.disconnect();
  process.exit(1);
});
