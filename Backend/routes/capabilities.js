const router = require('express').Router();
const jwt = require('jsonwebtoken');
const Capability = require('../models/Capability');
const User = require('../models/User');
const { protect, adminOnly } = require('../middleware/auth');
const { DEFAULT_CAPABILITIES } = require('../seedDefaults');

// GET — admin sees all, others only public, none deleted
router.get('/', async (req, res) => {
  let isAdmin = false;
  try {
    const h = req.headers.authorization || '';
    const token = h.startsWith('Bearer ') ? h.slice(7) : null;
    if (token) {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const u = await User.findById(decoded.id);
      if (u?.role === 'admin') isAdmin = true;
    }
  } catch { /* ignore */ }

  const q = isAdmin
    ? { isActive: true, isDeleted: false }
    : { isActive: true, isDeleted: false, isPublic: true };
  const list = await Capability.find(q).sort({ order: 1, createdAt: 1 });
  res.json(list);
});

// Trash list
router.get('/trash', protect, adminOnly, async (_, res) => {
  res.json(await Capability.find({ isDeleted: true }).sort({ deletedAt: -1 }));
});

// IDEMPOTENT RESEED: upserts each default by title (never throws duplicate)
router.post('/reseed', protect, adminOnly, async (_, res) => {
  try {
    const ops = DEFAULT_CAPABILITIES.map((c, i) => ({
      updateOne: {
        filter: { title: c.title },
        update: { $setOnInsert: { ...c, order: i, isPublic: true, isSeeded: true, isActive: true, isDeleted: false } },
        upsert: true,
      },
    }));
    const result = await Capability.bulkWrite(ops, { ordered: false });
    res.json({ ok: true, upserted: result.upsertedCount, matched: result.matchedCount });
  } catch (e) {
    console.error('reseed error:', e.message);
    res.status(500).json({ message: e.message });
  }
});

// Create
router.post('/', protect, adminOnly, async (req, res) => {
  try {
    const { title, iconName, gradient, textColor, glowColor, items, isPublic } = req.body;
    if (!title || !gradient) return res.status(400).json({ message: 'title and gradient required' });
    const count = await Capability.countDocuments({ isDeleted: false });
    const c = await Capability.create({
      title, iconName, gradient,
      textColor: textColor || 'text-cyan-400',
      glowColor: glowColor || 'rgba(34,211,238,0.8)',
      items: items || [], order: count,
      isPublic: isPublic === true, isSeeded: false,
    });
    res.status(201).json(c);
  } catch (e) {
    if (e.code === 11000) return res.status(409).json({ message: 'Title already exists' });
    res.status(400).json({ message: e.message });
  }
});

// Update
router.patch('/:id', protect, adminOnly, async (req, res) => {
  const c = await Capability.findByIdAndUpdate(req.params.id, req.body, { new: true });
  res.json(c);
});

// Soft delete
router.delete('/:id', protect, adminOnly, async (req, res) => {
  await Capability.findByIdAndUpdate(req.params.id, { isDeleted: true, deletedAt: new Date() });
  res.json({ ok: true });
});

// Restore
router.post('/:id/restore', protect, adminOnly, async (req, res) => {
  const c = await Capability.findByIdAndUpdate(req.params.id, { isDeleted: false, deletedAt: null }, { new: true });
  if (!c) return res.status(404).json({ message: 'Not found' });
  res.json(c);
});

// Purge
router.delete('/:id/purge', protect, adminOnly, async (req, res) => {
  await Capability.findByIdAndDelete(req.params.id);
  res.json({ ok: true });
});

// Remove component
router.delete('/:id/components/:name', protect, adminOnly, async (req, res) => {
  const cap = await Capability.findById(req.params.id);
  if (!cap) return res.status(404).json({ message: 'Not found' });
  cap.items = cap.items.filter(i => i !== req.params.name);
  await cap.save();
  res.json(cap);
});

module.exports = router;