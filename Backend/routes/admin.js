const router = require('express').Router();
const User = require('../models/User');
const Block = require('../models/Block');
const Project = require('../models/Project');
const Payment = require('../models/Payment');
const { protect, adminOnly } = require('../middleware/auth');

router.use(protect, adminOnly);

// 👑 Admin is EXEMPT from all document checks
function checkDocs(user) {
  if (user.role === 'admin') {
    return { missing: [], complete: true, isExempt: true };
  }
  const missing = [];
  if (!user.nationalIdUrl) missing.push('National ID');
  if (!user.phone) missing.push('Phone number');
  if (!user.name || user.name.trim().length < 2) missing.push('Full name');
  if (!user.email) missing.push('Email');
  return { missing, complete: missing.length === 0, isExempt: false };
}

router.get('/stats', async (_, res) => {
  const [users, projects, blocks, premium, pendingUsers, pendingPayments] = await Promise.all([
    User.countDocuments(),
    Project.countDocuments({ isDeleted: false }),
    Block.countDocuments(),
    User.countDocuments({ plan: 'premium' }),
    User.countDocuments({ status: 'pending' }),
    Payment.countDocuments({ status: 'pending' }),
  ]);
  res.json({ users, projects, blocks, premium, pendingUsers, pendingPayments });
});

router.get('/users', async (_, res) => {
  const users = await User.find().select('-password').sort({ createdAt: -1 });
  const enriched = users.map(u => {
    const { missing, complete, isExempt } = checkDocs(u);
    const isAdminUser = u.role === 'admin';
    const suspended = !isAdminUser && u.suspensionUntil && new Date(u.suspensionUntil) > new Date();
    return {
      ...u.toObject(),
      missingDocs: missing,
      docsComplete: complete,
      isSuspended: suspended,
      isAdminExempt: isExempt,
    };
  });
  res.json(enriched);
});

router.patch('/users/:id/verification', async (req, res) => {
  try {
    const { approved } = req.body;
    const u = await User.findByIdAndUpdate(
      req.params.id,
      { verificationApproved: !!approved, verificationApprovedAt: approved ? new Date() : null },
      { new: true }
    ).select('-password');
    if (!u) return res.status(404).json({ message: 'User not found' });
    res.json(u);
  } catch (e) { res.status(400).json({ message: e.message }); }
});
router.patch('/users/:id/status', async (req, res) => {
  try {
    const { status, approvalNote } = req.body;
    if (!status) return res.status(400).json({ message: 'status required' });
    const update = { status };
    if (approvalNote !== undefined) update.approvalNote = approvalNote;
    if (status === 'approved') {
      update.reminderText = '';
      update.reminderSentAt = null;
    }
    const u = await User.findByIdAndUpdate(req.params.id, update, { new: true }).select('-password');
    if (!u) return res.status(404).json({ message: 'User not found' });
    res.json(u);
  } catch (e) { res.status(400).json({ message: e.message }); }
});

router.post('/users/:id/remind', async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || !text.trim()) return res.status(400).json({ message: 'Reminder text required' });
    const u = await User.findByIdAndUpdate(
      req.params.id,
      { reminderText: text.trim(), reminderSentAt: new Date() },
      { new: true }
    ).select('-password');
    res.json(u);
  } catch (e) { res.status(400).json({ message: e.message }); }
});

router.delete('/users/:id/reminder', async (req, res) => {
  await User.findByIdAndUpdate(req.params.id, { reminderText: '', reminderSentAt: null });
  res.json({ ok: true });
});

// 🚫 Suspension — admin cannot be suspended
router.patch('/users/:id/suspend', async (req, res) => {
  try {
    const target = await User.findById(req.params.id);
    if (!target) return res.status(404).json({ message: 'User not found' });
    if (target.role === 'admin') {
      return res.status(400).json({ message: 'Cannot suspend an administrator' });
    }
    const { hours, reason } = req.body;
    const hoursNum = Number(hours) || 24;
    const until = new Date(Date.now() + hoursNum * 60 * 60 * 1000);
    const u = await User.findByIdAndUpdate(
      req.params.id,
      {
        suspensionUntil: until,
        suspensionReason: reason || 'Suspended by admin',
        suspendedBy: req.user._id,
        suspendedAt: new Date(),
      },
      { new: true }
    ).select('-password');
    res.json(u);
  } catch (e) { res.status(400).json({ message: e.message }); }
});

router.patch('/users/:id/unsuspend', async (req, res) => {
  try {
    const u = await User.findByIdAndUpdate(
      req.params.id,
      { suspensionUntil: null, suspensionReason: '', suspendedBy: null, suspendedAt: null },
      { new: true }
    ).select('-password');
    res.json(u);
  } catch (e) { res.status(400).json({ message: e.message }); }
});

router.get('/payments', async (_, res) => {
  const payments = await Payment.find()
    .populate('user', 'name email phone avatar plan status')
    .sort({ createdAt: -1 });
  res.json(payments);
});

router.patch('/payments/:id/status', async (req, res) => {
  try {
    const { status, approvalNote } = req.body;
    const p = await Payment.findById(req.params.id);
    if (!p) return res.status(404).json({ message: 'Payment not found' });
    p.status = status;
    if (approvalNote !== undefined) p.approvalNote = approvalNote;
    await p.save();
    if (status === 'approved') {
      await User.findByIdAndUpdate(p.user, { plan: 'premium' });
    }
    res.json(p);
  } catch (e) { res.status(400).json({ message: e.message }); }
});

router.delete('/blocks/:id', async (req, res) => {
  await Block.findByIdAndDelete(req.params.id);
  res.json({ ok: true });
});

module.exports = router;