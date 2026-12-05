const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  title:    { type: String, required: true },
  tagline:  { type: String, default: '' },
  desc:     { type: String, default: '' },
  ticker:   { type: String, default: '' },
  iconName: { type: String, default: 'Sparkles' },
  gradient: { type: String, required: true },
  textColor:{ type: String, default: 'text-cyan-400' },
  glowColor:{ type: String, default: 'rgba(34,211,238,0.8)' },
  order:    { type: Number, default: 0 },
  isActive: { type: Boolean, default: true },
  isDeleted:{ type: Boolean, default: false, index: true },
  deletedAt:{ type: Date, default: null },
}, { timestamps: true });
module.exports = mongoose.model('Promotion', schema);