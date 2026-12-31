// server/resetUser.js
// List users:   node resetUser.js
// Update user:  node resetUser.js <currentEmail> <newPassword> ["New Name"] [newEmail]
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');

async function main() {
  const uri = process.env.MONGO_URI || process.env.MONGODB_URI;
  if (!uri) throw new Error('No MONGO_URI or MONGODB_URI found in .env');
  await mongoose.connect(uri);

  const [currentEmail, newPassword, newName, newEmail] = process.argv.slice(2);

  if (!currentEmail) {
    const users = await User.find().select('name email role');
    if (!users.length) console.log('No users in this database. Register first.');
    users.forEach(u => console.log(`${u.email} | ${u.name} | ${u.role}`));
    return;
  }

  if (!newPassword) throw new Error('Please give a new password');

  const user = await User.findOne({ email: currentEmail.trim().toLowerCase() });
  if (!user) throw new Error(`No user with email ${currentEmail}`);

  user.password = newPassword; // hashed automatically by the pre-save hook
  if (newName) user.name = newName;
  if (newEmail) user.email = newEmail;
  await user.save();

  console.log(`Updated. Log in with: ${user.email}`);
  console.log('Password check:', (await user.comparePassword(newPassword)) ? 'OK' : 'FAILED');
}

main()
  .catch(err => {
    console.error('Error:', err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
