const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  name: { type: String, required: true },
  level: { type: Number, min: 0, max: 100, default: 0 },
  category: { type: String, default: 'General' },
  color: { type: String, default: '#7c5cff' },
  imageUrl: { type: String, default: '' }, // ADDED IMAGE
  notes: String,
  order: { type: Number, default: 0 },
}, { timestamps: true });
module.exports = mongoose.model('Skill', schema);