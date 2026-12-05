const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { state: sysState } = require('../lib/systemState');

exports.protect = async (req, res, next) => {
  try {
    const h = req.headers.authorization || '';
    const token = h.startsWith('Bearer ') ? h.slice(7) : null;
    if (!token) return res.status(401).json({ message: 'Not authenticated' });
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');
    if (!user) return res.status(401).json({ message: 'User not found' });
        req.user = user;

    const isAdmin = user.role === 'admin';

    if (user.blocked && !isAdmin) {
      return res.status(403).json({
        message: 'Your account has been blocked. Contact support.',
        blocked: true,
        reason: user.blockedReason || '',
      });
    }

    if (!isAdmin && !req._bypassLockdown && sysState.lockdown) {
      return res.status(503).json({
        message: 'System is in lockdown mode.',
        lockdown: true,
        reason: sysState.lockdownReason || '',
      });
    }

    next();
  } catch {
    res.status(401).json({ message: 'Invalid or expired token' });
  }
};

exports.adminOnly = (req, res, next) => {
  if (req.user?.role !== 'admin') return res.status(403).json({ message: 'Admin only' });
  next();
};

exports.premiumOnly = (req, res, next) => {
  if (req.user?.role === 'admin') return next();
  if (req.user?.plan !== 'premium') return res.status(403).json({ message: 'Premium required' });
  next();
};
// Blocked users are denied every protected request.
const blockCheck = (req, res, next) => {
  if (req.user?.blocked) {
    return res.status(403).json({
      message: 'Your account has been blocked. Contact support.',
      blocked: true,
      reason: req.user.blockedReason || '',
    });
  }
  next();
};

module.exports.blockCheck = blockCheck;