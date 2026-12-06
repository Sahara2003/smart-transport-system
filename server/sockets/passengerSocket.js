const Bus = require('../models/Bus');
const User = require('../models/User');

async function getPassengerCount(busId) {
  try {
    const bus = await Bus.findById(busId).select('passengerCount capacity availableSeats');
    return bus ? bus.passengerCount || 0 : 0;
  } catch (error) {
    console.error('Error getting passenger count:', error.message);
    return 0;
  }
}

module.exports = (io) => {
  io.on('connection', (socket) => {
    console.log('🟢 Socket connected:', socket.id);

    // Join bus room
    socket.on('join-bus', (busId) => {
      if (!busId) return;
      socket.join(`bus_${busId}`);
      console.log(`🚍 Socket ${socket.id} joined bus_${busId}`);
    });

    // Join user room
    socket.on('join-user', (userId) => {
      if (!userId) return;
      socket.join(`user_${userId}`);
      console.log(`👤 Socket ${socket.id} joined user_${userId}`);
    });

    // Join conductor room
    socket.on('join-conductor', async (userId) => {
      socket.join('conductors');
      if (userId) {
        socket.join(`conductor_${userId}`);
        socket.join(`user_${userId}`);
        try {
          await User.findByIdAndUpdate(userId, { socketId: socket.id });
        } catch (err) {
          // Ignore invalid id
        }
      }
      console.log(`👨‍✈️ Conductor ${userId || socket.id} joined rooms`);
    });

    // Join admin room
    socket.on('join-admin', () => {
      socket.join('admin');
      console.log(`🛡️ Admin socket ${socket.id} joined admin room`);
    });

    // Live GPS location update from conductor/driver/simulator
    socket.on('send-location', async (data) => {
      try {
        const { busId, location, speed, heading, status, currentStop, nextStop } = data || {};
        if (!busId || !location || typeof location.lat !== 'number' || typeof location.lng !== 'number') {
          return;
        }

        const update = {
          currentLocation: {
            lat: location.lat,
            lng: location.lng,
            lastUpdated: new Date(),
          },
        };
        if (speed !== undefined) update.speed = Number(speed);
        if (heading !== undefined) update.heading = Number(heading);
        if (status) update.status = status;
        if (currentStop) update.currentStop = currentStop;
        if (nextStop) update.nextStop = nextStop;

        const bus = await Bus.findByIdAndUpdate(busId, update, { new: true })
          .populate('route', 'routeNumber name');

        const payload = {
          busId: String(busId),
          busNumber: bus?.busNumber,
          location: bus?.currentLocation || update.currentLocation,
          speed: bus?.speed ?? update.speed ?? 0,
          heading: bus?.heading ?? update.heading ?? 0,
          status: bus?.status || status || 'on-trip',
          route: bus?.route || undefined,
          passengerCount: bus?.passengerCount ?? 0,
          availableSeats: bus?.availableSeats ?? 45,
          capacity: bus?.capacity ?? 45,
        };

        io.emit('receive-location', payload);
        io.to(`bus_${busId}`).emit('bus-location-update', payload);
      } catch (error) {
        console.error('❌ send-location error:', error.message);
      }
    });

    // Conductor test/manual notification relay
    socket.on('conductor_notification', (data) => {
      socket.emit('conductor_notification', data);
      io.to('conductors').emit('conductor_notification', data);
    });

    // Passenger enters bus
    socket.on('passenger-enter', async (data) => {
      try {
        const { busId, seatNumber, passengerId } = data || {};
        if (!busId) return;
        const count = await getPassengerCount(busId);
        io.to(`bus_${busId}`).emit('passenger-entered', {
          busId,
          seatNumber,
          passengerId,
          passengerCount: count,
          timestamp: new Date(),
        });
      } catch (err) {
        console.error('passenger-enter error:', err.message);
      }
    });

    // Passenger leaves bus
    socket.on('passenger-leave', async (data) => {
      try {
        const { busId, seatNumber, passengerId } = data || {};
        if (!busId) return;
        const count = await getPassengerCount(busId);
        io.to(`bus_${busId}`).emit('passenger-left', {
          busId,
          seatNumber,
          passengerId,
          passengerCount: count,
          timestamp: new Date(),
        });
      } catch (err) {
        console.error('passenger-leave error:', err.message);
      }
    });

    // Get live passenger count
    socket.on('get-passenger-count', async (busId) => {
      const count = await getPassengerCount(busId);
      socket.emit('passenger-count', { busId, count });
    });

    socket.on('disconnect', () => {
      console.log('🔴 Socket disconnected:', socket.id);
    });
  });
};
