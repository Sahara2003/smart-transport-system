const mongoose = require('mongoose');

const FeedbackSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    passengerName: {
      type: String,
      default: 'Passenger',
      trim: true,
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    comment: {
      type: String,
      default: '',
      trim: true,
    },
    category: {
      type: String,
      enum: ['service', 'delay', 'cleanliness', 'driver', 'app', 'other'],
      default: 'service',
    },
    status: {
      type: String,
      enum: ['pending', 'replied', 'resolved', 'flagged'],
      default: 'pending',
    },
    replies: [
      {
        admin: { type: String, default: 'Admin' },
        message: { type: String, required: true },
        timestamp: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Feedback', FeedbackSchema);
