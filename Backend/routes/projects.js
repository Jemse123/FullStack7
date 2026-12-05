const router = require('express').Router();
const Project = require('../models/Project');
const Block = require('../models/Block');
const { protect, premiumOnly } = require('../middleware/auth');

router.use(protect, premiumOnly);

// Active projects
router.get('/', async (req, res) => {
  const list = await Project.find({ owner: req.user._id, isDeleted: false }).sort({ createdAt: -1 });
  res.json(list);
});

// Trash: deleted projects
router.get('/trash', async (req, res) => {
  const list = await Project.find({ owner: req.user._id, isDeleted: true }).sort({ deletedAt: -1 });
  res.json(list);
});

router.post('/', async (req, res) => {
  try {
    const { title, description, cover, tags } = req.body;
    if (!title) return res.status(400).json({ message: 'Title required' });
    const p = await Project.create({
      owner: req.user._id, title, description, cover,
      tags: Array.isArray(tags) ? tags : [],
    });
    res.status(201).json(p);
  } catch (e) { res.status(400).json({ message: e.message }); }
});

router.get('/:id', async (req, res) => {
  const p = await Project.findOne({ _id: req.params.id, owner: req.user._id });
  if (!p) return res.status(404).json({ message: 'Project not found' });
  res.json(p);
});

router.patch('/:id', async (req, res) => {
  const p = await Project.findOneAndUpdate(
    { _id: req.params.id, owner: req.user._id },
    req.body, { new: true }
  );
  if (!p) return res.status(404).json({ message: 'Project not found' });
  res.json(p);
});

// SOFT delete project (keeps blocks)
router.delete('/:id', async (req, res) => {
  const p = await Project.findOneAndUpdate(
    { _id: req.params.id, owner: req.user._id },
    { isDeleted: true, deletedAt: new Date() },
    { new: true }
  );
  if (!p) return res.status(404).json({ message: 'Project not found' });
  res.json({ ok: true, soft: true });
});

// Restore
router.post('/:id/restore', async (req, res) => {
  const p = await Project.findOneAndUpdate(
    { _id: req.params.id, owner: req.user._id },
    { isDeleted: false, deletedAt: null },
    { new: true }
  );
  if (!p) return res.status(404).json({ message: 'Project not found' });
  res.json(p);
});

// Permanent purge (deletes blocks too)
router.delete('/:id/purge', async (req, res) => {
  const p = await Project.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
  if (!p) return res.status(404).json({ message: 'Project not found' });
  await Block.deleteMany({ project: p._id });
  res.json({ ok: true, purged: true });
});

module.exports = router;