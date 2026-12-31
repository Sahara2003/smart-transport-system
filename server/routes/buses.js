const router = require('express').Router();
const Bus = require('../models/Bus');
const Seat = require('../models/Seat');
const auth = require('../middleware/auth');
const { getIO } = require('../sockets/io');

// Helper: initialize default seats for a bus if none exist
async function ensureSeatsForBus(busId, capacity = 45) {
  const existingCount = await Seat.countDocuments({ bus: busId });
  if (existingCount > 0) return;

  const rows = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L'];
  const seats = [];
  let created = 0;
  for (const row of rows) {
    for (let col = 1; col <= 5; col++) {
      if (created >= capacity) break;
      seats.push({
        bus: busId,
        seatNumber: `${row}${col}`,
        status: 'available',
      });
      created += 1;
    }
    if (created >= capacity) break;
  }
  if (seats.length > 0) {
    await Seat.insertMany(seats, { ordered: false }).catch(() => {});
  }
}

// GET /api/buses
router.get('/', async (req, res) => {
  try {
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.route) filter.route = req.query.route;

    const buses = await Bus.find(filter)
      .populate({
        path: 'route',
        populate: { path: 'stops.stop', select: 'name location address' },
      })
      .populate('currentStop', 'name location')
      .populate('nextStop', 'name location')
      .populate('driver', 'name email phone')
      .populate('conductor', 'name email phone')
      .sort({ busNumber: 1 });

    res.json(buses);
  } catch (error) {
    console.error('Error fetching buses:', error);
    res.status(500).json({ message: error.message });
  }
});

// GET /api/buses/:id
router.get('/:id', async (req, res) => {
  try {
    const bus = await Bus.findById(req.params.id)
      .populate({
        path: 'route',
        populate: { path: 'stops.stop', select: 'name location address' },
      })
      .populate('currentStop', 'name location')
      .populate('nextStop', 'name location')
      .populate('driver', 'name email phone')
      .populate('conductor', 'name email phone');

    if (!bus) {
      return res.status(404).json({ message: 'Bus not found' });
    }
    res.json(bus);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/buses (Admin only)
router.post('/', auth, auth.authorize('admin'), async (req, res) => {
  try {
    const {
      busNumber,
      plateNumber,
      capacity,
      status,
      route,
      driver,
      conductor,
      currentLocation,
    } = req.body;

    if (!busNumber || !plateNumber) {
      return res
        .status(400)
        .json({ message: 'busNumber and plateNumber are required' });
    }

    const existing = await Bus.findOne({ busNumber: busNumber.trim() });
    if (existing) {
      return res.status(400).json({ message: 'Bus number already exists' });
    }

    const bus = await Bus.create({
      busNumber: busNumber.trim(),
      plateNumber: plateNumber.trim(),
      capacity: Number(capacity) || 45,
      status: status || 'available',
      route: route || undefined,
      driver: driver || undefined,
      conductor: conductor || undefined,
      currentLocation: currentLocation || {
        lat: 6.9344,
        lng: 79.8427,
        lastUpdated: new Date(),
      },
    });

    await ensureSeatsForBus(bus._id, bus.capacity);

    const populated = await Bus.findById(bus._id)
      .populate('route')
      .populate('driver', 'name email phone')
      .populate('conductor', 'name email phone');
    res.status(201).json(populated);
  } catch (error) {
    console.error('Create bus error:', error);
    res.status(500).json({ message: error.message });
  }
});

// PUT /api/buses/:id (Admin or Conductor)
router.put(
  '/:id',
  auth,
  auth.authorize('admin', 'conductor', 'driver'),
  async (req, res) => {
    try {
      const bus = await Bus.findById(req.params.id);
      if (!bus) {
        return res.status(404).json({ message: 'Bus not found' });
      }

      const updatable = [
        'busNumber',
        'plateNumber',
        'capacity',
        'status',
        'route',
        'driver',
        'conductor',
        'currentStop',
        'nextStop',
        'speed',
        'heading',
        'currentLocation',
      ];
      updatable.forEach((field) => {
        if (req.body[field] !== undefined) {
          bus[field] = req.body[field];
        }
      });

      await bus.save();
      const populated = await Bus.findById(bus._id)
        .populate('route')
        .populate('currentStop', 'name location')
        .populate('nextStop', 'name location')
        .populate('driver', 'name email phone')
        .populate('conductor', 'name email phone');

      res.json(populated);
    } catch (error) {
      console.error('Update bus error:', error);
      res.status(500).json({ message: error.message });
    }
  }
);

// POST /api/buses/:id/location (Live GPS update from conductor/driver/admin)
router.post(
  '/:id/location',
  auth,
  auth.authorize('admin', 'conductor', 'driver'),
  async (req, res) => {
    try {
      const { lat, lng, speed, heading, status, currentStop, nextStop } = req.body;
      if (typeof lat !== 'number' || typeof lng !== 'number') {
        return res
          .status(400)
          .json({ message: 'Numeric lat and lng are required' });
      }

      const update = {
        currentLocation: { lat, lng, lastUpdated: new Date() },
      };
      if (speed !== undefined) update.speed = Number(speed);
      if (heading !== undefined) update.heading = Number(heading);
      if (status) update.status = status;
      if (currentStop) update.currentStop = currentStop;
      if (nextStop) update.nextStop = nextStop;

      const bus = await Bus.findByIdAndUpdate(req.params.id, update, {
        new: true,
      }).populate('route', 'routeNumber name');

      if (!bus) {
        return res.status(404).json({ message: 'Bus not found' });
      }

      const io = getIO();
      if (io) {
        io.emit('receive-location', {
          busId: bus._id.toString(),
          busNumber: bus.busNumber,
          location: bus.currentLocation,
          speed: bus.speed,
          heading: bus.heading,
          status: bus.status,
          route: bus.route,
        });
      }

      res.json({ success: true, bus });
    } catch (error) {
      console.error('GPS update error:', error);
      res.status(500).json({ message: error.message });
    }
  }
);

// DELETE /api/buses/:id (Admin only)
router.delete('/:id', auth, auth.authorize('admin'), async (req, res) => {
  try {
    const bus = await Bus.findByIdAndDelete(req.params.id);
    if (!bus) {
      return res.status(404).json({ message: 'Bus not found' });
    }
    await Seat.deleteMany({ bus: req.params.id });
    res.json({ message: 'Bus deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
