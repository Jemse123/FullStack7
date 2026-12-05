const router = require('express').Router();
const SidebarLink = require('../models/SidebarLink');
const { protect, adminOnly } = require('../middleware/auth');

router.get('/', async (_, res) => {
  const links = await SidebarLink.find({ isActive: true }).sort({ order: 1 });
  res.json(links);
});

router.post('/', protect, adminOnly, async (req, res) => {
  try {
    const { label, iconName, url, gradient, isPremium } = req.body;
    const count = await SidebarLink.countDocuments();
    const link = await SidebarLink.create({ label, iconName, url, gradient, isPremium, order: count });
    res.status(201).json(link);
  } catch (e) { res.status(400).json({ message: e.message }); }
});

router.patch('/:id', protect, adminOnly, async (req, res) => {
  const link = await SidebarLink.findByIdAndUpdate(req.params.id, req.body, { new: true });
  res.json(link);
});

router.delete('/:id', protect, adminOnly, async (req, res) => {
  await SidebarLink.findByIdAndDelete(req.params.id);
  res.json({ ok: true });
});

module.exports = router;