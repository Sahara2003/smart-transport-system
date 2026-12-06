const router = require('express').Router();
const etaService = require('../services/etaService');

// Get ETA for a bus to a specific stop
router.get('/bus/:busId/stop/:stopId', async (req, res) => {
  try {
    const eta = await etaService.calculateBusETA(
      req.params.busId,
      req.params.stopId
    );
    if (!eta) {
      return res
        .status(404)
        .json({ message: 'ETA not available for this bus and stop' });
    }
    res.json(eta);
  } catch (error) {
    console.error('ETA error:', error);
    res.status(500).json({ message: error.message });
  }
});

// Get ETAs for all active buses to a stop
router.get('/stop/:stopId', async (req, res) => {
  try {
    const results = await etaService.calculateAllBusETAs(req.params.stopId);
    res.json(results);
  } catch (error) {
    console.error('ETA error:', error);
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
