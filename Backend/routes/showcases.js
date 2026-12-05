const router = require('express').Router();
const Showcase = require('../models/Showcase');
const { protect, adminOnly } = require('../middleware/auth');

// Public can view
router.get('/', async (_, res) => {
  res.json(await Showcase.find().sort({ createdAt: -1 }));
});

// Only Admin can add/delete
router.post('/', protect, adminOnly, async (req, res) => {
  try {
    const { title, url, type } = req.body;
    if (!title || !url) return res.status(400).json({ message: 'Title and URL required' });
    const item = await Showcase.create({ title, url, type });
    res.status(201).json(item);
  } catch (e) { res.status(400).json({ message: e.message }); }
});

router.delete('/:id', protect, adminOnly, async (req, res) => {
  await Showcase.findByIdAndDelete(req.params.id);
  res.json({ ok: true });
});

module.exports = router;