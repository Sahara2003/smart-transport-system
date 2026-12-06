const mongoose = require('mongoose');

const RouteSchema = new mongoose.Schema({
  routeNumber: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  stops: [{
    stop: { type: mongoose.Schema.Types.ObjectId, ref: 'BusStop' },
    sequence: { type: Number },
    timeFromStart: { type: Number }
  }],
  distance: { type: Number },
  estimatedDuration: { type: Number },
  fare: { type: Number },
  schedule: [{
    day: { type: String, enum: ['weekday', 'saturday', 'sunday'] },
    firstDeparture: { type: String },
    lastDeparture: { type: String },
    frequency: { type: Number }
  }],
  isActive: { type: Boolean, default: true }
});

module.exports = mongoose.model('Route', RouteSchema);