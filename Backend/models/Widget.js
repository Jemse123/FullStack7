const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  zone:     { type: String, required: true, index: true },
  type:     { type: String, enum: ['stat', 'chart', 'html', 'iframe', 'video', 'image', 'text', 'button', 'links'], required: true },
  title:    { type: String, default: '' },
  config:   { type: Object, default: {} },
  order:    { type: Number, default: 0 },
  isActive: { type: Boolean, default: true },
  minRole:  { type: String, enum: ['guest', 'user', 'premium', 'admin'], default: 'guest' },
}, { timestamps: true });
module.exports = mongoose.model('Widget', schema);