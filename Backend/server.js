const dns = require('node:dns');
dns.setServers(['8.8.8.8', '8.8.4.4']);

require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');

// â”€â”€â”€ Routes â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const authRoutes       = require('./routes/auth');
const projectRoutes    = require('./routes/projects');
const blockRoutes      = require('./routes/blocks');
const skillRoutes      = require('./routes/skills');
const uploadRoutes     = require('./routes/uploads');
const adminRoutes      = require('./routes/admin');
const paymentRoutes    = require('./routes/payments');
const showcaseRoutes   = require('./routes/showcases');
const capabilityRoutes = require('./routes/capabilities');
const webauthnRoutes   = require('./routes/webauthn');
const promotionRoutes  = require('./routes/promotions');
const sidebarRoutes    = require('./routes/sidebar');
const aiRoutes         = require('./routes/ai');
const emergencyRoutes  = require('./routes/emergency');
const masterStatsRoutes = require('./routes/masterstats');
const widgetRoutes = require('./routes/widgets');

const app = express();
app.use(cors({ 
  origin: [process.env.CLIENT_ORIGIN, process.env.CLIENT_URL, 'http://localhost:5173'].filter(Boolean),
  credentials: true
}));
app.use(express.json({ limit: '50mb' }));
app.use(morgan('dev'));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.get('/api/health', (_, res) => res.json({ ok: true }));

app.use('/api/auth', authRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/blocks', blockRoutes);
app.use('/api/skills', skillRoutes);
app.use('/api/uploads', uploadRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/showcases', showcaseRoutes);
app.use('/api/capabilities', capabilityRoutes);
app.use('/api/webauthn', webauthnRoutes);
app.use('/api/promotions', promotionRoutes);
app.use('/api/sidebar', sidebarRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/emergency', emergencyRoutes);
app.use('/api/masterstats', masterStatsRoutes);
app.use('/api/widgets', widgetRoutes);

app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ message: err.message || 'Server error' });
});

const PORT = process.env.PORT || 5000;

// â”€â”€â”€ Connect + Auto-seed â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 30000, connectTimeoutMS: 30000 })
  .then(async () => {
    console.log('Mongo connected successfully!');

    const Capability = require('./models/Capability');
    const Promotion = require('./models/Promotion');
    const SidebarLink = require('./models/SidebarLink');
    const { DEFAULT_CAPABILITIES, DEFAULT_PROMOTIONS, DEFAULT_SIDEBAR } = require('./seedDefaults');

    // Seed capabilities
    try {
      const capCount = await Capability.countDocuments();
      if (capCount === 0 && DEFAULT_CAPABILITIES) {
        await Capability.insertMany(
          DEFAULT_CAPABILITIES.map((c, i) => ({ ...c, order: i, isPublic: true, isSeeded: true }))
        );
        console.log('âœ… Auto-seeded capabilities');
      }
    } catch (e) { console.error('Capability seed error:', e.message); }

    // Seed promotions
    try {
      const promoCount = await Promotion.countDocuments();
      if (promoCount === 0 && DEFAULT_PROMOTIONS) {
        await Promotion.insertMany(
          DEFAULT_PROMOTIONS.map((p, i) => ({ ...p, order: i }))
        );
        console.log('âœ… Auto-seeded promotions');
      }
    } catch (e) { console.error('Promotion seed error:', e.message); }

    // Seed sidebar
    try {
      const sideCount = await SidebarLink.countDocuments();
      if (sideCount === 0 && DEFAULT_SIDEBAR) {
        await SidebarLink.insertMany(
          DEFAULT_SIDEBAR.map((s, i) => ({ ...s, order: i }))
        );
        console.log('âœ… Auto-seeded sidebar');
      }
    } catch (e) { console.error('Sidebar seed error:', e.message); }

    app.use('/api/site-control', require('./routes/siteControl'));
app.use('/api/presence', require('./routes/presence'));

app.use('/api/sociallinks', require('./routes/sociallinks'));
app.use('/api/premium-config', require('./routes/premiumConfig'));

app.listen(PORT, () => console.log('Server running on http://localhost:' + PORT));
  })
  .catch(err => {
    console.error('MONGO ERROR:', err.message);
    process.exit(1);
  });
