const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  owner:       { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title:       { type: String, required: true },
  description: String,
  cover:       String,
  tags:        [String],
  isPublic:    { type: Boolean, default: true },
  isDeleted:   { type: Boolean, default: false, index: true },
  deletedAt:   { type: Date, default: null },
}, { timestamps: true });
module.exports = mongoose.model('Project', schema);