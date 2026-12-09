const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  user:        { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
  type:        { type: String, enum: ['sos', 'auto_risk', 'alert', 'suspicious'], default: 'sos' },
  reason:      { type: String, default: '' },
  severity:    { type: String, enum: ['low', 'medium', 'high', 'critical'], default: 'high' },
  status:      { type: String, enum: ['new', 'acknowledged', 'resolved'], default: 'new' },
  adminNote:   { type: String, default: '' },
  resolvedBy:  { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  resolvedAt:  { type: Date, default: null },

  // ðŸŽ¯ EVIDENCE
  evidence: {
    snapshots:   [{ url: String, timestamp: Date, label: String }],
    audioFiles:  [{ url: String, duration: Number }],
    videoFile:   { url: String },
    screenFile:  { url: String },
    location:    { lat: Number, lng: Number, accuracy: Number, address: String, timestamp: Date },
    device:      { userAgent: String, platform: String, language: String, timezone: String, screen: String, pixelRatio: Number, touchPoints: Number, battery: String, cores: Number, memory: String },
    network:     { ip: String, isp: String, effectiveType: String, downlink: Number, rtt: Number, online: Boolean, vpnDetected: Boolean },
    fingerprint: { canvasHash: String, webglVendor: String, webglRenderer: String, fonts: Number },
    timeline:    [{ action: String, timestamp: Date }],
  },

  // ðŸ” ADMIN REVIEW
  reviewedAt:  { type: Date, default: null },
  reviewNotes: String,
  flagged:     { type: Boolean, default: false },
  tags:        [String],
}, { timestamps: true });
module.exports = mongoose.model('Emergency', schema);
