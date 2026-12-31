const router = require('express').Router();
const User = require('../models/User');
const Ticket = require('../models/Ticket');
const Payment = require('../models/Payment');
const auth = require('../middleware/auth');

// GET /api/users (Admin only) - includes real booking/spend aggregates
router.get('/', auth, auth.authorize('admin'), async (req, res) => {
  try {
    const filter = {};
    if (req.query.role) filter.role = req.query.role;

    const users = await User.find(filter)
      .select('-password')
      .populate('assignedBus', 'busNumber plateNumber')
      .sort({ createdAt: -1 });

    const ticketStats = await Ticket.aggregate([
      {
        $group: {
          _id: '$user',
          totalTrips: { $sum: 1 },
          lastBooking: { $max: '$createdAt' },
        },
      },
    ]);

    const paymentStats = await Payment.aggregate([
      { $match: { status: 'succeeded' } },
      {
        $group: {
          _id: '$user',
          totalSpent: { $sum: '$amount' },
        },
      },
    ]);

    const ticketMap = new Map(
      ticketStats.map((s) => [String(s._id), s])
    );
    const paymentMap = new Map(
      paymentStats.map((s) => [String(s._id), s])
    );

    const enriched = users.map((u) => {
      const t = ticketMap.get(u._id.toString());
      const p = paymentMap.get(u._id.toString());
      return {
        _id: u._id,
        name: u.name,
        email: u.email,
        phone: u.phone || '',
        role: u.role,
        status: u.status || 'active',
        isGuest: Boolean(u.isGuest),
        assignedBus: u.assignedBus || null,
        createdAt: u.createdAt,
        totalTrips: t?.totalTrips || 0,
        totalSpent: p?.totalSpent || 0,
        lastActive: t?.lastBooking || u.updatedAt || u.createdAt,
      };
    });

    res.json(enriched);
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ message: error.message });
  }
});

// POST /api/users (Admin only - create user with any valid role)
router.post('/', auth, auth.authorize('admin'), async (req, res) => {
  try {
    const { name, email, password, role, phone, assignedBus } = req.body;
    if (!name || !email || !password) {
      return res
        .status(400)
        .json({ message: 'Name, email and password are required' });
    }
    const existing = await User.findOne({
      email: String(email).trim().toLowerCase(),
    });
    if (existing) {
      return res.status(400).json({ message: 'Email already registered' });
    }

    const user = await User.create({
      name: String(name).trim(),
      email: String(email).trim().toLowerCase(),
      password: String(password),
      role: role || 'passenger',
      phone: phone || '',
      assignedBus: assignedBus || undefined,
    });

    res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      phone: user.phone,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/users/:id
router.get('/:id', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin' && req.user.id !== req.params.id) {
      return res.status(403).json({ message: 'Access denied' });
    }
    const user = await User.findById(req.params.id).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// PUT /api/users/:id (Admin only)
router.put('/:id', auth, auth.authorize('admin'), async (req, res) => {
  try {
    const { name, email, phone, role, status, assignedBus } = req.body;
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    if (name !== undefined) user.name = String(name).trim();
    if (email !== undefined) user.email = String(email).trim().toLowerCase();
    if (phone !== undefined) user.phone = String(phone).trim();
    if (role !== undefined) user.role = role;
    if (status !== undefined) user.status = status;
    if (assignedBus !== undefined) user.assignedBus = assignedBus || undefined;

    await user.save();
    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      status: user.status,
      assignedBus: user.assignedBus,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// DELETE /api/users/:id (Admin only)
router.delete('/:id', auth, auth.authorize('admin'), async (req, res) => {
  try {
    if (req.user.id === req.params.id) {
      return res
        .status(400)
        .json({ message: 'Cannot delete your own admin account' });
    }
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
