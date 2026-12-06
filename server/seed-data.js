const mongoose = require('mongoose');
require('dotenv').config();

// Import models
const User = require('./models/User');
const Bus = require('./models/Bus');
const Route = require('./models/Route');
const BusStop = require('./models/BusStop');

async function seedData() {
  try {
    await mongoose.connect(
      process.env.MONGO_URI ||
        process.env.MONGODB_URI ||
        'mongodb://localhost:27017/transport'
    );
    console.log('✅ Connected to MongoDB');

    // Create bus stops
    const stops = await BusStop.create([
      {
        name: 'Central Station',
        location: { lat: 27.7172, lng: 85.3240 },
        address: 'Kathmandu, Nepal',
        facilities: ['shelter', 'seating', 'ticket office']
      },
      {
        name: 'City Mall',
        location: { lat: 27.7100, lng: 85.3300 },
        address: 'Kathmandu, Nepal',
        facilities: ['shelter', 'seating']
      },
      {
        name: 'Hospital Junction',
        location: { lat: 27.7250, lng: 85.3180 },
        address: 'Kathmandu, Nepal',
        facilities: ['shelter']
      },
      {
        name: 'Bus Park',
        location: { lat: 27.7020, lng: 85.3150 },
        address: 'Kathmandu, Nepal',
        facilities: ['shelter', 'seating', 'restroom']
      }
    ]);
    console.log(`✅ Created ${stops.length} bus stops`);

    // Create a route
    const route = await Route.create({
      routeNumber: 'R-101',
      name: 'Central Station to Bus Park',
      stops: stops.map((stop, index) => ({
        stop: stop._id,
        sequence: index + 1,
        timeFromStart: index * 5
      })),
      distance: 6.5,
      estimatedDuration: 25,
      fare: 30,
      schedule: [
        {
          day: 'weekday',
          firstDeparture: '06:00',
          lastDeparture: '22:00',
          frequency: 15
        }
      ],
      isActive: true
    });
    console.log(`✅ Created route: ${route.routeNumber}`);

    // Create buses
    const buses = await Bus.create([
      {
        busNumber: 'BUS-001',
        plateNumber: 'BA 1 KA 1234',
        capacity: 45,
        status: 'available',
        route: route._id,
        speed: 0,
        heading: 0
      },
      {
        busNumber: 'BUS-002',
        plateNumber: 'BA 1 KA 5678',
        capacity: 40,
        status: 'available',
        route: route._id,
        speed: 0,
        heading: 0
      }
    ]);
    console.log(`✅ Created ${buses.length} buses`);

    console.log('\n🎉 Sample data created successfully!');
    console.log('📊 Summary:');
    console.log(`  - ${stops.length} bus stops`);
    console.log(`  - 1 route (${route.routeNumber})`);
    console.log(`  - ${buses.length} buses`);
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

seedData();

