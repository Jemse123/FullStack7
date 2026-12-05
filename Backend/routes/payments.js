const router = require('express').Router();
const Payment = require('../models/Payment');
const User = require('../models/User');
const { protect } = require('../middleware/auth');

// Get current user's payments
router.get('/', protect, async (req, res) => {
  try {
    const payments = await Payment.find({ user: req.user._id }).sort('-createdAt');
    res.json(payments);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// Submit a new payment (Works for both PayPal and manual)
router.post('/', protect, async (req, res) => {
  try {
    const { method, amount, screenshotUrl } = req.body;
    
    // Create the payment record
    const payment = await Payment.create({ 
      user: req.user._id, 
      method, 
      amount, 
      screenshotUrl,
      status: 'pending'
    });

    res.status(201).json(payment);
  } catch (e) { 
    console.error("Payment error:", e.message);
    res.status(400).json({ message: e.message }); 
  }
});

// ─── ADMIN ROUTES ───────────────────────────────────────────
// Approve a payment
router.patch('/admin/approve/:id', protect, async (req, res) => {
  try {
    if (req.user.role !== 'admin') return res.status(403).json({ message: 'Admin only' });
    const payment = await Payment.findById(req.params.id);
    if (!payment) return res.status(404).json({ message: 'Payment not found' });
    
    payment.status = 'approved';
    await payment.save();

    // Upgrade the user to premium
    await User.findByIdAndUpdate(payment.user, { plan: 'premium' });
    res.json(payment);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// Reject a payment
router.patch('/admin/reject/:id', protect, async (req, res) => {
  try {
    if (req.user.role !== 'admin') return res.status(403).json({ message: 'Admin only' });
    const payment = await Payment.findById(req.params.id);
    if (!payment) return res.status(404).json({ message: 'Payment not found' });
    
    payment.status = 'rejected';
    await payment.save();
    res.json(payment);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

module.exports = router;
