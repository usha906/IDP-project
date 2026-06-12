// ============================================================
// routes/crops.js  -  Crop listing routes
// Modified: POST / now calls getSensorData() on-demand
// ============================================================

const express  = require('express');
const Crop     = require('../models/Crop');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');
const { getSensorData, computeQualityScore, isArduinoConnected } = require('../utils/serialReader');

const router = express.Router();

// POST /api/crops
// Farmer uploads a crop. Arduino is triggered HERE to read sensors.
router.post('/', authMiddleware, roleMiddleware('farmer'), async (req, res) => {
  try {
    const { name, category, price, quantity, unit, location, description } = req.body;

    // Validate basic fields first
    if (!name || !category || !price || !quantity || !location) {
      return res.status(400).json({ message: 'Please fill all required fields.' });
    }

    // ----------------------------------------------------------
    // TRIGGER ARDUINO: send READ command and wait for sensor data
    // This is the ONLY place sensors are ever read.
    // ----------------------------------------------------------
    let sensor;
    try {
      console.log('🌾 Crop upload triggered - requesting sensor reading...');
      sensor = await getSensorData();
      console.log('✅ Sensor data received:', sensor);
    } catch (sensorErr) {
      // Arduino not connected or timed out - block the upload
      return res.status(400).json({
        message: sensorErr.message,
        sensorConnected: false,
        tip: 'Plug in Arduino with DHT11 + MQ135, restart server, then try uploading again.'
      });
    }

    // Compute quality score from the real readings
    const { score, label } = computeQualityScore(sensor.gas, sensor.temperature, sensor.humidity);

    // Save crop with embedded real sensor data
    const crop = new Crop({
      farmer:      req.user.id,
      name,
      category,
      price,
      quantity,
      unit:        unit || 'kg',
      location,
      description: description || '',
      sensorData: {
        gas:         sensor.gas,
        temperature: sensor.temperature,
        humidity:    sensor.humidity
      },
      qualityScore: score,
      qualityLabel: label
    });

    await crop.save();

    res.status(201).json({
      message: 'Crop listed successfully with real sensor data!',
      crop,
      sensorData: {
        gas:         sensor.gas,
        temperature: sensor.temperature,
        humidity:    sensor.humidity,
        qualityScore: score,
        qualityLabel: label
      }
    });

  } catch (error) {
    console.error('Add crop error:', error.message);
    res.status(500).json({ message: 'Failed to add crop: ' + error.message });
  }
});

// GET /api/crops  -  all active crops with optional filters
router.get('/', authMiddleware, async (req, res) => {
  try {
    const { category, location, minPrice, maxPrice, sortBy } = req.query;

    var filter = { isActive: true };
    if (category) filter.category = category;
    if (location) filter.location = { $regex: location, $options: 'i' };
    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = Number(minPrice);
      if (maxPrice) filter.price.$lte = Number(maxPrice);
    }

    var sortOption = { createdAt: -1 };
    if (sortBy === 'price_asc')  sortOption = { price: 1 };
    if (sortBy === 'price_desc') sortOption = { price: -1 };
    if (sortBy === 'quality')    sortOption = { qualityScore: -1 };

    const crops = await Crop.find(filter)
      .populate('farmer', 'name email phone location')
      .sort(sortOption);

    res.json({ crops });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch crops.' });
  }
});

// GET /api/crops/my  -  farmer's own crops + dashboard stats
router.get('/my', authMiddleware, roleMiddleware('farmer'), async (req, res) => {
  try {
    const crops = await Crop.find({ farmer: req.user.id, isActive: true }).sort({ createdAt: -1 });

    const totalCrops   = crops.length;
    const totalRevenue = crops.reduce(function(s, c) { return s + (c.price * c.quantity); }, 0);
    const highestStock = crops.reduce(function(max, c) { return (c.quantity > (max ? max.quantity : 0)) ? c : max; }, null);

    var categoryCount = {};
    crops.forEach(function(c) { categoryCount[c.category] = (categoryCount[c.category] || 0) + 1; });

    res.json({
      crops,
      stats: {
        totalCrops,
        totalRevenue,
        highestStock:  highestStock ? highestStock.name : 'N/A',
        categoryCount
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch your crops.' });
  }
});

// GET /api/crops/:id
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const crop = await Crop.findById(req.params.id)
      .populate('farmer', 'name email phone location');
    if (!crop) return res.status(404).json({ message: 'Crop not found.' });
    res.json({ crop });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch crop.' });
  }
});

// DELETE /api/crops/:id
router.delete('/:id', authMiddleware, roleMiddleware('farmer'), async (req, res) => {
  try {
    const crop = await Crop.findOne({ _id: req.params.id, farmer: req.user.id });
    if (!crop) return res.status(404).json({ message: 'Crop not found or unauthorized.' });
    crop.isActive = false;
    await crop.save();
    res.json({ message: 'Crop removed successfully.' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to remove crop.' });
  }
});

module.exports = router;
