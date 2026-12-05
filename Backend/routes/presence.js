const router = require('express').Router();
const User = require('../models/User');
const { protect } = require('../middleware/auth');

// Ping to say "I am online"
router.post('/ping', protect, async (req, res) => {
  try {
    const { page, device } = req.body;
    await User.findByIdAndUpdate(req.user._id, {
      lastSeen: new Date(),
      currentPage: page || '/',
      device: device || {}
    });
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// Get all online users (seen in the last 2 minutes)
router.get('/online', protect, async (req, res) => {
  try {
    const twoMinsAgo = new Date(Date.now() - 2 * 60 * 1000);
    const users = await User.find({ 
      lastSeen: { $gte: twoMinsAgo },
      _id: { $ne: req.user._id } // Don't show the admin themselves
    }).select('name email avatar currentPage lastSeen device role plan blocked');
    res.json(users);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

module.exports = router;