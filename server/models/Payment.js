const mongoose = require('mongoose');

const PaymentSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    ticket: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Ticket',
      required: true,
    },
    bus: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Bus',
    },
    amount: {
      type: Number,
      required: true,
    },
    currency: {
      type: String,
      default: 'lkr',
      lowercase: true,
    },
    method: {
      type: String,
      enum: ['card', 'stripe', 'cash'],
      default: 'card',
    },
    stripePaymentIntentId: {
      type: String,
      index: true,
    },
    status: {
      type: String,
      enum: ['pending', 'succeeded', 'failed', 'refunded'],
      default: 'pending',
    },
    metadata: {
      type: Object,
      default: {},
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Payment', PaymentSchema);
