// ============================================================
// routes/profile.js - User Profile Routes
// ============================================================

const express = require('express');
const User = require('../models/User');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// ─── GET /api/profile ─────────────────────────────────────
// Get logged-in user's profile
router.get('/', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password'); // Exclude password
    if (!user) return res.status(404).json({ message: 'User not found.' });
    res.json({ user });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch profile.' });
  }
});

// ─── PUT /api/profile ─────────────────────────────────────
// Update logged-in user's profile
router.put('/', authMiddleware, async (req, res) => {
  try {
    const { name, phone, location } = req.body;

    const updated = await User.findByIdAndUpdate(
      req.user.id,
      { name, phone, location },
      { new: true, runValidators: true }
    ).select('-password');

    res.json({ message: 'Profile updated!', user: updated });
  } catch (error) {
    res.status(500).json({ message: 'Failed to update profile.' });
  }
});

// ─── GET /api/profile/:id ─────────────────────────────────
// Get another user's public profile (for contact info)
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('name role phone location email');
    if (!user) return res.status(404).json({ message: 'User not found.' });
    res.json({ user });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch user.' });
  }
});

module.exports = router;
