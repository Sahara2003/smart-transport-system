const mongoose = require('mongoose');

const TicketSchema = new mongoose.Schema({
  ticketNumber: {
    type: String,
    unique: true
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  route: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Route',
    required: true
  },
  bus: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Bus',
    required: true
  },
  fromStop: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'BusStop',
    required: true
  },
  toStop: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'BusStop',
    required: true
  },
  seatNumber: {
    type: String,
    required: true
  },
  passengerName: {
    type: String,
    required: true
  },
  passengerEmail: {
    type: String,
    required: true
  },
  passengerPhone: {
    type: String,
    required: true
  },
  fare: {
    type: Number,
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'checked-in', 'used', 'cancelled'],
    default: 'pending'
  },
  paymentId: String,
  paymentStatus: String,
  paymentAmount: Number,
  qrCode: String,
  travelDate: {
    type: Date,
    required: true
  },
  checkedInAt: Date,
  checkedOutAt: Date,
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Generate ticket number
TicketSchema.pre('save', function(next) {
  if (!this.ticketNumber) {
    this.ticketNumber = 'TK-' + Date.now().toString(36).toUpperCase() + 
      '-' + Math.random().toString(36).substr(2, 6).toUpperCase();
  }
  next();
});

module.exports = mongoose.model('Ticket', TicketSchema);