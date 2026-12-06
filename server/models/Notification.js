const mongoose = require('mongoose');

const NotificationSchema = new mongoose.Schema({
  recipient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  type: {
    type: String,
    enum: ['NEW_BOOKING', 'PASSENGER_CHECKED_IN', 'PASSENGER_LEFT', 'DELAY', 'CANCELLATION', 'TEST'],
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
    routeName: String,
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