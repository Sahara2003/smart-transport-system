const router = require('express').Router();
const Ticket = require('../models/Ticket');
const Payment = require('../models/Payment');
const StripeService = require('../services/stripeService');
const auth = require('../middleware/auth');

// POST /api/payments/create-intent (Authenticated passenger creates Stripe PaymentIntent)
router.post('/create-intent', auth, async (req, res) => {
  try {
    const { ticketId } = req.body;
    if (!ticketId) {
      return res.status(400).json({ message: 'ticketId is required' });
    }

    const ticket = await Ticket.findById(ticketId);
    if (!ticket) {
      return res.status(404).json({ message: 'Ticket not found' });
    }
    if (ticket.user.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }
    if (ticket.paymentStatus === 'paid') {
      return res.status(400).json({ message: 'Ticket is already paid' });
    }

    const paymentIntent = await StripeService.createPaymentIntent(
      ticket.fare,
      'lkr',
      {
        ticketId: ticket._id.toString(),
        ticketNumber: ticket.ticketNumber,
        userId: req.user.id,
      }
    );

    await Payment.findOneAndUpdate(
      { ticket: ticket._id },
      {
        user: req.user.id,
        ticket: ticket._id,
        bus: ticket.bus,
        amount: ticket.fare,
        currency: 'lkr',
        method: 'stripe',
        stripePaymentIntentId: paymentIntent.id,
        status: 'pending',
      },
      { upsert: true, new: true }
    );

    res.json({
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
      amount: ticket.fare,
      currency: 'lkr',
    });
  } catch (error) {
    console.error('Create payment intent error:', error.message);
    const status = error.message.includes('not configured') ? 503 : 500;
    res.status(status).json({ message: error.message });
  }
});

// POST /api/payments/webhook (Stripe webhook - expects raw Buffer body from server.js)
router.post('/webhook', async (req, res) => {
  try {
    const sig = req.headers['stripe-signature'];
    const event = StripeService.verifyWebhook(
      req.body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET
    );

    if (event.type === 'payment_intent.succeeded') {
      const pi = event.data.object;
      await Payment.findOneAndUpdate(
        { stripePaymentIntentId: pi.id },
        { status: 'succeeded' }
      );
      if (pi.metadata?.ticketId) {
        await Ticket.findByIdAndUpdate(pi.metadata.ticketId, {
          paymentId: pi.id,
          paymentStatus: 'paid',
          paymentAmount: pi.amount / 100,
          status: 'confirmed',
        });
      }
    } else if (event.type === 'payment_intent.payment_failed') {
      const pi = event.data.object;
      await Payment.findOneAndUpdate(
        { stripePaymentIntentId: pi.id },
        {
          status: 'failed',
          metadata: {
            reason: pi.last_payment_error?.message || 'Payment failed',
          },
        }
      );
      if (pi.metadata?.ticketId) {
        await Ticket.findOneAndUpdate(
          { _id: pi.metadata.ticketId, paymentStatus: { $ne: 'paid' } },
          { paymentStatus: 'failed' }
        );
      }
    }

    res.json({ received: true });
  } catch (error) {
    console.error('Stripe webhook error:', error.message);
    res.status(400).json({ message: `Webhook Error: ${error.message}` });
  }
});

// GET /api/payments (Admin gets all transactions + revenue summary, Passenger gets own)
router.get('/', auth, async (req, res) => {
  try {
    const filter = req.user.role === 'admin' ? {} : { user: req.user.id };
    const payments = await Payment.find(filter)
      .populate('user', 'name email')
      .populate('ticket', 'ticketNumber seatNumber fare status')
      .populate('bus', 'busNumber')
      .sort({ createdAt: -1 })
      .limit(100);

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const monthStart = new Date(
      todayStart.getFullYear(),
      todayStart.getMonth(),
      1
    );

    const succeeded = payments.filter((p) => p.status === 'succeeded');
    const todayRevenue = succeeded
      .filter((p) => new Date(p.createdAt) >= todayStart)
      .reduce((sum, p) => sum + p.amount, 0);
    const monthlyRevenue = succeeded
      .filter((p) => new Date(p.createdAt) >= monthStart)
      .reduce((sum, p) => sum + p.amount, 0);

    res.json({
      transactions: payments,
      summary: {
        todayRevenue,
        monthlyRevenue,
        totalTransactions: payments.length,
        succeededCount: succeeded.length,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/payments/:id/refund (Admin only)
router.post('/:id/refund', auth, auth.authorize('admin'), async (req, res) => {
  try {
    const Seat = require('../models/Seat');
    const Notification = require('../models/Notification');

    const payment = await Payment.findById(req.params.id);
    if (!payment) {
      return res.status(404).json({ message: 'Payment record not found' });
    }
    if (payment.status === 'refunded') {
      return res.status(400).json({ message: 'Payment is already refunded' });
    }

    if (payment.stripePaymentIntentId && process.env.STRIPE_SECRET_KEY?.startsWith('sk_')) {
      const Stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
      await Stripe.refunds.create({
        payment_intent: payment.stripePaymentIntentId,
      });
    }

    payment.status = 'refunded';
    await payment.save();

    if (payment.ticket) {
      const ticket = await Ticket.findByIdAndUpdate(
        payment.ticket,
        { status: 'cancelled', paymentStatus: 'refunded' },
        { new: true }
      );
      if (ticket) {
        await Seat.findOneAndUpdate(
          { bus: ticket.bus, seatNumber: ticket.seatNumber },
          { status: 'available', passenger: null, ticket: null, bookedAt: null }
        );
        await Notification.create({
          recipient: ticket.user,
          type: 'CANCELLATION',
          title: '💸 Payment Refunded',
          message: `Refund processed for ticket ${ticket.ticketNumber} (Rs. ${payment.amount})`,
          data: {
            ticketNumber: ticket.ticketNumber,
            seatNumber: ticket.seatNumber,
            timestamp: new Date(),
          },
        }).catch(() => {});
      }
    }

    res.json({ success: true, payment });
  } catch (error) {
    console.error('Refund error:', error.message);
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
