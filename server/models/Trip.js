const mongoose = require('mongoose');

const TripSchema = new mongoose.Schema({
  bus: { type: mongoose.Schema.Types.ObjectId, ref: 'Bus', required: true },
  driver: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  conductor: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  route: { type: mongoose.Schema.Types.ObjectId, ref: 'Route', required: true },
  notes: { type: String, default: '' },
  startTime: { type: Date, required: true },
  endTime: { type: Date },
  status: { 
    type: String, 
    enum: ['scheduled', 'in-progress', 'completed', 'cancelled', 'delayed'],
    default: 'scheduled'
  },
  currentLocation: {
    lat: { type: Number },
    lng: { type: Number },
    lastUpdated: { type: Date }
  },
  locationHistory: [{
    lat: Number,
    lng: Number,
    timestamp: Date,
    speed: Number
  }],
  delayMinutes: { type: Number, default: 0 },
  passengerCount: { type: Number, default: 0 },
  incidents: [{
    type: String,
    description: String,
    timestamp: Date
  }]
});

module.exports = mongoose.model('Trip', TripSchema);