const router = require('express').Router();
const Promotion = require('../models/Promotion');
const { protect, adminOnly } = require('../middleware/auth');

// Public: all active
router.get('/', async (_, res) => {
  const list = await Promotion.find({ isActive: true, isDeleted: false }).sort({ order: 1, createdAt: 1 });
  res.json(list);
});

// Admin: trash
router.get('/trash', protect, adminOnly, async (_, res) => {
  const list = await Promotion.find({ isDeleted: true }).sort({ deletedAt: -1 });
  res.json(list);
});

// Create
router.post('/', protect, adminOnly, async (req, res) => {
  try {
    const { title, tagline, desc, ticker, iconName, gradient, textColor, glowColor } = req.body;
    if (!title || !gradient) return res.status(400).json({ message: 'title and gradient required' });
    const count = await Promotion.countDocuments({ isDeleted: false });
    const p = await Promotion.create({
      title, tagline, desc, ticker, iconName, gradient,
      textColor, glowColor, order: count,
    });
    res.status(201).json(p);
  } catch (e) { res.status(400).json({ message: e.message }); }
});

// Update
router.patch('/:id', protect, adminOnly, async (req, res) => {
  const p = await Promotion.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!p) return res.status(404).json({ message: 'Not found' });
  res.json(p);
});

// Soft delete
router.delete('/:id', protect, adminOnly, async (req, res) => {
  await Promotion.findByIdAndUpdate(req.params.id, { isDeleted: true, deletedAt: new Date() });
  res.json({ ok: true });
});

// Restore
router.post('/:id/restore', protect, adminOnly, async (req, res) => {
  const p = await Promotion.findByIdAndUpdate(req.params.id, { isDeleted: false, deletedAt: null }, { new: true });
  if (!p) return res.status(404).json({ message: 'Not found' });
  res.json(p);
});

// Purge
router.delete('/:id/purge', protect, adminOnly, async (req, res) => {
  await Promotion.findByIdAndDelete(req.params.id);
  res.json({ ok: true });
});

// Reorder
router.post('/reorder', protect, adminOnly, async (req, res) => {
  const { order } = req.body; // [{ id, order }]
  if (!Array.isArray(order)) return res.status(400).json({ message: 'order array required' });
  await Promise.all(order.map(({ id, order: o }) => Promotion.findByIdAndUpdate(id, { order: o })));
  res.json({ ok: true });
});

// Reseed defaults
router.post('/reseed', protect, adminOnly, async (req, res) => {
  const existing = await Promotion.countDocuments({ isDeleted: false });
  if (existing > 0) return res.json({ ok: true, seeded: 0 });
  const { DEFAULT_PROMOTIONS } = require('../seedDefaults');
  await Promotion.insertMany(DEFAULT_PROMOTIONS.map((p, i) => ({ ...p, order: i })));
  res.json({ ok: true, seeded: DEFAULT_PROMOTIONS.length });
});

module.exports = router;