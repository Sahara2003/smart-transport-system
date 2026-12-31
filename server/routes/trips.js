const router = require('express').Router();
const Trip = require('../models/Trip');
const Bus = require('../models/Bus');
const Notification = require('../models/Notification');
const User = require('../models/User');
const auth = require('../middleware/auth');
const { getIO } = require('../sockets/io');

// GET /api/trips
router.get('/', async (req, res) => {
  try {
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.bus) filter.bus = req.query.bus;
    if (req.query.driver) filter.driver = req.query.driver;
    if (req.query.conductor) filter.conductor = req.query.conductor;

    const trips = await Trip.find(filter)
      .populate('bus', 'busNumber plateNumber status capacity passengerCount')
      .populate('driver', 'name email phone')
      .populate('conductor', 'name email phone')
      .populate({
        path: 'route',
        populate: { path: 'stops.stop', select: 'name location' },
      })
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
      .populate('conductor', 'name email phone')
      .populate({
        path: 'route',
        populate: { path: 'stops.stop', select: 'name location' },
      });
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
      const { bus, driver, conductor, route, startTime, status, notes } =
        req.body;
      if (!bus || !route) {
        return res
          .status(400)
          .json({ message: 'bus and route are required' });
      }
      const trip = await Trip.create({
        bus,
        driver: driver || req.user.id,
        conductor: conductor || undefined,
        route,
        startTime: startTime || new Date(),
        status: status || 'scheduled',
        notes: notes || '',
      });

      const populated = await Trip.findById(trip._id)
        .populate('bus', 'busNumber plateNumber')
        .populate('driver', 'name email')
        .populate('conductor', 'name email')
        .populate('route', 'routeNumber name');

      if (trip.conductor) {
        await Notification.create({
          recipient: trip.conductor,
          type: 'TRIP_STARTED',
          title: '🚌 New Trip Assigned',
          message: `Assigned to bus ${populated.bus?.busNumber || ''} on ${
            populated.route?.name || 'route'
          }`,
          data: {
            busNumber: populated.bus?.busNumber,
            busId: populated.bus?._id?.toString(),
            routeName: populated.route?.name,
            timestamp: new Date(),
          },
        }).catch(() => {});
      }

      res.status(201).json(populated);
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  }
);

// PUT /api/trips/:id (Admin/Conductor update trip)
router.put(
  '/:id',
  auth,
  auth.authorize('admin', 'conductor', 'driver'),
  async (req, res) => {
    try {
      const allowed = [
        'bus',
        'driver',
        'conductor',
        'route',
        'startTime',
        'endTime',
        'status',
        'delayMinutes',
        'notes',
      ];
      const update = {};
      allowed.forEach((f) => {
        if (req.body[f] !== undefined) update[f] = req.body[f];
      });
      if (update.status === 'completed' && !update.endTime) {
        update.endTime = new Date();
      }

      const trip = await Trip.findByIdAndUpdate(req.params.id, update, {
        new: true,
      })
        .populate('bus', 'busNumber plateNumber')
        .populate('driver', 'name email')
        .populate('conductor', 'name email')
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

// PUT /api/trips/:id/status
router.put(
  '/:id/status',
  auth,
  auth.authorize('admin', 'conductor', 'driver'),
  async (req, res) => {
    try {
      const { status, delayMinutes, notes } = req.body;
      const update = {};
      if (status) update.status = status;
      if (delayMinutes !== undefined) update.delayMinutes = Number(delayMinutes);
      if (notes !== undefined) update.notes = notes;
      if (status === 'completed') update.endTime = new Date();

      const trip = await Trip.findByIdAndUpdate(req.params.id, update, {
        new: true,
      })
        .populate('bus', 'busNumber')
        .populate('driver', 'name email')
        .populate('conductor', 'name email')
        .populate('route', 'routeNumber name');

      if (!trip) {
        return res.status(404).json({ message: 'Trip not found' });
      }

      // Sync bus status with trip status when relevant
      if (trip.bus?._id) {
        if (status === 'in-progress') {
          await Bus.findByIdAndUpdate(trip.bus._id, { status: 'on-trip' });
        } else if (status === 'delayed') {
          await Bus.findByIdAndUpdate(trip.bus._id, { status: 'delayed' });
        } else if (status === 'completed') {
          await Bus.findByIdAndUpdate(trip.bus._id, { status: 'available' });
        }
      }

      const io = getIO();
      if (io && (status === 'in-progress' || status === 'delayed')) {
        const notifType = status === 'delayed' ? 'DELAY' : 'TRIP_STARTED';
        const msg =
          status === 'delayed'
            ? `Bus ${trip.bus?.busNumber || ''} delayed by ${
                trip.delayMinutes || 0
              } min`
            : `Bus ${trip.bus?.busNumber || ''} started trip on ${
                trip.route?.routeNumber || ''
              }`;

        io.emit('trip_status_updated', {
          tripId: trip._id,
          busId: trip.bus?._id,
          busNumber: trip.bus?.busNumber,
          status,
          delayMinutes: trip.delayMinutes,
          message: msg,
        });

        // Notify admins
        const admins = await User.find({ role: 'admin' }).select('_id');
        for (const a of admins) {
          await Notification.create({
            recipient: a._id,
            type: notifType,
            title: status === 'delayed' ? '⏰ Trip Delay' : '🚍 Trip Started',
            message: msg,
            data: {
              busNumber: trip.bus?.busNumber,
              busId: trip.bus?._id?.toString(),
              routeName: trip.route?.name,
              timestamp: new Date(),
            },
          }).catch(() => {});
        }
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

// DELETE /api/trips/:id (Admin only)
router.delete('/:id', auth, auth.authorize('admin'), async (req, res) => {
  try {
    const trip = await Trip.findByIdAndDelete(req.params.id);
    if (!trip) {
      return res.status(404).json({ message: 'Trip not found' });
    }
    res.json({ message: 'Trip deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
