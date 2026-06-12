// ============================================================
// models/User.js - User Schema
// ============================================================

const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  // Basic user info
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true
  },

  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true
  },

  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: 6
  },

  // Role determines what user can do (farmer or trader)
  role: {
    type: String,
    enum: ['farmer', 'trader'],
    required: [true, 'Role is required']
  },

  // Contact number shown in "Contact Farmer" popup
  phone: {
    type: String,
    default: ''
  },

  // Location of the user
  location: {
    type: String,
    default: ''
  }

}, {
  timestamps: true // Adds createdAt and updatedAt fields automatically
});

module.exports = mongoose.model('User', userSchema);
