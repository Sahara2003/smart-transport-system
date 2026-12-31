const mongoose = require('mongoose');

const NotificationSchema = new mongoose.Schema({
  recipient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  type: {
    type: String,
    enum: [
      'NEW_BOOKING',
      'BOOKING_CONFIRMED',
      'PAYMENT_CONFIRMED',
      'PAYMENT_FAILED',
      'PASSENGER_CHECKED_IN',
      'PASSENGER_LEFT',
      'BUS_ARRIVAL',
      'TRIP_STARTED',
      'DELAY',
      'ROUTE_CHANGE',
      'CANCELLATION',
      'ADMIN_ALERT',
      'TEST'
    ],
    default: 'NEW_BOOKING'
  },
  title: {
    type: String,
    required: true
  },
  message: {
    type: String,
    required: true
  },
  data: {
    ticketNumber: String,
    seatNumber: String,
    passengerName: String,
    busNumber: String,
    busId: String,
    routeNumber: String,
    routeName: String,
    fromStop: String,
    toStop: String,
    travelDate: Date,
    bookingStatus: String,
    paymentStatus: String,
    paymentIntentId: String,
    reason: String,
    fare: Number,
    stopName: String,
    availableSeats: Number,
    totalPassengers: Number,
    timestamp: Date
  },
  read: {
    type: Boolean,
    default: false
  },
  readAt: {
    type: Date
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Notification', NotificationSchema);