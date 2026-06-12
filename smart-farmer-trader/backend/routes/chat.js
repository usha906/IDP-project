// ============================================================
// routes/chat.js - Real-time Chat (stored in MongoDB)
// ============================================================

const express = require('express');
const Message = require('../models/Message');
const User = require('../models/User');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// ─── POST /api/chat/send ──────────────────────────────────
// Send a message to another user
router.post('/send', authMiddleware, async (req, res) => {
  try {
    const { receiverId, content, cropId } = req.body;

    if (!receiverId || !content) {
      return res.status(400).json({ message: 'Receiver and message content are required.' });
    }

    // Verify receiver exists
    const receiver = await User.findById(receiverId);
    if (!receiver) {
      return res.status(404).json({ message: 'Recipient user not found.' });
    }

    // Create and save the message
    const message = new Message({
      sender: req.user.id,
      receiver: receiverId,
      content: content.trim(),
      cropId: cropId || null
    });

    await message.save();

    // Return with sender info populated
    const populated = await message.populate('sender', 'name role');

    res.status(201).json({ message: populated });

  } catch (error) {
    console.error('Send message error:', error.message);
    res.status(500).json({ message: 'Failed to send message.' });
  }
});

// ─── GET /api/chat/conversation/:userId ───────────────────
// Get conversation between logged-in user and another user
router.get('/conversation/:userId', authMiddleware, async (req, res) => {
  try {
    const myId = req.user.id;
    const otherId = req.params.userId;

    // Fetch messages in both directions
    const messages = await Message.find({
      $or: [
        { sender: myId, receiver: otherId },
        { sender: otherId, receiver: myId }
      ]
    })
    .populate('sender', 'name role')
    .populate('receiver', 'name role')
    .sort({ createdAt: 1 }); // Oldest first (chronological)

    // Mark received messages as read
    await Message.updateMany(
      { sender: otherId, receiver: myId, isRead: false },
      { isRead: true }
    );

    res.json({ messages });

  } catch (error) {
    console.error('Get conversation error:', error.message);
    res.status(500).json({ message: 'Failed to load conversation.' });
  }
});

// ─── GET /api/chat/contacts ───────────────────────────────
// Get all users the logged-in user has chatted with
router.get('/contacts', authMiddleware, async (req, res) => {
  try {
    const myId = req.user.id;

    // Find all messages involving me
    const messages = await Message.find({
      $or: [{ sender: myId }, { receiver: myId }]
    }).populate('sender', 'name role email').populate('receiver', 'name role email');

    // Build unique contacts list
    const contactMap = {};
    messages.forEach(msg => {
      const other = msg.sender._id.toString() === myId
        ? msg.receiver
        : msg.sender;

      if (other._id.toString() !== myId) {
        contactMap[other._id.toString()] = other;
      }
    });

    res.json({ contacts: Object.values(contactMap) });

  } catch (error) {
    console.error('Get contacts error:', error.message);
    res.status(500).json({ message: 'Failed to load contacts.' });
  }
});

// ─── GET /api/chat/unread ─────────────────────────────────
// Count unread messages for notification badge
router.get('/unread', authMiddleware, async (req, res) => {
  try {
    const count = await Message.countDocuments({
      receiver: req.user.id,
      isRead: false
    });
    res.json({ unreadCount: count });
  } catch (error) {
    res.status(500).json({ message: 'Failed to get unread count.' });
  }
});

module.exports = router;
