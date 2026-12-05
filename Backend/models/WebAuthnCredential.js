const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  user:         { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  credentialId: { type: String, required: true, unique: true, index: true },
  publicKey:    { type: String, required: true },
  counter:      { type: Number, default: 0 },
  transports:   [String],
  deviceType:   String,
  backedUp:     Boolean,
  deviceLabel:  { type: String, default: 'Unknown device' },
}, { timestamps: true });
module.exports = mongoose.model('WebAuthnCredential', schema);