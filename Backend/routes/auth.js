const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { protect } = require('../middleware/auth');

const sign = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });

const safe = (u) => ({
  _id: u._id,
  name: u.name,
  email: u.email,
  phone: u.phone,
  role: u.role,
  plan: u.plan,
  status: u.status,
  rejectionReason: u.rejectionReason,
  bio: u.bio,
  avatar: u.avatar,
  nationalIdUrl: u.nationalIdUrl,
  webauthnEnabled: u.webauthnEnabled,
  approvalNote: u.approvalNote,
  reminderText: u.reminderText,
  reminderSentAt: u.reminderSentAt,
  suspensionUntil: u.suspensionUntil,
  suspensionReason: u.suspensionReason,
  verificationLive: u.verificationLive,
  verificationStartedAt: u.verificationStartedAt,
  liveSnapshotUrl: u.liveSnapshotUrl,
  verificationApproved: u.verificationApproved,
  verificationApprovedAt: u.verificationApprovedAt,
  verificationEvidence: u.verificationEvidence,
});

// â”€â”€â”€ SIGNUP â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
router.post('/signup', async (req, res) => {
  try {
    const { name, email, phone, password } = req.body;
    if (!name || !email || !phone || !password) {
      return res.status(400).json({ message: 'All fields required' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password too short' });
    }
    if (await User.findOne({ email })) {
      return res.status(409).json({ message: 'Email already registered' });
    }

    const hash = await bcrypt.hash(password, 10);
    

    // 🚨 SECURITY FIX: Only specific emails can be Admin
    const ADMIN_EMAILS = ['jemse123@gmail.com']; // REPLACE THIS WITH YOUR REAL ADMIN EMAIL
    const isAdmin = ADMIN_EMAILS.includes(email.toLowerCase());

    const user = await User.create({
      name, email, phone, password: hash,
      role: isAdmin ? 'admin' : 'user',
      plan: isAdmin ? 'premium' : 'free',
      status: isAdmin ? 'approved' : 'pending',
    });

    res.status(201).json({ token: sign(user._id), user: safe(user) });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// â”€â”€â”€ LOGIN â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(401).json({ message: 'Invalid credentials' });
    if (!(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Only block truly locked accounts â€” pending users must be able to log in
    // so they can reach /pending and see the upload form + waiting screen.
    if (user.status === 'blocked') {
      return res.status(403).json({ message: 'Your account has been blocked.' });
    }
    

    res.json({ token: sign(user._id), user: safe(user) });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// â”€â”€â”€ GET ME â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
router.get('/me', protect, (req, res) => {
  res.json(safe(req.user));
});

// â”€â”€â”€ UPDATE PROFILE â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
router.patch('/me', protect, async (req, res) => {
  try {
    const { name, bio, avatar, nationalIdUrl, phone, verificationEvidence, verificationLive, verificationStartedAt, liveSnapshotUrl } = req.body;
    const u = await User.findById(req.user._id);
    if (!u) return res.status(404).json({ message: 'User not found' });

    if (name !== undefined) u.name = name;
    if (bio !== undefined) u.bio = bio;
    if (avatar !== undefined) u.avatar = avatar;
        if (nationalIdUrl !== undefined) {
      u.nationalIdUrl = nationalIdUrl;
      if (u.status === 'rejected') {
        u.status = 'pending';
        u.rejectionReason = ''; // Clear old reason
      }
    }
    if (verificationEvidence !== undefined) u.verificationEvidence = verificationEvidence;
    if (verificationLive !== undefined) u.verificationLive = verificationLive;
    if (verificationStartedAt !== undefined) u.verificationStartedAt = verificationStartedAt;
    if (liveSnapshotUrl !== undefined) u.liveSnapshotUrl = liveSnapshotUrl;
    if (phone !== undefined) u.phone = phone;
    if (u.phone === undefined || u.phone === null) u.phone = '';

    await u.save();
    res.json(safe(u));
  } catch (e) {
    console.error('PATCH /me error:', e.message);
    res.status(400).json({ message: e.message });
  }
});

// â”€â”€â”€ UPGRADE (demo) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
router.post('/upgrade', protect, async (req, res) => {
  const u = await User.findById(req.user._id);
  u.plan = 'premium';
  await u.save();
  res.json(safe(u));
});

// â”€â”€â”€ PUBLIC OWNER (for guests to see site creator) â”€â”€â”€
router.get('/owner', async (req, res) => {
  try {
    const owner = await User.findOne({ role: 'admin' }).select('name avatar bio role plan');
    if (!owner) return res.status(404).json({ message: 'Owner not found' });
    res.json(owner);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

module.exports = router;


