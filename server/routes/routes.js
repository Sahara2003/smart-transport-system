const router = require('express').Router();
const Route = require('../models/Route');
const auth = require('../middleware/auth');

// GET /api/routes
router.get('/', async (req, res) => {
  try {
    const routes = await Route.find()
      .populate('stops.stop', 'name location address facilities')
      .sort({ routeNumber: 1 });
    res.json(routes);
  } catch (error) {
    console.error('Error fetching routes:', error);
    res.status(500).json({ message: error.message });
  }
});

// GET /api/routes/search?fromStop=...&toStop=...
router.get('/search', async (req, res) => {
  try {
    const { fromStop, toStop } = req.query;
    const routes = await Route.find({ isActive: true }).populate(
      'stops.stop',
      'name location address'
    );

    if (!fromStop || !toStop) {
      return res.json(routes);
    }

    const matching = routes.filter((route) => {
      const stopIds = (route.stops || []).map((s) =>
        (s.stop?._id || s.stop || '').toString()
      );
      return stopIds.includes(fromStop) && stopIds.includes(toStop);
    });

    res.json(matching);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/routes/:id
router.get('/:id', async (req, res) => {
  try {
    const route = await Route.findById(req.params.id).populate(
      'stops.stop',
      'name location address facilities'
    );
    if (!route) {
      return res.status(404).json({ message: 'Route not found' });
    }
    res.json(route);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/routes (Admin only)
router.post('/', auth, auth.authorize('admin'), async (req, res) => {
  try {
    const { routeNumber, name, stops, distance, estimatedDuration, fare, schedule } =
      req.body;
    if (!routeNumber || !name) {
      return res
        .status(400)
        .json({ message: 'routeNumber and name are required' });
    }

    const route = await Route.create({
      routeNumber,
      name,
      stops: stops || [],
      distance,
      estimatedDuration,
      fare,
      schedule: schedule || [],
      isActive: true,
    });
    const populated = await Route.findById(route._id).populate('stops.stop');
    res.status(201).json(populated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// PUT /api/routes/:id (Admin only)
router.put('/:id', auth, auth.authorize('admin'), async (req, res) => {
  try {
    const route = await Route.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
    }).populate('stops.stop');
    if (!route) {
      return res.status(404).json({ message: 'Route not found' });
    }
    res.json(route);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// DELETE /api/routes/:id (Admin only)
router.delete('/:id', auth, auth.authorize('admin'), async (req, res) => {
  try {
    const route = await Route.findByIdAndDelete(req.params.id);
    if (!route) {
      return res.status(404).json({ message: 'Route not found' });
    }
    res.json({ message: 'Route deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
