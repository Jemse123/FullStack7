const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  label:     { type: String, required: true },
  iconName:  { type: String, default: 'Hash' },
  url:       { type: String, required: true },
  gradient:  { type: String, default: 'from-cyan-500 to-purple-500' },
  isPremium: { type: Boolean, default: false },
  order:     { type: Number, default: 0 },
  isActive:  { type: Boolean, default: true },
}, { timestamps: true });
module.exports = mongoose.model('SidebarLink', schema);