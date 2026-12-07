const router = require('express').Router();
const SiteSettings = require('../models/SiteSettings');
const { protect } = require('../middleware/auth');
const crypto = require('crypto');

// Helper to get or create settings
const getSettings = async () => {
  let settings = await SiteSettings.findOne();
  if (!settings) settings = await SiteSettings.create({});
  return settings;
};

// ─── PUBLIC: Check lockdown status ───
router.get('/status', async (req, res) => {
  try {
    const settings = await getSettings();
    const { passToken } = req.query;

    // If lockdown is OFF, everyone can enter
    if (!settings.lockdownMode) return res.json({ lockdown: false });

    // If lockdown is ON, check if they have a valid guest pass
    if (passToken) {
      const validPass = settings.guestPasses.find(
        p => p.token === passToken && new Date(p.expiresAt) > new Date()
      );
      if (validPass) return res.json({ lockdown: false, guest: true });
    }

    // Otherwise, lockdown is enforced
    res.json({ lockdown: true });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// ─── ADMIN: Toggle Lockdown ───
router.patch('/toggle-lockdown', protect, async (req, res) => {
  try {
    if (req.user.role !== 'admin') return res.status(403).json({ message: 'Admin only' });
    const settings = await getSettings();
    settings.lockdownMode = req.body.lockdown;
    await settings.save();
    res.json(settings);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// ─── ADMIN: Generate Guest Pass ───
router.post('/guest-pass', protect, async (req, res) => {
  try {
    if (req.user.role !== 'admin') return res.status(403).json({ message: 'Admin only' });
    const { email, hours } = req.body;
    
    const settings = await getSettings();
    const token = crypto.randomBytes(16).toString('hex');
    const expiresAt = new Date(Date.now() + hours * 60 * 60 * 1000);

    settings.guestPasses.push({ email, token, expiresAt });
    await settings.save();

    // Return the link to send to the guest
    const guestLink = `${process.env.CLIENT_ORIGIN}/?pass=${token}`;
    res.json({ guestLink, expiresAt });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

module.exports = router;
