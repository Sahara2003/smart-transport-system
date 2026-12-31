const router = require('express').Router();
const QRCode = require('qrcode');
const Bus = require('../models/Bus');
const Route = require('../models/Route');
const Seat = require('../models/Seat');
const Ticket = require('../models/Ticket');
const Payment = require('../models/Payment');
const User = require('../models/User');
const Notification = require('../models/Notification');
const auth = require('../middleware/auth');
const StripeService = require('../services/stripeService');
const NotificationService = require('../services/notificationService');
const { calculateFareBetweenStops } = require('../utils/fareCalculator');
const { getIO } = require('../sockets/io');

// Helper: ensure bus seats exist and return 9x5 layout
async function getOrInitSeats(bus) {
  const capacity = bus.capacity || 45;
  const rows = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L'];
  const existing = await Seat.find({ bus: bus._id });

  if (existing.length === 0) {
    const toInsert = [];
    let count = 0;
    for (const r of rows) {
      for (let c = 1; c <= 5; c++) {
        if (count >= capacity) break;
        toInsert.push({
          bus: bus._id,
          seatNumber: `${r}${c}`,
          status: 'available',
        });
        count += 1;
      }
      if (count >= capacity) break;
    }
    if (toInsert.length > 0) {
      await Seat.insertMany(toInsert, { ordered: false }).catch(() => {});
    }
  }

  const allSeats = await Seat.find({ bus: bus._id });
  const activeTickets = await Ticket.find({
    bus: bus._id,
    status: { $in: ['pending', 'confirmed', 'checked-in'] },
  }).select('seatNumber status');

  const ticketBySeat = new Map(
    activeTickets.map((t) => [t.seatNumber, t.status])
  );
  const seatMap = new Map(allSeats.map((s) => [s.seatNumber, s]));

  const layout = [];
  let rendered = 0;
  for (const r of rows) {
    if (rendered >= capacity) break;
    const rowArr = [];
    for (let c = 1; c <= 5; c++) {
      if (rendered >= capacity) break;
      const seatNumber = `${r}${c}`;
      const seatDoc = seatMap.get(seatNumber);
      let status = seatDoc ? seatDoc.status : 'available';
      const ticketStatus = ticketBySeat.get(seatNumber);
      if (ticketStatus === 'checked-in') status = 'occupied';
      else if (ticketStatus === 'confirmed' || ticketStatus === 'pending')
        status = 'booked';

      rowArr.push({
        seatNumber,
        status,
      });
      rendered += 1;
    }
    if (rowArr.length > 0) layout.push(rowArr);
  }

  return layout;
}

// GET /api/bookings/seats/:busId
router.get('/seats/:busId', async (req, res) => {
  try {
    const bus = await Bus.findById(req.params.busId);
    if (!bus) {
      return res.status(404).json({ message: 'Bus not found' });
    }

    const seatLayout = await getOrInitSeats(bus);
    const availableCount = seatLayout
      .flat()
      .filter((s) => s.status === 'available').length;

    res.json({
      busId: bus._id,
      busNumber: bus.busNumber,
      capacity: bus.capacity,
      availableSeats: availableCount,
      seatLayout,
    });
  } catch (error) {
    console.error('Get seats error:', error);
    res.status(500).json({ message: error.message });
  }
});

// POST /api/bookings/book (Atomic seat reservation + pending ticket)
router.post('/book', auth, async (req, res) => {
  try {
    const {
      routeId,
      busId,
      fromStopId,
      toStopId,
      seatNumber,
      travelDate,
      passengerPhone,
    } = req.body;

    if (!routeId || !busId || !fromStopId || !toStopId || !seatNumber) {
      return res.status(400).json({
        success: false,
        message: 'routeId, busId, fromStopId, toStopId, and seatNumber are required',
      });
    }

    if (fromStopId === toStopId) {
      return res.status(400).json({
        success: false,
        message: 'Origin and destination stops must be different',
      });
    }

    const [user, route, bus] = await Promise.all([
      User.findById(req.user.id),
      Route.findById(routeId),
      Bus.findById(busId),
    ]);

    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    if (!route) return res.status(404).json({ success: false, message: 'Route not found' });
    if (!bus) return res.status(404).json({ success: false, message: 'Bus not found' });

    await getOrInitSeats(bus);

    // Check active tickets for duplicate booking
    const existingTicket = await Ticket.findOne({
      bus: bus._id,
      seatNumber,
      status: { $in: ['pending', 'confirmed', 'checked-in'] },
    });
    if (existingTicket) {
      return res.status(409).json({
        success: false,
        message: `Seat ${seatNumber} is already reserved or occupied`,
      });
    }

    // Atomically lock the seat if available
    const lockedSeat = await Seat.findOneAndUpdate(
      { bus: bus._id, seatNumber, status: 'available' },
      {
        status: 'booked',
        passenger: user._id,
        bookedAt: new Date(),
      },
      { new: true }
    );

    if (!lockedSeat) {
      return res.status(409).json({
        success: false,
        message: `Seat ${seatNumber} is no longer available`,
      });
    }

    const calculatedFare =
      calculateFareBetweenStops(route, String(fromStopId), String(toStopId)) ||
      route.fare ||
      200;

    const ticket = await Ticket.create({
      user: user._id,
      route: route._id,
      bus: bus._id,
      fromStop: fromStopId,
      toStop: toStopId,
      seatNumber,
      passengerName: user.name,
      passengerEmail: user.email,
      passengerPhone: passengerPhone || user.phone || '0770000000',
      fare: calculatedFare,
      status: 'pending',
      paymentStatus: 'pending',
      travelDate: travelDate ? new Date(travelDate) : new Date(),
    });

    lockedSeat.ticket = ticket._id;
    await lockedSeat.save();

    const populatedTicket = await Ticket.findById(ticket._id)
      .populate('bus', 'busNumber plateNumber')
      .populate('route', 'routeNumber name fare')
      .populate('fromStop', 'name')
      .populate('toStop', 'name');

    res.status(201).json({
      success: true,
      message: 'Seat reserved. Complete payment to confirm your ticket.',
      ticket: populatedTicket,
    });
  } catch (error) {
    console.error('Booking error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/bookings/cancel-pending (Release locked seat if payment cancelled)
router.post('/cancel-pending', auth, async (req, res) => {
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
    if (ticket.status !== 'pending') {
      return res
        .status(400)
        .json({ message: 'Only pending bookings can be cancelled here' });
    }

    ticket.status = 'cancelled';
    await ticket.save();

    await Seat.findOneAndUpdate(
      { bus: ticket.bus, seatNumber: ticket.seatNumber, ticket: ticket._id },
      { status: 'available', passenger: null, ticket: null, bookedAt: null }
    );

    res.json({ success: true, message: 'Pending reservation released' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/bookings/confirm-payment (Verify Stripe PaymentIntent, generate QR, notify)
router.post('/confirm-payment', auth, async (req, res) => {
  try {
    const { paymentIntentId, ticketId } = req.body;
    if (!paymentIntentId || !ticketId) {
      return res.status(400).json({
        success: false,
        message: 'paymentIntentId and ticketId are required',
      });
    }

    const ticket = await Ticket.findById(ticketId)
      .populate('bus', 'busNumber plateNumber conductor')
      .populate('route', 'routeNumber name')
      .populate('fromStop', 'name')
      .populate('toStop', 'name');

    if (!ticket) {
      return res
        .status(404)
        .json({ success: false, message: 'Ticket not found' });
    }
    if (ticket.user.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    const ok = await StripeService.confirmPayment(paymentIntentId);
    if (!ok || ok.status !== 'succeeded') {
      return res.status(400).json({
        success: false,
        message: `Payment not completed (status: ${ok?.status || 'unknown'})`,
      });
    }
    const paymentIntent = ok;

    // Idempotent guard: never emit duplicate notifications if already confirmed & paid
    if (
      ticket.paymentStatus === 'paid' &&
      ticket.status === 'confirmed' &&
      ticket.paymentId === paymentIntent.id
    ) {
      return res.json({
        success: true,
        duplicate: true,
        message: 'Payment already verified and ticket confirmed',
        ticket,
      });
    }

    // Generate QR Code data URL
    const qrPayload = JSON.stringify({
      ticketNumber: ticket.ticketNumber,
      busNumber: ticket.bus?.busNumber,
      seatNumber: ticket.seatNumber,
      route: ticket.route?.routeNumber,
      passenger: ticket.passengerName,
    });
    const qrCode = await QRCode.toDataURL(qrPayload);

    ticket.status = 'confirmed';
    ticket.paymentId = paymentIntent.id;
    ticket.paymentStatus = 'paid';
    ticket.paymentAmount = paymentIntent.amount / 100;
    ticket.qrCode = qrCode;
    await ticket.save();

    await Payment.findOneAndUpdate(
      { ticket: ticket._id },
      {
        user: ticket.user,
        ticket: ticket._id,
        bus: ticket.bus?._id || ticket.bus,
        amount: ticket.fare,
        currency: paymentIntent.currency || 'lkr',
        method: 'stripe',
        stripePaymentIntentId: paymentIntent.id,
        status: 'succeeded',
      },
      { upsert: true, new: true }
    );

    // Create persistent notifications for passenger
    await Notification.create({
      recipient: ticket.user,
      type: 'BOOKING_CONFIRMED',
      title: '🎫 Booking Confirmed',
      message: `Ticket ${ticket.ticketNumber} confirmed for seat ${ticket.seatNumber} on bus ${ticket.bus?.busNumber || 'N/A'}`,
      data: {
        ticketNumber: ticket.ticketNumber,
        seatNumber: ticket.seatNumber,
        passengerName: ticket.passengerName,
        busNumber: ticket.bus?.busNumber,
        busId: ticket.bus?._id?.toString(),
        routeName: ticket.route?.name,
        bookingStatus: ticket.status,
        paymentStatus: ticket.paymentStatus,
        paymentIntentId: paymentIntent.id,
        fare: ticket.fare,
        timestamp: new Date(),
      },
    }).catch(() => {});

    await Notification.create({
      recipient: ticket.user,
      type: 'PAYMENT_CONFIRMED',
      title: '💳 Payment Confirmed',
      message: `Payment of Rs. ${ticket.fare} succeeded for ticket ${ticket.ticketNumber}`,
      data: {
        ticketNumber: ticket.ticketNumber,
        seatNumber: ticket.seatNumber,
        busNumber: ticket.bus?.busNumber,
        bookingStatus: ticket.status,
        paymentStatus: ticket.paymentStatus,
        paymentIntentId: paymentIntent.id,
        fare: ticket.fare,
        timestamp: new Date(),
      },
    }).catch(() => {});

    const io = getIO();
    const bookingPayload = {
      ticketNumber: ticket.ticketNumber,
      seatNumber: ticket.seatNumber,
      passengerName: ticket.passengerName,
      busNumber: ticket.bus?.busNumber || 'N/A',
      busId: ticket.bus?._id?.toString(),
      routeNumber: ticket.route?.routeNumber || '',
      routeName: ticket.route
        ? `${ticket.route.routeNumber ? `${ticket.route.routeNumber} - ` : ''}${ticket.route.name || ''}`.trim()
        : 'N/A',
      fromStop: ticket.fromStop?.name || '',
      toStop: ticket.toStop?.name || '',
      travelDate: ticket.travelDate,
      bookingStatus: ticket.status,
      paymentStatus: ticket.paymentStatus || 'paid',
      fare: ticket.fare,
      timestamp: new Date(),
    };

    if (io) {
      io.to(`user_${ticket.user}`).emit('passenger_notification', {
        type: 'BOOKING_CONFIRMED',
        ticketNumber: ticket.ticketNumber,
        seatNumber: ticket.seatNumber,
        passengerName: ticket.passengerName,
        bus: ticket.bus,
        route: ticket.route,
        fare: ticket.fare,
        status: ticket.status,
        qrCode: ticket.qrCode,
      });
    }

    // Notify conductor assigned to this bus (or all conductors if bus has none assigned)
    const targetFilter = { role: 'conductor' };
    const matchedConductors = ticket.bus?._id
      ? await User.find({
          role: 'conductor',
          $or: [
            ...(ticket.bus.conductor ? [{ _id: ticket.bus.conductor }] : []),
            { assignedBus: ticket.bus._id },
          ],
        })
      : [];
    const conductors =
      matchedConductors.length > 0
        ? matchedConductors
        : await User.find(targetFilter);

    for (const conductor of conductors) {
      await NotificationService.sendConductorNotification(
        io,
        conductor,
        bookingPayload
      );
    }

    res.json({
      success: true,
      message: 'Payment verified and ticket confirmed',
      ticket,
    });
  } catch (error) {
    console.error('Confirm payment error:', error);
    const status = error.message.includes('not configured') ? 503 : 500;
    res.status(status).json({ success: false, message: error.message });
  }
});

// POST /api/bookings/payment-failed (Log failed payment + notify passenger once per failure)
router.post('/payment-failed', auth, async (req, res) => {
  try {
    const { ticketId, paymentIntentId, reason } = req.body;
    if (!ticketId) return res.status(400).json({ message: 'ticketId is required' });

    const ticket = await Ticket.findById(ticketId)
      .populate('bus', 'busNumber')
      .populate('route', 'routeNumber name');
    if (!ticket) return res.status(404).json({ message: 'Ticket not found' });

    if (ticket.user.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    // Never downgrade a paid ticket to failed
    if (ticket.paymentStatus === 'paid' && ticket.status === 'confirmed') {
      return res.status(400).json({
        success: false,
        message: 'Ticket has already been paid',
      });
    }

    const cleanReason = String(reason || 'Payment failed').trim();

    ticket.paymentStatus = 'failed';
    if (ticket.status !== 'cancelled') {
      ticket.status = 'pending';
    }
    await ticket.save();

    await Payment.findOneAndUpdate(
      { ticket: ticket._id },
      {
        status: 'failed',
        ...(paymentIntentId ? { stripePaymentIntentId: paymentIntentId } : {}),
        metadata: { reason: cleanReason },
      }
    );

    // Prevent duplicate PAYMENT_FAILED notifications for the same attempt / recent window
    const recentCutoff = new Date(Date.now() - 60 * 1000);
    const duplicateFilter = {
      recipient: ticket.user,
      type: 'PAYMENT_FAILED',
      'data.ticketNumber': ticket.ticketNumber,
      $or: [
        ...(paymentIntentId ? [{ 'data.paymentIntentId': paymentIntentId }] : []),
        {
          'data.reason': cleanReason,
          createdAt: { $gte: recentCutoff },
        },
      ],
    };

    const existingNotif = await Notification.findOne(duplicateFilter).lean();
    if (existingNotif) {
      return res.json({
        success: true,
        duplicate: true,
        paymentStatus: ticket.paymentStatus,
      });
    }

    const notifMessage = `Payment failed for ticket ${ticket.ticketNumber}: ${cleanReason}`;
    await Notification.create({
      recipient: ticket.user,
      type: 'PAYMENT_FAILED',
      title: '❌ Payment Failed',
      message: notifMessage,
      data: {
        ticketNumber: ticket.ticketNumber,
        seatNumber: ticket.seatNumber,
        busNumber: ticket.bus?.busNumber || 'N/A',
        busId: ticket.bus?._id?.toString(),
        paymentStatus: 'failed',
        bookingStatus: ticket.status,
        paymentIntentId: paymentIntentId || undefined,
        reason: cleanReason,
        timestamp: new Date(),
      },
    }).catch(() => {});

    const io = getIO();
    if (io) {
      io.to(`user_${ticket.user}`).emit('passenger_notification', {
        type: 'PAYMENT_FAILED',
        title: '❌ Payment Failed',
        message: notifMessage,
        ticketNumber: ticket.ticketNumber,
        paymentStatus: 'failed',
        bookingStatus: ticket.status,
      });
    }

    res.json({
      success: true,
      duplicate: false,
      paymentStatus: ticket.paymentStatus,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/bookings/ticket/:ticketNumber
router.get('/ticket/:ticketNumber', auth, async (req, res) => {
  try {
    const ticket = await Ticket.findOne({
      ticketNumber: req.params.ticketNumber,
    })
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

// GET /api/bookings/my
router.get('/my', auth, async (req, res) => {
  try {
    const tickets = await Ticket.find({ user: req.user.id })
      .populate('bus', 'busNumber plateNumber')
      .populate('route', 'routeNumber name')
      .populate('fromStop', 'name')
      .populate('toStop', 'name')
      .sort({ createdAt: -1 });
    res.json(tickets);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
