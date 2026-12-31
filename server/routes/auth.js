const express = require('express');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const auth = require('../middleware/auth');

const router = express.Router();

// Helper to build response user object
const publicUser = (u) => ({
  id: u._id.toString(),
  name: u.name,
  email: u.email,
  role: u.role,
  phone: u.phone || '',
  status: u.status || 'active',
  isGuest: Boolean(u.isGuest),
  assignedBus: u.assignedBus || null,
});

// Helper to sign token
const signToken = (u) =>
  jwt.sign({ id: u._id.toString(), role: u.role }, auth.JWT_SECRET, {
    expiresIn: '30d',
  });

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, role, phone } = req.body;

    if (!name || !email || !password) {
      return res
        .status(400)
        .json({ message: 'Name, email and password are required' });
    }
    if (String(password).length < 6) {
      return res
        .status(400)
        .json({ message: 'Password must be at least 6 characters' });
    }

    // Prevent privilege escalation via public registration
    if (role && role !== 'passenger') {
      return res.status(403).json({
        message: 'Self-registration is restricted to passenger accounts',
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(400).json({ message: 'User already exists' });
    }

    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password: String(password),
      role: 'passenger',
      phone: phone ? String(phone).trim() : '',
    });

    return res.status(201).json({
      token: signToken(user),
      user: publicUser(user),
    });
  } catch (err) {
    console.error('REGISTER ERROR:', err);
    return res.status(500).json({ message: err.message });
  }
});

// POST /api/auth/guest (Guest passenger joining using name)
router.post('/guest', async (req, res) => {
  try {
    const name = String(req.body.name || '').trim();
    const phone = req.body.phone ? String(req.body.phone).trim() : '';
    if (!name) {
      return res.status(400).json({ message: 'Guest name is required' });
    }

    const guestEmail = `guest-${crypto.randomUUID()}@guest.transitpro.local`;
    const randomPassword = crypto.randomBytes(16).toString('hex');

    const user = await User.create({
      name,
      email: guestEmail,
      password: randomPassword,
      role: 'passenger',
      phone,
      isGuest: true,
    });

    return res.status(201).json({
      token: signToken(user),
      user: publicUser(user),
    });
  } catch (err) {
    console.error('GUEST LOGIN ERROR:', err);
    return res.status(500).json({ message: err.message });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res
        .status(400)
        .json({ message: 'Email and password are required' });
    }

    const user = await User.findOne({
      email: String(email).trim().toLowerCase(),
    }).populate({
      path: 'assignedBus',
      populate: { path: 'route', select: 'routeNumber name' },
    });

    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    if (user.status === 'suspended') {
      return res
        .status(403)
        .json({ message: 'Account is suspended. Contact administrator.' });
    }

    const ok = await user.comparePassword(String(password));
    if (!ok) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    return res.json({
      token: signToken(user),
      user: publicUser(user),
    });
  } catch (err) {
    console.error('LOGIN ERROR:', err);
    return res.status(500).json({ message: err.message });
  }
});

// POST /api/auth/admin-login
router.post('/admin-login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res
        .status(400)
        .json({ message: 'Admin email and password are required' });
    }

    const user = await User.findOne({
      email: String(email).trim().toLowerCase(),
    });

    if (!user || !(await user.comparePassword(String(password)))) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    if (user.status === 'suspended') {
      return res
        .status(403)
        .json({ message: 'Account is suspended. Contact administrator.' });
    }

    if (user.role !== 'admin') {
      return res
        .status(403)
        .json({ message: 'Administrator access only' });
    }

    return res.json({
      token: signToken(user),
      user: publicUser(user),
    });
  } catch (err) {
    console.error('ADMIN LOGIN ERROR:', err);
    return res.status(500).json({ message: err.message });
  }
});

// GET /api/auth/me
router.get('/me', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .select('-password')
      .populate({
        path: 'assignedBus',
        populate: { path: 'route', select: 'routeNumber name stops distance estimatedDuration fare' },
      });
    if (!user) return res.status(404).json({ message: 'User not found' });
    return res.json(publicUser(user));
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

// PUT /api/auth/profile
router.put('/profile', auth, async (req, res) => {
  try {
    const name = String(req.body.name || '').trim();
    const phone =
      req.body.phone !== undefined ? String(req.body.phone).trim() : undefined;

    if (!name) return res.status(400).json({ message: 'Name is required' });

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    user.name = name;
    if (phone !== undefined) user.phone = phone;
    await user.save();

    const populatedUser = await User.findById(user._id)
      .select('-password')
      .populate({
        path: 'assignedBus',
        populate: {
          path: 'route',
          select: 'routeNumber name stops distance estimatedDuration fare',
        },
      });

    return res.json({ user: publicUser(populatedUser || user) });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

// PUT /api/auth/password
router.put('/password', auth, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    if (
      !currentPassword ||
      !(await user.comparePassword(String(currentPassword)))
    ) {
      return res.status(400).json({ message: 'Current password is wrong' });
    }
    if (!newPassword || String(newPassword).length < 6) {
      return res
        .status(400)
        .json({ message: 'New password must be at least 6 characters' });
    }

    user.password = String(newPassword);
    await user.save();
    return res.json({ message: 'Password changed' });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

module.exports = router;
