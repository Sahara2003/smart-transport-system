const router = require('express').Router();
const Trip = require('../models/Trip');
const auth = require('../middleware/auth');

// GET /api/trips
router.get('/', async (req, res) => {
  try {
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.bus) filter.bus = req.query.bus;

    const trips = await Trip.find(filter)
      .populate('bus', 'busNumber plateNumber status')
      .populate('driver', 'name email phone')
      .populate('route', 'routeNumber name')
      .sort({ startTime: -1 })
      .limit(100);
    res.json(trips);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/trips/:id
router.get('/:id', async (req, res) => {
  try {
    const trip = await Trip.findById(req.params.id)
      .populate('bus', 'busNumber plateNumber status')
      .populate('driver', 'name email phone')
      .populate('route', 'routeNumber name');
    if (!trip) {
      return res.status(404).json({ message: 'Trip not found' });
    }
    res.json(trip);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/trips
router.post(
  '/',
  auth,
  auth.authorize('admin', 'conductor', 'driver'),
  async (req, res) => {
    try {
      const { bus, driver, route, startTime, status } = req.body;
      if (!bus || !route) {
        return res.status(400).json({ message: 'bus and route are required' });
      }
      const trip = await Trip.create({
        bus,
        driver: driver || req.user.id,
        route,
        startTime: startTime || new Date(),
        status: status || 'in-progress',
      });
      const populated = await Trip.findById(trip._id)
        .populate('bus', 'busNumber plateNumber')
        .populate('driver', 'name email')
        .populate('route', 'routeNumber name');
      res.status(201).json(populated);
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  }
);

// PUT /api/trips/:id/status
router.put(
  '/:id/status',
  auth,
  auth.authorize('admin', 'conductor', 'driver'),
  async (req, res) => {
    try {
      const { status, delayMinutes } = req.body;
      const update = {};
      if (status) update.status = status;
      if (delayMinutes !== undefined) update.delayMinutes = Number(delayMinutes);
      if (status === 'completed') update.endTime = new Date();

      const trip = await Trip.findByIdAndUpdate(req.params.id, update, {
        new: true,
      })
        .populate('bus', 'busNumber')
        .populate('route', 'routeNumber name');

      if (!trip) {
        return res.status(404).json({ message: 'Trip not found' });
      }
      res.json(trip);
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  }
);

// POST /api/trips/:id/incident
router.post(
  '/:id/incident',
  auth,
  auth.authorize('admin', 'conductor', 'driver'),
  async (req, res) => {
    try {
      const { type, description } = req.body;
      const trip = await Trip.findById(req.params.id);
      if (!trip) {
        return res.status(404).json({ message: 'Trip not found' });
      }
      trip.incidents.push({
        type: type || 'delay',
        description: description || 'Reported incident',
        timestamp: new Date(),
      });
      await trip.save();
      res.json(trip);
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  }
);

module.exports = router;
