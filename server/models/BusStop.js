const mongoose = require('mongoose');

const BusStopSchema = new mongoose.Schema({
  name: { type: String, required: true },
  location: {
    lat: { type: Number, required: true },
    lng: { type: Number, required: true }
  },
  address: { type: String },
  routes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Route' }],
  facilities: [String],
  isActive: { type: Boolean, default: true }
});

module.exports = mongoose.model('BusStop', BusStopSchema);