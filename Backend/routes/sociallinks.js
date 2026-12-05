const router = require('express').Router();
const SocialLink = require('../models/SocialLink');
const { protect, adminOnly } = require('../middleware/auth');

// GET all (Public gets public, Premium gets all)
router.get('/', async (req, res) => {
  try {
    // Public endpoint — but we still filter private links based on token if present
    let isPremium = false;
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (token) {
      try {
        const jwt = require('jsonwebtoken');
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const User = require('../models/User');
        const u = await User.findById(decoded.id).select('role plan');
        isPremium = u?.plan === 'premium' || u?.role === 'admin';
      } catch { /* invalid token → treat as guest */ }
    }
    const query = isPremium ? {} : { isPrivate: false };
    const links = await SocialLink.find(query).sort({ order: 1, createdAt: 1 });
    res.json(links);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// POST (Admin only)
router.post('/', protect, adminOnly, async (req, res) => {
  try {
    const link = await SocialLink.create(req.body);
    res.status(201).json(link);
  } catch (e) { res.status(400).json({ message: e.message }); }
});

// PATCH (Admin only)
router.patch('/:id', protect, adminOnly, async (req, res) => {
  try {
    const link = await SocialLink.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(link);
  } catch (e) { res.status(400).json({ message: e.message }); }
});

// DELETE (Admin only)
router.delete('/:id', protect, adminOnly, async (req, res) => {
  try {
    await SocialLink.findByIdAndDelete(req.params.id);
    res.json({ ok: true });
  } catch (e) { res.status(400).json({ message: e.message }); }
});

module.exports = router;
