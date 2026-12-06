const mongoose = require('mongoose');
require('dotenv').config();
const Bus = require('./models/Bus');

async function addLocation() {
  await mongoose.connect(
    process.env.MONGO_URI ||
      process.env.MONGODB_URI ||
      'mongodb://localhost:27017/transport'
  );
  
  const buses = await Bus.find({});
  for (const bus of buses) {
    await Bus.findByIdAndUpdate(bus._id, {
      currentLocation: {
        lat: 6.9344 + Math.random() * 0.5,
        lng: 79.8427 + Math.random() * 0.5,
        lastUpdated: new Date()
      },
      status: 'on-trip',
      speed: 30 + Math.random() * 20
    });
    console.log(`✅ Updated ${bus.busNumber}`);
  }
  
  console.log('✅ All buses updated with locations');
  process.exit(0);
}

addLocation();