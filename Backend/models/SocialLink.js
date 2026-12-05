const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  platform: { type: String, required: true }, // e.g., 'youtube', 'tiktok'
  url: { type: String, required: true },
  iconName: { type: String, default: 'Link' }, // Lucide icon name
  color: { type: String, default: 'from-cyan-400 to-blue-500' }, // Tailwind gradient
  isPrivate: { type: Boolean, default: false },
  profilePic: { type: String, default: '' },
  bio: { type: String, default: '' }, // Premium only?
  order: { type: Number, default: 0 }
}, { timestamps: true });
module.exports = mongoose.model('SocialLink', schema);
