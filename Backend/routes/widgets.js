const router = require('express').Router();
const jwt = require('jsonwebtoken');
const Widget = require('../models/Widget');
const User = require('../models/User');
const { protect, adminOnly } = require('../middleware/auth');

// Public: get widgets for a zone, filtered by viewer role
router.get('/zone/:zone', async (req, res) => {
  let role = 'guest';
  try {
    const h = req.headers.authorization || '';
    const token = h.startsWith('Bearer ') ? h.slice(7) : null;
    if (token) {
      const d = jwt.verify(token, process.env.JWT_SECRET);
      const u = await User.findById(d.id);
      if (u) {
        if (u.role === 'admin') role = 'admin';
        else if (u.plan === 'premium') role = 'premium';
        else role = 'user';
      }
    }
  } catch { /* ignore */ }

  const allowed = { guest: ['guest'], user: ['guest','user'], premium: ['guest','user','premium'], admin: ['guest','user','premium','admin'] }[role];
  const widgets = await Widget.find({ zone: req.params.zone, isActive: true, minRole: { $in: allowed } }).sort({ order: 1 });
  res.json(widgets);
});

// Admin: all widgets (any zone)
router.get('/', protect, adminOnly, async (_, res) => {
  res.json(await Widget.find().sort({ zone: 1, order: 1 }));
});

// Create
router.post('/', protect, adminOnly, async (req, res) => {
  try {
    const { zone, type, title, config, minRole } = req.body;
    if (!zone || !type) return res.status(400).json({ message: 'zone and type required' });
    const count = await Widget.countDocuments({ zone });
    const w = await Widget.create({ zone, type, title: title || '', config: config || {}, minRole: minRole || 'guest', order: count });
    res.status(201).json(w);
  } catch (e) { res.status(400).json({ message: e.message }); }
});

// Update
router.patch('/:id', protect, adminOnly, async (req, res) => {
  const w = await Widget.findByIdAndUpdate(req.params.id, req.body, { new: true });
  res.json(w);
});

// Delete
router.delete('/:id', protect, adminOnly, async (req, res) => {
  await Widget.findByIdAndDelete(req.params.id);
  res.json({ ok: true });
});

// Reorder within zone
router.post('/reorder', protect, adminOnly, async (req, res) => {
  const { order } = req.body;
  if (!Array.isArray(order)) return res.status(400).json({ message: 'order array required' });
  await Promise.all(order.map(({ id, order: o }) => Widget.findByIdAndUpdate(id, { order: o })));
  res.json({ ok: true });
});

module.exports = router;