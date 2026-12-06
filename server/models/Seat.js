const mongoose = require('mongoose');

const SeatSchema = new mongoose.Schema({
  bus: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Bus',
    required: true
  },
  seatNumber: {
    type: String,
    required: true
  },
  status: {
    type: String,
    enum: ['available', 'booked', 'occupied', 'maintenance'],
    default: 'available'
  },
  passenger: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  ticket: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Ticket'
  },
  bookedAt: Date,
  occupiedAt: Date
});

SeatSchema.index({ bus: 1, seatNumber: 1 }, { unique: true });

module.exports = mongoose.model('Seat', SeatSchema);