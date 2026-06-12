// ============================================================
// server.js - Main Entry Point
// Smart Farmer-Trader Platform
// ============================================================

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

// Import routes
const authRoutes = require('./routes/auth');
const cropRoutes = require('./routes/crops');
const chatRoutes = require('./routes/chat');
const sensorRoutes = require('./routes/sensor');
const profileRoutes = require('./routes/profile');

// Import Arduino serial listener
const { startSerialListener } = require('./utils/serialReader');

const app = express();
const PORT = process.env.PORT || 5000;

// ─── Middleware ────────────────────────────────────────────
app.use(cors()); // Allow cross-origin requests (frontend ↔ backend)
app.use(express.json()); // Parse JSON request bodies
app.use(express.static(path.join(__dirname, '../frontend'))); // Serve frontend files

// ─── API Routes ───────────────────────────────────────────
app.use('/api/auth', authRoutes);       // Login / Signup
app.use('/api/crops', cropRoutes);      // Crop listings
app.use('/api/chat', chatRoutes);       // Chat messages
app.use('/api/sensor', sensorRoutes);   // Sensor data
app.use('/api/profile', profileRoutes); // User profile

// ─── Serve Frontend HTML pages ────────────────────────────
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/pages/index.html'));
});

// ─── Connect to MongoDB ───────────────────────────────────
mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log('✅ MongoDB connected successfully');

    // Start server
    app.listen(PORT, () => {
      console.log(`🚀 Server running at http://localhost:${PORT}`);
    });

    // Start listening to Arduino serial port (won't crash if Arduino not connected)
    startSerialListener();
  })
  .catch((err) => {
    console.error('❌ MongoDB connection failed:', err.message);
    process.exit(1);
  });
