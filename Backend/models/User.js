const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  // --- presence & moderation ---
  lastSeen:      { type: Date,   default: null },
  currentPage:   { type: String, default: '' },
  lastReferrer:  { type: String, default: '' },
  lastUtm:       { type: Object, default: {} },
  blocked:       { type: Boolean, default: false },
  blockedReason: { type: String, default: '' },
  device: {
    userAgent:   { type: String, default: '' },
    platform:    { type: String, default: '' },
    language:    { type: String, default: '' },
    timezone:    { type: String, default: '' },
    screen:      { type: String, default: '' },
    pixelRatio:  { type: Number, default: 1 },
    touchPoints: { type: Number, default: 0 },
    cores:       { type: Number, default: 0 },
    memory:      { type: String, default: '' },
    lastUpdated: { type: Date,   default: null },
  },
  name:     { type: String, required: true },
  email:    { type: String, required: true, unique: true, lowercase: true, index: true },
  password: { type: String, required: true },
  phone:    { type: String, default: '' },
  role:     { type: String, enum: ['user', 'admin'], default: 'user' },
  plan:     { type: String, enum: ['free', 'premium'], default: 'free' },
  status:   { type: String, enum: ['pending', 'approved', 'rejected', 'blocked'], default: 'pending' },
  nationalIdUrl: { type: String, default: '' },
  verificationEvidence: { type: Object, default: null },
  verificationLive: { type: Boolean, default: false },
  verificationStartedAt: { type: Date, default: null },
  liveSnapshotUrl: { type: String, default: '' },
  verificationApproved: { type: Boolean, default: false },
  verificationApprovedAt: { type: Date, default: null },
  bio:      { type: String, default: '' },
  avatar:   { type: String, default: '' },
  webauthnEnabled: { type: Boolean, default: false },

  // 🆕 Approval & communication
  approvalNote:   { type: String, default: '' },
  reminderText:   { type: String, default: '' },
  reminderSentAt: { type: Date, default: null },

  // 🆕 Suspension
  suspensionUntil:  { type: Date, default: null },
  suspensionReason: { type: String, default: '' },
  suspendedBy:      { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  suspendedAt:      { type: Date, default: null },
}, { timestamps: true });
module.exports = mongoose.model('User', schema);