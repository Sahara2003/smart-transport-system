const mongoose = require('mongoose');

const BusSchema = new mongoose.Schema({
  busNumber: { type: String, required: true, unique: true },
  plateNumber: { type: String, required: true },
  capacity: { type: Number, required: true, default: 45 },
  availableSeats: { type: Number, default: 45 },
  occupiedSeats: { type: Number, default: 0 },
  passengerCount: { type: Number, default: 0 },
  status: { 
    type: String, 
    enum: ['available', 'on-trip', 'delayed', 'maintenance', 'offline'],
    default: 'available'
  },
  driver: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  conductor: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  route: { type: mongoose.Schema.Types.ObjectId, ref: 'Route' },
  currentStop: { type: mongoose.Schema.Types.ObjectId, ref: 'BusStop' },
  nextStop: { type: mongoose.Schema.Types.ObjectId, ref: 'BusStop' },
  currentLocation: {
    lat: { type: Number },
    lng: { type: Number },
    lastUpdated: { type: Date }
  },
  passengers: [{
    passenger: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    seatNumber: { type: String },
    ticket: { type: mongoose.Schema.Types.ObjectId, ref: 'Ticket' },
    boardedAt: { type: Date },
    boardingStop: { type: mongoose.Schema.Types.ObjectId, ref: 'BusStop' },
    exitStop: { type: mongoose.Schema.Types.ObjectId, ref: 'BusStop' },
    status: { type: String, enum: ['on-board', 'exited'], default: 'on-board' }
  }],
  speed: { type: Number, default: 0 },
  heading: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now }
});

// Update available seats before saving
BusSchema.pre('save', function(next) {
  this.availableSeats = this.capacity - this.passengerCount;
  this.occupiedSeats = this.passengerCount;
  next();
});

module.exports = mongoose.model('Bus', BusSchema);