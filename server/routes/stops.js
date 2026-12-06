const router = require('express').Router();
const BusStop = require('../models/BusStop');
const findNearbyStops = require('../utils/nearbyStops');
const auth = require('../middleware/auth');

// GET /api/stops
router.get('/', async (req, res) => {
  try {
    const stops = await BusStop.find().sort({ name: 1 });
    res.json(stops);
  } catch (error) {
    console.error('Error fetching stops:', error);
    res.status(500).json({ message: error.message });
  }
});

// GET /api/stops/nearby?lat=...&lng=...&radius=5
router.get('/nearby', async (req, res) => {
  try {
    const lat = parseFloat(req.query.lat);
    const lng = parseFloat(req.query.lng);
    const radius = parseFloat(req.query.radius) || 5;

    if (Number.isNaN(lat) || Number.isNaN(lng)) {
      return res
        .status(400)
        .json({ message: 'Valid lat and lng query parameters are required' });
    }

    const stops = await findNearbyStops(lat, lng, radius);
    res.json(stops);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/stops/:id
router.get('/:id', async (req, res) => {
  try {
    const stop = await BusStop.findById(req.params.id).populate('routes');
    if (!stop) {
      return res.status(404).json({ message: 'Stop not found' });
    }
    res.json(stop);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/stops (Admin only)
router.post('/', auth, auth.authorize('admin'), async (req, res) => {
  try {
    const { name, location, address, facilities } = req.body;
    if (!name || !location?.lat || !location?.lng) {
      return res
        .status(400)
        .json({ message: 'name and location { lat, lng } are required' });
    }
    const stop = await BusStop.create({ name, location, address, facilities });
    res.status(201).json(stop);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// PUT /api/stops/:id (Admin only)
router.put('/:id', auth, auth.authorize('admin'), async (req, res) => {
  try {
    const stop = await BusStop.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
    });
    if (!stop) {
      return res.status(404).json({ message: 'Stop not found' });
    }
    res.json(stop);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// DELETE /api/stops/:id (Admin only)
router.delete('/:id', auth, auth.authorize('admin'), async (req, res) => {
  try {
    const stop = await BusStop.findByIdAndDelete(req.params.id);
    if (!stop) {
      return res.status(404).json({ message: 'Stop not found' });
    }
    res.json({ message: 'Stop deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
