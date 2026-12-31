const mongoose = require('mongoose');
require('dotenv').config();

// Import models
const User = require('./models/User');
const Bus = require('./models/Bus');
const Route = require('./models/Route');
const BusStop = require('./models/BusStop');
const Seat = require('./models/Seat');

// Sri Lanka cities and their coordinates
const SRI_LANKA_STOPS = [
  // Colombo and suburbs
  { name: 'Colombo Fort', location: { lat: 6.9344, lng: 79.8427 }, address: 'Colombo 01', facilities: ['shelter', 'seating', 'ticket office', 'restroom'] },
  { name: 'Pettah Bus Station', location: { lat: 6.9369, lng: 79.8533 }, address: 'Colombo 11', facilities: ['shelter', 'seating', 'restroom'] },
  { name: 'Borella Junction', location: { lat: 6.9143, lng: 79.8736 }, address: 'Colombo 08', facilities: ['shelter', 'seating'] },
  { name: 'Maradana', location: { lat: 6.9287, lng: 79.8621 }, address: 'Colombo 10', facilities: ['shelter', 'seating', 'ticket office'] },
  { name: 'Wellawatte', location: { lat: 6.8797, lng: 79.8630 }, address: 'Colombo 06', facilities: ['shelter', 'seating'] },
  { name: 'Dehiwala', location: { lat: 6.8432, lng: 79.8696 }, address: 'Dehiwala', facilities: ['shelter', 'seating'] },
  { name: 'Mount Lavinia', location: { lat: 6.8282, lng: 79.8657 }, address: 'Mount Lavinia', facilities: ['shelter', 'seating', 'restroom'] },
  
  // Kandy
  { name: 'Kandy Bus Station', location: { lat: 7.2906, lng: 80.6337 }, address: 'Kandy', facilities: ['shelter', 'seating', 'ticket office', 'restroom'] },
  { name: 'Katugastota', location: { lat: 7.3218, lng: 80.6184 }, address: 'Katugastota', facilities: ['shelter', 'seating'] },
  { name: 'Peradeniya', location: { lat: 7.2730, lng: 80.5962 }, address: 'Peradeniya', facilities: ['shelter', 'seating'] },
  
  // Galle
  { name: 'Galle Fort', location: { lat: 6.0535, lng: 80.2210 }, address: 'Galle', facilities: ['shelter', 'seating', 'ticket office'] },
  { name: 'Galle Bus Stand', location: { lat: 6.0364, lng: 80.2161 }, address: 'Galle', facilities: ['shelter', 'seating', 'restroom'] },
  
  // Jaffna
  { name: 'Jaffna Bus Station', location: { lat: 9.6615, lng: 80.0255 }, address: 'Jaffna', facilities: ['shelter', 'seating', 'ticket office'] },
  { name: 'Jaffna Town', location: { lat: 9.6686, lng: 80.0086 }, address: 'Jaffna', facilities: ['shelter', 'seating'] },
  
  // Anuradhapura
  { name: 'Anuradhapura Bus Station', location: { lat: 8.3350, lng: 80.4108 }, address: 'Anuradhapura', facilities: ['shelter', 'seating', 'restroom'] },
  
  // Polonnaruwa
  { name: 'Polonnaruwa Bus Stand', location: { lat: 7.9390, lng: 81.0000 }, address: 'Polonnaruwa', facilities: ['shelter', 'seating'] },
  
  // Trincomalee
  { name: 'Trincomalee Bus Station', location: { lat: 8.5874, lng: 81.2152 }, address: 'Trincomalee', facilities: ['shelter', 'seating', 'ticket office'] },
  
  // Badulla
  { name: 'Badulla Bus Station', location: { lat: 6.9844, lng: 81.0632 }, address: 'Badulla', facilities: ['shelter', 'seating'] },
  
  // Ratnapura
  { name: 'Ratnapura Bus Station', location: { lat: 6.6935, lng: 80.3856 }, address: 'Ratnapura', facilities: ['shelter', 'seating', 'restroom'] },
  
  // Negombo
  { name: 'Negombo Bus Station', location: { lat: 7.2168, lng: 79.8381 }, address: 'Negombo', facilities: ['shelter', 'seating', 'restroom'] },
];

// Sri Lanka routes
const SRI_LANKA_ROUTES = [
  {
    routeNumber: 'C01',
    name: 'Colombo - Kandy',
    stops: ['Colombo Fort', 'Borella Junction', 'Wellawatte', 'Peradeniya', 'Kandy Bus Station'],
    distance: 115,
    estimatedDuration: 180,
    fare: 500
  },
  {
    routeNumber: 'C02',
    name: 'Colombo - Galle',
    stops: ['Colombo Fort', 'Dehiwala', 'Mount Lavinia', 'Galle Bus Stand', 'Galle Fort'],
    distance: 120,
    estimatedDuration: 150,
    fare: 450
  },
  {
    routeNumber: 'C03',
    name: 'Colombo - Negombo',
    stops: ['Colombo Fort', 'Wellawatte', 'Negombo Bus Station'],
    distance: 40,
    estimatedDuration: 60,
    fare: 200
  },
  {
    routeNumber: 'C04',
    name: 'Kandy - Badulla',
    stops: ['Kandy Bus Station', 'Katugastota', 'Polonnaruwa Bus Stand', 'Badulla Bus Station'],
    distance: 130,
    estimatedDuration: 200,
    fare: 550
  },
  {
    routeNumber: 'C05',
    name: 'Colombo - Jaffna',
    stops: ['Colombo Fort', 'Anuradhapura Bus Station', 'Jaffna Town', 'Jaffna Bus Station'],
    distance: 400,
    estimatedDuration: 480,
    fare: 1200
  }
];

async function seedSriLankaData() {
  try {
    await mongoose.connect(
      process.env.MONGO_URI ||
        process.env.MONGODB_URI ||
        'mongodb://localhost:27017/transport'
    );
    console.log('✅ Connected to MongoDB');

    // Clear existing transit data
    await BusStop.deleteMany({});
    await Route.deleteMany({});
    await Bus.deleteMany({});
    await Seat.deleteMany({});
    console.log('🗑️ Cleared existing data');

    // Create bus stops
    const stopsMap = {};
    const createdStops = [];
    for (const stopData of SRI_LANKA_STOPS) {
      const stop = await BusStop.create(stopData);
      stopsMap[stopData.name] = stop._id;
      createdStops.push(stop);
      console.log(`✅ Created stop: ${stopData.name}`);
    }
    console.log(`✅ Created ${createdStops.length} bus stops`);

    // Create routes with proper stop references
    const createdRoutes = [];
    for (const routeData of SRI_LANKA_ROUTES) {
      const routeStops = routeData.stops.map((stopName, index) => {
        const stopId = stopsMap[stopName];
        if (!stopId) {
          console.warn(`⚠️ Stop not found: ${stopName}`);
          return null;
        }
        return {
          stop: stopId,
          sequence: index + 1,
          timeFromStart: index * 5
        };
      }).filter(s => s !== null);

      const route = await Route.create({
        routeNumber: routeData.routeNumber,
        name: routeData.name,
        stops: routeStops,
        distance: routeData.distance,
        estimatedDuration: routeData.estimatedDuration,
        fare: routeData.fare,
        schedule: [
          {
            day: 'weekday',
            firstDeparture: '06:00',
            lastDeparture: '22:00',
            frequency: 30
          },
          {
            day: 'saturday',
            firstDeparture: '07:00',
            lastDeparture: '21:00',
            frequency: 45
          },
          {
            day: 'sunday',
            firstDeparture: '08:00',
            lastDeparture: '20:00',
            frequency: 60
          }
        ],
        isActive: true
      });
      createdRoutes.push(route);
      console.log(`✅ Created route: ${routeData.routeNumber} - ${routeData.name}`);
    }

    // Create buses
    const buses = [];
    const busData = [
      { busNumber: 'SL-001', plateNumber: 'NC 1234', capacity: 45, route: createdRoutes[0]._id },
      { busNumber: 'SL-002', plateNumber: 'NC 5678', capacity: 40, route: createdRoutes[0]._id },
      { busNumber: 'SL-003', plateNumber: 'NC 9012', capacity: 35, route: createdRoutes[1]._id },
      { busNumber: 'SL-004', plateNumber: 'NC 3456', capacity: 50, route: createdRoutes[2]._id },
      { busNumber: 'SL-005', plateNumber: 'NC 7890', capacity: 42, route: createdRoutes[3]._id }
    ];

    for (const data of busData) {
      const bus = await Bus.create({
        ...data,
        status: 'available',
        speed: 0,
        heading: 0,
        currentLocation: {
          lat: SRI_LANKA_STOPS[0].location.lat,
          lng: SRI_LANKA_STOPS[0].location.lng,
          lastUpdated: new Date()
        }
      });
      buses.push(bus);
      const rows = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];
      const seats = [];
      let count = 0;
      for (const r of rows) {
        for (let c = 1; c <= 5; c++) {
          if (count >= bus.capacity) break;
          seats.push({ bus: bus._id, seatNumber: `${r}${c}`, status: 'available' });
          count += 1;
        }
        if (count >= bus.capacity) break;
      }
      if (seats.length) await Seat.insertMany(seats);
      console.log(`✅ Created bus: ${data.busNumber} (${seats.length} seats)`);
    }

    // Create default users if missing
    const seedUsers = [
      {
        name: 'Admin',
        email: 'admin@test.com',
        password: 'admin123',
        role: 'admin',
        phone: '0710000000',
      },
      {
        name: 'System Admin',
        email: 'admin@transport.com',
        password: 'admin123',
        role: 'admin',
        phone: '0710000001',
      },
      {
        name: 'Sri Lanka Conductor',
        email: 'conductor@srilanka.com',
        password: 'conductor123',
        role: 'conductor',
        phone: '0771234568',
        assignedBus: buses[0]?._id,
      },
      {
        name: 'Sri Lanka Driver',
        email: 'driver@srilanka.com',
        password: 'driver123',
        role: 'driver',
        phone: '0771234567',
        assignedBus: buses[0]?._id,
      },
      {
        name: 'Demo Passenger',
        email: 'passenger@srilanka.com',
        password: 'passenger123',
        role: 'passenger',
        phone: '0771234569',
      },
    ];

    for (const u of seedUsers) {
      const exists = await User.findOne({ email: u.email });
      if (!exists) {
        await User.create(u);
        console.log(`✅ Created ${u.role} user: ${u.email}`);
      }
    }

    console.log('\n🎉 Sri Lanka data seeded successfully!');
    console.log(`📊 Summary:`);
    console.log(`  - ${createdStops.length} bus stops across Sri Lanka`);
    console.log(`  - ${createdRoutes.length} routes`);
    console.log(`  - ${buses.length} buses`);
    console.log(`  - 1 driver user (driver@srilanka.com)`);
    console.log('\n📍 Major cities covered:');
    console.log('  - Colombo, Kandy, Galle, Jaffna, Anuradhapura');
    console.log('  - Polonnaruwa, Trincomalee, Badulla, Ratnapura, Negombo');
    console.log('\n🔑 Test credentials:');
    console.log('  Admin: admin@transport.com / admin123');
    console.log('  Driver: driver@srilanka.com / driver123');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding data:', error);
    process.exit(1);
  }
}

seedSriLankaData();
