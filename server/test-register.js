const mongoose = require('mongoose');
const User = require('./models/User');
const bcrypt = require('bcryptjs');
require('dotenv').config();

async function testRegister() {
  try {
    await mongoose.connect('mongodb://localhost:27017/transport');
    console.log('✅ Connected to MongoDB');

    // Check if user exists
    const existingUser = await User.findOne({ email: 'saaraniyas2003@gmail.com' });
    if (existingUser) {
      console.log('⚠️ User already exists:', existingUser.email);
      console.log('Deleting existing user...');
      await User.deleteOne({ email: 'saaraniyas2003@gmail.com' });
      console.log('✅ User deleted');
    }

    // Create new user
    const user = await User.create({
      name: 'Sahara',
      email: 'saaraniyas2003@gmail.com',
      password: 'password123',
      role: 'passenger'
    });

    console.log('✅ User created successfully!');
    console.log('User ID:', user._id);
    console.log('Name:', user.name);
    console.log('Email:', user.email);
    console.log('Role:', user.role);

    // Verify password
    const isMatch = await user.comparePassword('password123');
    console.log('Password match:', isMatch);

    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error('Full error:', error);
    process.exit(1);
  }
}

testRegister();
