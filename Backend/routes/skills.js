const router = require('express').Router();
const Skill = require('../models/Skill');
const { protect, premiumOnly } = require('../middleware/auth');

router.use(protect, premiumOnly);

router.get('/', async (req, res) => {
  res.json(await Skill.find({ owner: req.user._id }).sort({ category: 1, order: 1 }));
});

router.post('/', async (req, res) => {
  try {
    const { name, level, category, color, imageUrl, notes } = req.body;
    if (!name) return res.status(400).json({ message: 'Name required' });
    const s = await Skill.create({
      owner: req.user._id, name, color: color || '#7c5cff',
      imageUrl: imageUrl || '',
      level: Math.max(0, Math.min(100, Number(level) || 0)),
      category: category || 'General', notes,
    });
    res.status(201).json(s);
  } catch (e) { res.status(400).json({ message: e.message }); }
});

router.patch('/:id', async (req, res) => {
  const s = await Skill.findOne({ _id: req.params.id, owner: req.user._id });
  if (!s) return res.status(404).json({ message: 'Not found' });
  const { name, level, category, color, imageUrl, notes } = req.body;
  if (name !== undefined) s.name = name;
  if (level !== undefined) s.level = Math.max(0, Math.min(100, Number(level)));
  if (category !== undefined) s.category = category;
  if (color !== undefined) s.color = color;
  if (imageUrl !== undefined) s.imageUrl = imageUrl;
  if (notes !== undefined) s.notes = notes;
  await s.save();
  res.json(s);
});

router.delete('/:id', async (req, res) => {
  const s = await Skill.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
  if (!s) return res.status(404).json({ message: 'Not found' });
  res.json({ ok: true });
});

module.exports = router;