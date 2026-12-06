const router = require('express').Router();
const Bus = require('../models/Bus');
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

module.exports = router;