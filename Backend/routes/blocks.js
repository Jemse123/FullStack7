const router = require('express').Router();
const jwt = require('jsonwebtoken');
const Block = require('../models/Block');
const User = require('../models/User');
const { protect } = require('../middleware/auth');

// ──────────────────────────────────────────────────
// HELPER: which visibility values can this viewer see?
// ──────────────────────────────────────────────────
async function getViewerScope(req) {
  let user = null;
  try {
    const h = req.headers.authorization || '';
    const token = h.startsWith('Bearer ') ? h.slice(7) : null;
    if (token) {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      user = await User.findById(decoded.id).select('-password');
    }
  } catch { /* ignore */ }

  if (!user) return { user: null, canSeePremium: false, allowedVisibilities: ['public'] };
  if (user.role === 'admin') return { user, canSeePremium: true, allowedVisibilities: ['public','premium','private'] };
  if (user.plan === 'premium') return { user, canSeePremium: true, allowedVisibilities: ['public','premium'] };
  return { user, canSeePremium: false, allowedVisibilities: ['public'] };
}

// ──────────────────────────────────────────────────
// GET /api/blocks/public/home — Home feed, visibility filtered
// Optional query: capability=..., component=...
// ──────────────────────────────────────────────────
router.get('/public/home', async (req, res) => {
  const { capability, component } = req.query;
  const { allowedVisibilities } = await getViewerScope(req);

  const q = {
    project: null,
    isPublic: true,
    visibility: { $in: allowedVisibilities },
  };
  if (capability) q.capability = capability;
  if (component) q.component = component;

  const blocks = await Block.find(q)
    .sort({ createdAt: -1 })
    .limit(80)
    .populate('owner', 'name avatar');
  res.json(blocks);
});

// ──────────────────────────────────────────────────
// GET /api/blocks/by-component — for a specific component
// ──────────────────────────────────────────────────
router.get('/by-component', async (req, res) => {
  const { capability, component } = req.query;
  const { allowedVisibilities } = await getViewerScope(req);

  const q = { visibility: { $in: allowedVisibilities } };
  if (capability) q.capability = capability;
  if (component) q.component = component;

  const blocks = await Block.find(q).sort({ order: 1, createdAt: -1 }).populate('owner', 'name avatar');
  res.json(blocks);
});

// ──────────────────────────────────────────────────
// GET /api/blocks — owner's blocks
// ──────────────────────────────────────────────────
router.get('/', protect, async (req, res) => {
  const q = { owner: req.user._id };
  if (req.query.home === '1') q.project = null;
  if (req.query.project) q.project = req.query.project;
  if (req.query.capability) q.capability = req.query.capability;
  if (req.query.component) q.component = req.query.component;
  const blocks = await Block.find(q).sort({ order: 1, createdAt: -1 });
  res.json(blocks);
});

// ──────────────────────────────────────────────────
// POST /api/blocks — single block
// ──────────────────────────────────────────────────
router.post('/', protect, async (req, res) => {
  try {
    const {
      type, title, content, chartConfig, fileUrl, fileMeta,
      project, capability, component, visibility, groupId, isPublic, tags,
    } = req.body;
    if (!type) return res.status(400).json({ message: 'type required' });

    if (!project && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Only admins can post to the public home feed' });
    }

    const block = await Block.create({
      owner: req.user._id,
      type, title, content, chartConfig, fileUrl, fileMeta,
      project: project || null,
      capability: capability || '',
      component: component || '',
      visibility: visibility || 'public',
      groupId: groupId || '',
      tags: tags || [],
      isPublic: visibility === 'public',
    });
    res.status(201).json(block);
  } catch (e) { res.status(400).json({ message: e.message }); }
});

// ──────────────────────────────────────────────────
// POST /api/blocks/batch — multiple blocks with one groupId
// ──────────────────────────────────────────────────
router.post('/batch', protect, async (req, res) => {
  try {
    const {
      blocks, project, capability, component, visibility, title, tags,
    } = req.body;

    if (!Array.isArray(blocks) || blocks.length === 0) {
      return res.status(400).json({ message: 'blocks array required' });
    }

    if (!project && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Only admins can post to public feed' });
    }

    const groupId = `grp_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

    const docs = blocks.map((b, i) => ({
      owner: req.user._id,
      type: b.type,
      title: b.title || title || '',
      content: b.content,
      chartConfig: b.chartConfig,
      fileUrl: b.fileUrl,
      fileMeta: b.fileMeta,
      project: project || null,
      capability: capability || '',
      component: component || '',
      visibility: visibility || 'public',
      groupId,
      tags: tags || [],
      isPublic: visibility === 'public',
      order: i,
    }));

    const created = await Block.insertMany(docs);
    res.status(201).json({ groupId, blocks: created });
  } catch (e) { res.status(400).json({ message: e.message }); }
});

// ──────────────────────────────────────────────────
// DELETE
// ──────────────────────────────────────────────────
router.delete('/:id', protect, async (req, res) => {
  const b = await Block.findById(req.params.id);
  if (!b) return res.status(404).json({ message: 'Not found' });
  const own = String(b.owner) === String(req.user._id);
  if (!own && req.user.role !== 'admin') return res.status(403).json({ message: 'Forbidden' });
  await b.deleteOne();
  res.json({ ok: true });
});

module.exports = router;