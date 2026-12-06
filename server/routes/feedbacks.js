const router = require('express').Router();
const Feedback = require('../models/Feedback');
const User = require('../models/User');
const auth = require('../middleware/auth');

// POST /api/feedback (Authenticated passenger submits feedback)
router.post('/', auth, async (req, res) => {
  try {
    const { rating, comment, category } = req.body;
    const numRating = Number(rating);
    if (!numRating || numRating < 1 || numRating > 5) {
      return res
        .status(400)
        .json({ message: 'Rating between 1 and 5 is required' });
    }

    const user = await User.findById(req.user.id).select('name');
    const feedback = await Feedback.create({
      user: req.user.id,
      passengerName: user?.name || 'Passenger',
      rating: numRating,
      comment: comment ? String(comment).trim() : '',
      category: category || 'service',
    });

    res.status(201).json({ success: true, feedback });
  } catch (error) {
    console.error('Feedback submit error:', error);
    res.status(500).json({ message: error.message });
  }
});

// GET /api/feedback (Admin only)
router.get('/', auth, auth.authorize('admin'), async (req, res) => {
  try {
    const feedbacks = await Feedback.find()
      .populate('user', 'name email')
      .sort({ createdAt: -1 });
    res.json(feedbacks);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// PUT /api/feedback/:id/reply (Admin only)
router.put('/:id/reply', auth, auth.authorize('admin'), async (req, res) => {
  try {
    const { message, status } = req.body;
    if (!message || !String(message).trim()) {
      return res.status(400).json({ message: 'Reply message is required' });
    }

    const adminUser = await User.findById(req.user.id).select('name');
    const feedback = await Feedback.findById(req.params.id);
    if (!feedback) {
      return res.status(404).json({ message: 'Feedback not found' });
    }

    feedback.replies.push({
      admin: adminUser?.name || 'Admin',
      message: String(message).trim(),
      timestamp: new Date(),
    });
    feedback.status = status || 'replied';
    await feedback.save();

    res.json(feedback);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// PUT /api/feedback/:id/status (Admin only)
router.put('/:id/status', auth, auth.authorize('admin'), async (req, res) => {
  try {
    const { status } = req.body;
    const feedback = await Feedback.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );
    if (!feedback) {
      return res.status(404).json({ message: 'Feedback not found' });
    }
    res.json(feedback);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
