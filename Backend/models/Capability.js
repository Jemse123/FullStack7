const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  title:     { type: String, required: true, unique: true, trim: true },
  iconName:  { type: String, default: 'Sparkles' },
  gradient:  { type: String, required: true },
  textColor: { type: String, default: 'text-cyan-400' },
  glowColor: { type: String, default: 'rgba(34,211,238,0.8)' },
  items:     [{ type: String }],
  // 📊 NEW: Stats/Chart Data
  stats:     [{ 
    label: { type: String, required: true }, 
    value: { type: Number, min: 0, max: 100, default: 0 },
    color: { type: String, default: '#22d3ee' }
  }],
  order:     { type: Number, default: 0 },
  isActive:  { type: Boolean, default: true },
  isPublic:  { type: Boolean, default: true },
  isSeeded:  { type: Boolean, default: false },
  isDeleted: { type: Boolean, default: false, index: true },
  deletedAt: { type: Date, default: null },
}, { timestamps: true });
module.exports = mongoose.model('Capability', schema);