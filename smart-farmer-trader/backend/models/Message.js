// ============================================================
// models/Message.js - Chat Message Schema
// ============================================================

const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  // Who sent the message
  sender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  // Who receives the message
  receiver: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  // The message content
  content: {
    type: String,
    required: [true, 'Message content is required'],
    trim: true
  },

  // Optional: link message to a specific crop inquiry
  cropId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Crop',
    default: null
  },

  // Track if receiver has read it
  isRead: {
    type: Boolean,
    default: false
  }

}, {
  timestamps: true
});

module.exports = mongoose.model('Message', messageSchema);
