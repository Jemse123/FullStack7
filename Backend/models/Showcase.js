const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  title: { type: String, required: true },
  url: { type: String, required: true }, // Can be a file URL (/uploads/...) or external link
  type: { type: String, enum: ['website', 'app', 'pdf', 'video', 'other'], default: 'website' },
  icon: { type: String, default: 'Link' } // UI icon identifier
}, { timestamps: true });
module.exports = mongoose.model('Showcase', schema);