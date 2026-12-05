const router = require('express').Router();
const User = require('../models/User');
const Block = require('../models/Block');
const Project = require('../models/Project');
const Skill = require('../models/Skill');
const Payment = require('../models/Payment');
const Capability = require('../models/Capability');
const Promotion = require('../models/Promotion');
const SidebarLink = require('../models/SidebarLink');
const Showcase = require('../models/Showcase');
const Emergency = require('../models/Emergency');
const { protect, adminOnly } = require('../middleware/auth');

router.get('/', protect, adminOnly, async (_, res) => {
  const [
    users, premiumUsers, pendingUsers, blockedUsers,
    blocks, projects, skills, payments, pendingPayments,
    capabilities, promotions, sidebarLinks, showcases,
    emergencies, newEmergencies, criticalEmergencies,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ plan: 'premium' }),
    User.countDocuments({ status: 'pending' }),
    User.countDocuments({ status: 'blocked' }),
    Block.countDocuments(),
    Project.countDocuments({ isDeleted: false }),
    Skill.countDocuments(),
    Payment.countDocuments(),
    Payment.countDocuments({ status: 'pending' }),
    Capability.countDocuments({ isDeleted: false }),
    Promotion.countDocuments({ isDeleted: false }),
    SidebarLink.countDocuments(),
    Showcase.countDocuments(),
    Emergency.countDocuments(),
    Emergency.countDocuments({ status: 'new' }),
    Emergency.countDocuments({ severity: 'critical' }),
  ]);

  res.json({
    users, premiumUsers, pendingUsers, blockedUsers,
    blocks, projects, skills, payments, pendingPayments,
    capabilities, promotions, sidebarLinks, showcases,
    emergencies, newEmergencies, criticalEmergencies,
    uptime: Math.floor(process.uptime()),
    memory: Math.round(process.memoryUsage().rss / 1024 / 1024),
  });
});

module.exports = router;