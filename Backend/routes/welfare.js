const router = require('express').Router();
const User = require('../models/User');
const Emergency = require('../models/Emergency');
const { protect, adminOnly } = require('../middleware/auth');

const store = new Map();
const COOLDOWN_MS = 30 * 1000;  // 5 min between requests per user
const AUTO_EXPIRE_MS = 10 * 60 * 1000; // unanswered requests expire after 10 min

function bucket(userId) {
  const k = String(userId);
  if (!store.has(k)) store.set(k, { current: null, history: [], lastSentAt: 0 });
  return store.get(k);
}
function autoExpire(b) {
  if (b.current && Date.now() - new Date(b.current.sentAt).getTime() > AUTO_EXPIRE_MS) {
    b.history.unshift({ type: 'expired', ...b.current, respondedAt: new Date() });
    b.current = null;
  }
}

// Admin: send one check-in
router.post('/request/:userId', protect, adminOnly, async (req, res) => {
  const user = await User.findById(req.params.userId).select('name email');
  if (!user) return res.status(404).json({ message: 'User not found' });

  const b = bucket(req.params.userId);
  autoExpire(b);

  if (b.current) {
    return res.status(429).json({
      message: 'A check-in is already pending for this user.',
      pending: b.current, cooldownMs: 0,
    });
  }
  const sinceLast = Date.now() - b.lastSentAt;
  if (sinceLast < COOLDOWN_MS) {
    return res.status(429).json({
      message: `Cooldown: ${Math.ceil((COOLDOWN_MS - sinceLast) / 1000)}s remaining.`,
      cooldownMs: COOLDOWN_MS - sinceLast,
    });
  }

  const { title = 'Are you safe?', body = 'Please confirm by allowing a quick check.' } = req.body || {};
  const request = {
    id: Date.now().toString(36),
    title: String(title).slice(0, 120),
    body: String(body).slice(0, 500),
    requestedBy: req.user.name || 'Admin',
    sentAt: new Date(),
  };
  b.current = request;
  b.lastSentAt = Date.now();
  b.history.unshift({ type: 'sent', ...request });
  if (b.history.length > 50) b.history.length = 50;

  res.json({ ok: true, request });
});

// Admin: status + history for a user
router.get('/status/:userId', protect, adminOnly, (req, res) => {
  const b = bucket(req.params.userId);
  autoExpire(b);
  const sinceLast = Date.now() - b.lastSentAt;
  res.json({
    pending: b.current,
    history: b.history,
    cooldownMs:      Math.max(0, COOLDOWN_MS - sinceLast),
    cooldownTotalMs: COOLDOWN_MS,
  });
});

// User: poll
router.get('/pending', protect, (req, res) => {
  const b = bucket(req.user._id);
  autoExpire(b);
  res.json({ request: b.current });
});

// User: dismiss
router.post('/dismiss', protect, (req, res) => {
  const b = bucket(req.user._id);
  if (b.current) {
    b.history.unshift({ type: 'dismissed', ...b.current, respondedAt: new Date() });
    b.current = null;
  }
  res.json({ ok: true });
});

// User: submit
router.post('/submit', protect, async (req, res) => {
  try {
    const { snapshotUrl, location, note } = req.body || {};
    if (!snapshotUrl) return res.status(400).json({ message: 'snapshotUrl required' });

    const b = bucket(req.user._id);
    const alert = await Emergency.create({
      user: req.user._id,
      type: 'alert',
      reason: note || 'Welfare check — user consented',
      severity: 'low',
      status: 'acknowledged',
      evidence: {
        snapshots: [{ url: snapshotUrl, timestamp: new Date(), label: 'Welfare check' }],
        location: location || null,
        timeline: [
          { action: 'welfare_check_requested', timestamp: b.current?.sentAt || new Date() },
          { action: 'welfare_check_captured',  timestamp: new Date() },
        ],
      },
    });
    if (b.current) {
      b.history.unshift({ type: 'allowed', ...b.current, respondedAt: new Date(), alertId: alert._id });
    }
    b.current = null;
    res.status(201).json(alert);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});

module.exports = router;