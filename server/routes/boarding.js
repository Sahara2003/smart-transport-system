const router = require('express').Router();
const Bus = require('../models/Bus');
const Trip = require('../models/Trip');
const Ticket = require('../models/Ticket');
const Payment = require('../models/Payment');
const boardingService = require('../services/boardingService');
const auth = require('../middleware/auth');

// ===== PASSENGER BOARDS =====
router.post('/board', auth, async (req, res) => {
  try {
    const { ticketNumber, busId, stopId } = req.body;
    
    const result = await boardingService.passengerBoards(ticketNumber, busId, stopId);
    
    if (result.success) {
      res.json(result);
    } else {
      res.status(400).json(result);
    }
  } catch (error) {
    console.error('Boarding error:', error);
    res.status(500).json({ message: error.message });
  }
});

// ===== PASSENGER EXITS =====
router.post('/exit', auth, async (req, res) => {
  try {
    const { ticketNumber, busId, stopId } = req.body;
    
    const result = await boardingService.passengerExits(ticketNumber, busId, stopId);
    
    if (result.success) {
      res.json(result);
    } else {
      res.status(400).json(result);
    }
  } catch (error) {
    console.error('Exit error:', error);
    res.status(500).json({ message: error.message });
  }
});

// ===== GET BUS OCCUPANCY =====
router.get('/occupancy/:busId', async (req, res) => {
  try {
    const occupancy = await boardingService.getBusOccupancy(req.params.busId);
    
    if (occupancy) {
      res.json(occupancy);
    } else {
      res.status(404).json({ message: 'Bus not found' });
    }
  } catch (error) {
    console.error('Occupancy error:', error);
    res.status(500).json({ message: error.message });
  }
});

// ===== GET WAITING PASSENGERS =====
router.get('/waiting/:stopId', async (req, res) => {
  try {
    const waiting = await boardingService.getWaitingPassengers(req.params.stopId);
    res.json({ waiting });
  } catch (error) {
    console.error('Waiting passengers error:', error);
    res.status(500).json({ message: error.message });
  }
});

// ===== GET BUS STATUS =====
router.get('/status/:busId', async (req, res) => {
  try {
    const bus = await Bus.findById(req.params.busId)
      .populate('currentStop', 'name location')
      .populate('nextStop', 'name location');
    
    if (!bus) {
      return res.status(404).json({ message: 'Bus not found' });
    }
    
    res.json({
      busNumber: bus.busNumber,
      status: bus.status,
      capacity: bus.capacity,
      passengerCount: bus.passengerCount,
      availableSeats: bus.availableSeats,
      occupiedSeats: bus.occupiedSeats,
      currentStop: bus.currentStop,
      nextStop: bus.nextStop,
      location: bus.currentLocation
    });
  } catch (error) {
    console.error('Bus status error:', error);
    res.status(500).json({ message: error.message });
  }
});

// ===== GET COMPREHENSIVE MY BUS REPORT (CONDUCTOR / ADMIN) =====
router.get('/bus-report/:busId', auth, auth.authorize('conductor', 'admin'), async (req, res) => {
  try {
    const bus = await Bus.findById(req.params.busId)
      .populate('route', 'routeNumber name startLocation endLocation distance estimatedDuration fare')
      .populate('driver', 'name phone email')
      .populate('conductor', 'name phone email');

    if (!bus) {
      return res.status(404).json({ message: 'Bus not found' });
    }

    const [trips, tickets, payments] = await Promise.all([
      Trip.find({ bus: bus._id })
        .populate('route', 'routeNumber name')
        .sort({ startTime: -1 })
        .lean(),
      Ticket.find({ bus: bus._id })
        .populate('route', 'routeNumber name')
        .populate('fromStop', 'name')
        .populate('toStop', 'name')
        .sort({ createdAt: -1 })
        .lean(),
      Payment.find({ bus: bus._id, status: 'succeeded' }).lean(),
    ]);

    const now = new Date();
    const todayKey = now.toISOString().slice(0, 10);
    const monthKey = now.toISOString().slice(0, 7);

    const activeBookings = tickets.filter((t) => t.status !== 'cancelled');
    const confirmedBookings = activeBookings.filter((t) =>
      ['confirmed', 'checked-in', 'used'].includes(t.status)
    );
    const totalTrips = trips.length;
    const completedTrips = trips.filter((tr) => tr.status === 'completed').length;
    const inProgressTrips = trips.filter((tr) => tr.status === 'in-progress').length;
    const scheduledTrips = trips.filter((tr) => tr.status === 'scheduled').length;

    const paymentRevenue = payments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
    const ticketRevenue = confirmedBookings.reduce((sum, t) => sum + (Number(t.fare) || 0), 0);
    const totalRevenue = paymentRevenue > 0 ? paymentRevenue : ticketRevenue;

    const dailyMap = new Map();
    const monthlyMap = new Map();

    const ensureBucket = (map, key, label) => {
      if (!map.has(key)) {
        map.set(key, {
          period: label,
          trips: 0,
          completedTrips: 0,
          bookings: 0,
          passengers: 0,
          revenue: 0,
        });
      }
      return map.get(key);
    };

    for (const tr of trips) {
      const dt = new Date(tr.startTime || tr.createdAt || now);
      if (Number.isNaN(dt.getTime())) continue;
      const dKey = dt.toISOString().slice(0, 10);
      const mKey = dt.toISOString().slice(0, 7);
      const dBucket = ensureBucket(dailyMap, dKey, dKey);
      const mBucket = ensureBucket(monthlyMap, mKey, mKey);
      dBucket.trips += 1;
      mBucket.trips += 1;
      if (tr.status === 'completed') {
        dBucket.completedTrips += 1;
        mBucket.completedTrips += 1;
      }
    }

    for (const tk of activeBookings) {
      const dt = new Date(tk.travelDate || tk.createdAt || now);
      if (Number.isNaN(dt.getTime())) continue;
      const dKey = dt.toISOString().slice(0, 10);
      const mKey = dt.toISOString().slice(0, 7);
      const isConfirmed = ['confirmed', 'checked-in', 'used'].includes(tk.status);
      const fare = isConfirmed ? Number(tk.fare) || 0 : 0;
      const dBucket = ensureBucket(dailyMap, dKey, dKey);
      const mBucket = ensureBucket(monthlyMap, mKey, mKey);
      dBucket.bookings += 1;
      mBucket.bookings += 1;
      if (isConfirmed) {
        dBucket.passengers += 1;
        mBucket.passengers += 1;
        dBucket.revenue += fare;
        mBucket.revenue += fare;
      }
    }

    const dailyReport = Array.from(dailyMap.entries())
      .sort((a, b) => b[0].localeCompare(a[0]))
      .slice(0, 14)
      .map(([, val]) => val);

    const monthlyReport = Array.from(monthlyMap.entries())
      .sort((a, b) => b[0].localeCompare(a[0]))
      .slice(0, 12)
      .map(([, val]) => val);

    const todayStats = dailyMap.get(todayKey) || {
      period: todayKey,
      trips: 0,
      completedTrips: 0,
      bookings: 0,
      passengers: 0,
      revenue: 0,
    };
    const monthStats = monthlyMap.get(monthKey) || {
      period: monthKey,
      trips: 0,
      completedTrips: 0,
      bookings: 0,
      passengers: 0,
      revenue: 0,
    };

    const totalBookedSeats = activeBookings.filter(
      (t) => ['confirmed', 'checked-in'].includes(t.status)
    ).length;

    return res.json({
      bus: {
        _id: bus._id,
        busNumber: bus.busNumber,
        plateNumber: bus.plateNumber || 'N/A',
        model: bus.model || 'Standard Coach',
        capacity: bus.capacity || 45,
        status: bus.status,
        passengerCount: bus.passengerCount || 0,
        availableSeats: bus.availableSeats ?? (bus.capacity || 45),
        occupiedSeats: Array.isArray(bus.occupiedSeats) ? bus.occupiedSeats : [],
        driver: bus.driver || null,
        conductor: bus.conductor || null,
      },
      route: bus.route || null,
      summary: {
        totalTrips,
        completedTrips,
        inProgressTrips,
        scheduledTrips,
        totalBookings: activeBookings.length,
        confirmedBookings: confirmedBookings.length,
        totalBookedSeats,
        passengerCount: bus.passengerCount || confirmedBookings.length,
        totalRevenue,
        todayTrips: todayStats.trips,
        todayCompletedTrips: todayStats.completedTrips,
        todayBookings: todayStats.bookings,
        todayPassengers: todayStats.passengers,
        todayRevenue: todayStats.revenue,
        monthTrips: monthStats.trips,
        monthCompletedTrips: monthStats.completedTrips,
        monthBookings: monthStats.bookings,
        monthPassengers: monthStats.passengers,
        monthRevenue: monthStats.revenue,
      },
      dailyReport,
      monthlyReport,
      bookings: tickets.slice(0, 50),
      trips: trips.slice(0, 25),
    });
  } catch (error) {
    console.error('Bus report error:', error);
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;