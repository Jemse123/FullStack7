const router = require('express').Router();
const PremiumConfig = require('../models/PremiumConfig');
const { protect, adminOnly } = require('../middleware/auth');

router.get('/', async (req, res) => {
  try {
    let config = await PremiumConfig.findOne();
    if (!config) {
      config = await PremiumConfig.create({
        methods: [
          { id: 'cbe', name: 'CBE', category: 'local', amount: 500, currency: 'ETB', accountName: 'Shemsedin Abdella Adem', accountNumber: '1000644834844', link: 'https://apps.cbe.com.et/mobile-app.html', note: 'Transfer to this CBE account number.' },
          { id: 'telebirr', name: 'Telebirr', category: 'local', amount: 500, currency: 'ETB', accountName: 'Shemsedin Abdella Adem', accountNumber: '0916464142', link: 'https://telebirr.ethiotelecom.et', note: 'Send via Telebirr to this phone number.' },
          { id: 'payoneer', name: 'Payoneer', category: 'international', amount: 10, currency: 'USD', accountName: 'Shemsedin Abdella Adem', accountNumber: 'jemilisreal42@gmail.com', link: 'https://payoneer.com', note: 'Send via Payoneer to this email address.' }
        ]
      });
    }
    res.json(config);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.patch('/', protect, adminOnly, async (req, res) => {
  try {
    let config = await PremiumConfig.findOne();
    if (!config) config = new PremiumConfig();
    if (req.body.instructions !== undefined) config.instructions = req.body.instructions;
    if (req.body.methods !== undefined) config.methods = req.body.methods;
    await config.save();
    res.json(config);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

module.exports = router;
