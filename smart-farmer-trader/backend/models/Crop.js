// ============================================================
// models/Crop.js - Crop Listing Schema
// ============================================================

const mongoose = require('mongoose');

const cropSchema = new mongoose.Schema({
  // Reference to the farmer who listed this crop
  farmer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  // Basic crop info entered by farmer
  name: {
    type: String,
    required: [true, 'Crop name is required'],
    trim: true
  },

  category: {
    type: String,
    required: true,
    enum: ['Grains', 'Vegetables', 'Fruits', 'Pulses', 'Spices', 'Other']
  },

  price: {
    type: Number,
    required: [true, 'Price is required'],
    min: 0
  },

  quantity: {
    type: Number,
    required: [true, 'Quantity is required'],
    min: 0
  },

  unit: {
    type: String,
    default: 'kg' // kg, quintal, ton
  },

  location: {
    type: String,
    required: [true, 'Location is required']
  },

  description: {
    type: String,
    default: ''
  },

  // ── IoT Sensor Data (auto-attached from Arduino) ──────
  sensorData: {
    gas: {
      type: Number,
      default: 0  // MQ135 reading (PPM or analog value)
    },
    temperature: {
      type: Number,
      default: 0  // DHT11 temperature in Celsius
    },
    humidity: {
      type: Number,
      default: 0  // DHT11 humidity in %
    }
  },

  // ── Computed quality score ─────────────────────────────
  qualityScore: {
    type: Number,
    default: 0,   // 0–100 scale
    min: 0,
    max: 100
  },

  qualityLabel: {
    type: String,
    enum: ['High', 'Medium', 'Low'],
    default: 'Medium'
  },

  isActive: {
    type: Boolean,
    default: true
  }

}, {
  timestamps: true
});

module.exports = mongoose.model('Crop', cropSchema);
