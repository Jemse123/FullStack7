const router = require('express').Router();
const User = require('../models/User');
const Emergency = require('../models/Emergency');
const { protect, adminOnly } = require('../middleware/auth');

const { state, log } = require('../lib/systemState');

// ---- metrics ----
router.get('/metrics', protect, adminOnly, async (_, res) => {
  const [users, alerts, blocked, newAlerts, critical] = await Promise.all([
    User.countDocuments(),
    Emergency.countDocuments(),
    User.countDocuments({ blocked: true }),
    Emergency.countDocuments({ status: 'new' }),
    Emergency.countDocuments({ severity: 'critical', status: { $ne: 'resolved' } }),
  ]);

  // threat level: 0-100 derived from unread alerts + critical weight
  const threat = Math.min(100, newAlerts * 8 + critical * 20 + blocked * 2);

  const mem = process.memoryUsage();
  res.json({
    users, alerts, blocked, newAlerts, critical,
    threat,
    lockdown: state.lockdown,
    lockdownReason: state.lockdownReason,
    uptime: Math.floor((Date.now() - state.startedAt) / 1000),
    processUptime: Math.floor(process.uptime()),
    memory: { rss: mem.rss, heapUsed: mem.heapUsed, heapTotal: mem.heapTotal },
    node: process.version,
  });
});

// ---- activity log ----
router.get('/activity', protect, adminOnly, (_, res) => {
  res.json(state.activity.slice(0, 100));
});

// ---- broadcast to every user ----
router.post('/broadcast', protect, adminOnly, (req, res) => {
  const { title, body, level } = req.body || {};
  if (!title || !String(title).trim()) return res.status(400).json({ message: 'Title required' });
  const ALLOWED = ['info', 'warn', 'critical'];
  const b = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    title: String(title).slice(0, 120),
    body: String(body || '').slice(0, 1000),
    level: ALLOWED.includes(level) ? level : 'info',
    sentAt: new Date(),
    by: req.user.name || 'admin',
  };
  state.broadcasts.unshift(b);
  if (state.broadcasts.length > 20) state.broadcasts.length = 20;
  log('broadcast', `${b.by} broadcast: ${b.title}`);
  res.json(b);
});

// ---- clients poll for pending broadcasts ----
router.get('/broadcast/pending', (req, res, next) => { req._bypassLockdown = true; next(); }, protect, (req, res) => {
  const since = Number(req.query.since || 0);
  const pending = state.broadcasts.filter(b => new Date(b.sentAt).getTime() > since);
  res.json({ broadcasts: pending, now: Date.now() });
});

router.get('/broadcast/history', protect, adminOnly, (_, res) => {
  res.json(state.broadcasts);
});

// ---- lockdown toggle ----
router.post('/lockdown', protect, adminOnly, (req, res) => {
  const { enabled, reason } = req.body || {};
  state.lockdown = !!enabled;
  state.lockdownReason = state.lockdown ? String(reason || '').slice(0, 200) : '';
  log('lockdown', state.lockdown ? `LOCKDOWN: ${state.lockdownReason || 'no reason given'}` : 'lockdown lifted');
  res.json({ lockdown: state.lockdown, reason: state.lockdownReason });
});

// ---- public lockdown check ----
router.get('/lockdown', (_, res) => {
  res.json({ lockdown: state.lockdown, reason: state.lockdownReason });
});

module.exports = router;