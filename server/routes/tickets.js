const router = require('express').Router();
const Ticket = require('../models/Ticket');
const Seat = require('../models/Seat');
const auth = require('../middleware/auth');

// Get current user's tickets
router.get('/my', auth, async (req, res) => {
  try {
    const tickets = await Ticket.find({ user: req.user.id })
      .populate('bus', 'busNumber plateNumber status')
      .populate('route', 'routeNumber name fare')
      .populate('fromStop', 'name')
      .populate('toStop', 'name')
      .sort({ createdAt: -1 });
    res.json(tickets);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get all tickets (admin/conductor)
router.get('/', auth, async (req, res) => {
  try {
    if (!['admin', 'conductor'].includes(req.user.role)) {
      return res.status(403).json({ message: 'Access denied' });
    }
    const tickets = await Ticket.find()
      .populate('user', 'name email phone')
      .populate('bus', 'busNumber plateNumber')
      .populate('route', 'routeNumber name')
      .populate('fromStop', 'name')
      .populate('toStop', 'name')
      .sort({ createdAt: -1 })
      .limit(100);
    res.json(tickets);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get ticket by ticketNumber
router.get('/:ticketNumber', auth, async (req, res) => {
  try {
    const ticket = await Ticket.findOne({ ticketNumber: req.params.ticketNumber })
      .populate('user', 'name email phone')
      .populate('bus', 'busNumber plateNumber status')
      .populate('route', 'routeNumber name')
      .populate('fromStop', 'name')
      .populate('toStop', 'name');
    if (!ticket) {
      return res.status(404).json({ message: 'Ticket not found' });
    }
    if (
      req.user.role === 'passenger' &&
      ticket.user._id.toString() !== req.user.id
    ) {
      return res.status(403).json({ message: 'Access denied' });
    }
    res.json(ticket);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Mark ticket as used
router.put('/:id/use', auth, async (req, res) => {
  try {
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) {
      return res.status(404).json({ message: 'Ticket not found' });
    }
    if (
      req.user.role === 'passenger' &&
      ticket.user.toString() !== req.user.id
    ) {
      return res.status(403).json({ message: 'Access denied' });
    }
    ticket.status = 'used';
    ticket.checkedOutAt = new Date();
    await ticket.save();

    await Seat.findOneAndUpdate(
      { bus: ticket.bus, seatNumber: ticket.seatNumber },
      { status: 'available', passenger: null, ticket: null, occupiedAt: null }
    );

    res.json({ success: true, ticket });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Cancel ticket
router.put('/:id/cancel', auth, async (req, res) => {
  try {
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) {
      return res.status(404).json({ message: 'Ticket not found' });
    }
    if (
      req.user.role === 'passenger' &&
      ticket.user.toString() !== req.user.id
    ) {
      return res.status(403).json({ message: 'Access denied' });
    }
    if (['checked-in', 'used'].includes(ticket.status)) {
      return res.status(400).json({ message: 'Cannot cancel a used or checked-in ticket' });
    }

    ticket.status = 'cancelled';
    await ticket.save();

    await Seat.findOneAndUpdate(
      { bus: ticket.bus, seatNumber: ticket.seatNumber },
      { status: 'available', passenger: null, ticket: null, bookedAt: null }
    );

    res.json({ success: true, ticket });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
