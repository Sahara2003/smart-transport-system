// server/models/Verification.js
const mongoose = require('mongoose');

const VerificationSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  token: {
    type: String,
    required: true
  },
  type: {
    type: String,
    enum: ['email', 'reset'],
    required: true
  },
  expiresAt: {
    type: Date,
    default: () => Date.now() + 24 * 60 * 60 * 1000
  },
  used: {
    type: Boolean,
    default: false
  }
});

module.exports = mongoose.model('Verification', VerificationSchema);