const router = require('express').Router();
const Bus = require('../models/Bus');
const BusStop = require('../models/BusStop');
const Route = require('../models/Route');
const User = require('../models/User');
const Trip = require('../models/Trip');
const Ticket = require('../models/Ticket');
const Payment = require('../models/Payment');
const auth = require('../middleware/auth');
const performanceService = require('../services/performanceService');

// GET /api/stats/dashboard (Admin only - real DB stats)
router.get('/dashboard', auth, auth.authorize('admin'), async (req, res) => {
  try {
    const [
      buses,
      totalStops,
      totalRoutes,
      totalUsers,
      totalTrips,
      activeTrips,
      recentTickets,
      waitingTickets,
      revenueAgg,
      dailyRevenueAgg,
    ] = await Promise.all([
      Bus.find().populate('route', 'routeNumber name'),
      BusStop.countDocuments(),
      Route.countDocuments(),
      User.countDocuments(),
      Trip.countDocuments(),
      Trip.countDocuments({ status: 'in-progress' }),
      Ticket.find()
        .populate('user', 'name email')
        .populate('bus', 'busNumber')
        .populate('route', 'routeNumber name')
        .sort({ createdAt: -1 })
        .limit(10),
      Ticket.find({ status: { $in: ['confirmed', 'pending'] } })
        .populate('user', 'name phone')
        .populate('fromStop', 'name')
        .populate('bus', 'busNumber')
        .sort({ createdAt: -1 })
        .limit(10),
      Payment.aggregate([
        { $match: { status: 'succeeded' } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      Payment.aggregate([
        {
          $match: {
            status: 'succeeded',
            createdAt: {
              $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
            },
          },
        },
        {
          $group: {
            _id: {
              $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
            },
            revenue: { $sum: '$amount' },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
    ]);

    const totalBuses = buses.length;
    const activeBuses = buses.filter(
      (b) => b.status === 'on-trip' || b.status === 'available'
    ).length;
    const busesOnTime = buses.filter((b) => b.status === 'on-trip').length;
    const delayedBuses = buses.filter((b) => b.status === 'delayed').length;
    const offlineBuses = buses.filter(
      (b) => b.status === 'offline' || b.status === 'maintenance'
    ).length;

    const totalOnBoard = buses.reduce(
      (sum, b) => sum + (b.passengerCount || 0),
      0
    );
    const totalCapacity = buses.reduce((sum, b) => sum + (b.capacity || 45), 0);
    const occupancyRate =
      totalCapacity > 0 ? Math.round((totalOnBoard / totalCapacity) * 100) : 0;

    const totalRevenue = revenueAgg[0]?.total || 0;
    const totalPassengers = await User.countDocuments({ role: 'passenger' });
    const activeDrivers = await User.countDocuments({
      role: { $in: ['conductor', 'driver'] },
    });

    const onTimeDenominator = busesOnTime + delayedBuses;
    const onTimeRate =
      onTimeDenominator > 0
        ? Math.round((busesOnTime / onTimeDenominator) * 100)
        : 100;

    const perf = performanceService.getMetrics();

    res.json({
      totalBuses,
      activeBuses,
      totalStops,
      totalRoutes,
      totalUsers,
      totalPassengers,
      activeDrivers,
      totalTrips,
      activeTrips,
      totalRevenue,
      busesOnTime,
      delayedBuses,
      cancelledBuses: offlineBuses,
      onTimeRate,
      occupancyRate,
      avgResponse: Math.round(perf.averageResponseTime),
      requests: perf.requestCount,
      recentBookings: recentTickets,
      waitingPassengers: waitingTickets,
      dailyRevenue: dailyRevenueAgg,
    });
  } catch (error) {
    console.error('Stats dashboard error:', error);
    res.status(500).json({ message: error.message });
  }
});

// GET /api/stats/performance (Admin only)
router.get('/performance', auth, auth.authorize('admin'), async (req, res) => {
  try {
    const metrics = performanceService.getMetrics();
    const buses = await Bus.find().select('busNumber status currentLocation');
    const incidents = await Trip.find({ 'incidents.0': { $exists: true } })
      .populate('bus', 'busNumber')
      .select('bus incidents status')
      .sort({ startTime: -1 })
      .limit(10);

    res.json({
      ...metrics,
      totalBuses: buses.length,
      offlineBuses: buses.filter((b) => b.status === 'offline').length,
      delayedBuses: buses.filter((b) => b.status === 'delayed').length,
      recentIncidents: incidents,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
