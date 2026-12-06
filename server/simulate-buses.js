const mongoose = require('mongoose');
const { io: socketClient } = require('socket.io-client');
require('dotenv').config();
const Bus = require('./models/Bus');
const BusStop = require('./models/BusStop');

// Sri Lanka bus routes with waypoints
const BUS_ROUTES = {
  'SL-001': {
    stops: ['Colombo Fort', 'Borella Junction', 'Wellawatte', 'Peradeniya', 'Kandy Bus Station'],
    currentIndex: 0,
    progress: 0,
  },
  'SL-002': {
    stops: ['Colombo Fort', 'Dehiwala', 'Mount Lavinia', 'Galle Bus Stand', 'Galle Fort'],
    currentIndex: 0,
    progress: 0,
  },
  'SL-003': {
    stops: ['Colombo Fort', 'Wellawatte', 'Negombo Bus Station'],
    currentIndex: 0,
    progress: 0,
  },
  'SL-004': {
    stops: ['Kandy Bus Station', 'Katugastota', 'Polonnaruwa Bus Stand', 'Badulla Bus Station'],
    currentIndex: 0,
    progress: 0,
  },
  'SL-005': {
    stops: ['Colombo Fort', 'Anuradhapura Bus Station', 'Jaffna Town', 'Jaffna Bus Station'],
    currentIndex: 0,
    progress: 0,
  },
};

const SERVER_URL = process.env.SERVER_URL || `http://localhost:${process.env.PORT || 5050}`;
const socket = socketClient(SERVER_URL, {
  transports: ['websocket', 'polling'],
  reconnection: true,
});

socket.on('connect', () => {
  console.log('📡 Simulator connected to Socket.IO:', socket.id);
});

let stopMap = {};
let initialized = false;

async function init() {
  const uri =
    process.env.MONGO_URI ||
    process.env.MONGODB_URI ||
    'mongodb://localhost:27017/transport';
  await mongoose.connect(uri);
  console.log('✅ Connected to MongoDB');

  const allStops = await BusStop.find({});
  stopMap = {};
  allStops.forEach((stop) => {
    stopMap[stop.name] = stop;
  });
  initialized = true;
}

async function simulateBuses() {
  try {
    if (!initialized) await init();

    const buses = await Bus.find({});
    if (buses.length === 0) {
      console.log('⚠️ No buses found. Please run seed-srilanka.js first');
      return;
    }

    for (const bus of buses) {
      const route = BUS_ROUTES[bus.busNumber];
      if (!route) continue;

      const stopNames = route.stops;
      const currentStopIndex = route.currentIndex % stopNames.length;
      const nextStopIndex = (currentStopIndex + 1) % stopNames.length;

      const currentStop = stopMap[stopNames[currentStopIndex]];
      const nextStop = stopMap[stopNames[nextStopIndex]];
      if (!currentStop || !nextStop) continue;

      route.progress += 0.2;
      if (route.progress >= 1) {
        route.progress = 0;
        route.currentIndex = nextStopIndex;
      }

      const lat =
        currentStop.location.lat +
        (nextStop.location.lat - currentStop.location.lat) * route.progress;
      const lng =
        currentStop.location.lng +
        (nextStop.location.lng - currentStop.location.lng) * route.progress;
      const speed = Math.round(35 + Math.random() * 15);

      await Bus.findByIdAndUpdate(bus._id, {
        currentLocation: { lat, lng, lastUpdated: new Date() },
        currentStop: currentStop._id,
        nextStop: nextStop._id,
        speed,
        status: 'on-trip',
      });

      if (socket.connected) {
        socket.emit('send-location', {
          busId: bus._id.toString(),
          location: { lat, lng, lastUpdated: new Date() },
          speed,
          status: 'on-trip',
          currentStop: currentStop._id,
          nextStop: nextStop._id,
        });
      }

      console.log(
        `🚌 ${bus.busNumber}: ${currentStop.name} → ${nextStop.name} (${Math.round(
          route.progress * 100
        )}%)`
      );
    }
  } catch (error) {
    console.error('❌ Simulator error:', error.message);
  }
}

if (require.main === module) {
  simulateBuses();
  setInterval(simulateBuses, 5000);
}

module.exports = { simulateBuses };
