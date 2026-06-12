// ============================================================
// routes/sensor.js
// ============================================================

const express = require('express');
const { isArduinoConnected, getSensorData, computeQualityScore } = require('../utils/serialReader');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// GET /api/sensor/status
// Dashboard uses this ONLY to show connected/not-connected indicator.
// Does NOT read sensors - just checks if port is open.
router.get('/status', authMiddleware, (req, res) => {
  res.json({ connected: isArduinoConnected() });
});

// POST /api/sensor/test
// Optional: farmer can test sensors before uploading a crop.
// Sends READ command and returns values without saving anything.
router.post('/test', authMiddleware, async (req, res) => {
  try {
    const sensor = await getSensorData();
    const { score, label } = computeQualityScore(sensor.gas, sensor.temperature, sensor.humidity);
    res.json({
      temperature:  sensor.temperature,
      humidity:     sensor.humidity,
      gas:          sensor.gas,
      qualityScore: score,
      qualityLabel: label
    });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

module.exports = router;
