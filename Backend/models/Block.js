const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  owner:      { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  project:    { type: mongoose.Schema.Types.ObjectId, ref: 'Project', default: null, index: true },
  capability: { type: String, default: '', index: true },
  component:  { type: String, default: '', index: true },
  type:       { type: String, enum: ['text','image','video','audio','file','link','chart'], required: true },
  title:      String,
  content:    String,
  chartConfig: {
    chartType: { type: String, enum: ['bar','line','pie'], default: 'bar' },
    data: [{ name: String, value: Number }],
    color: { type: String, default: '#22d3ee' }
  },
  fileUrl:    String,
  fileMeta:   { originalName: String, mimetype: String, size: Number },
  tags:       [String],
  // 🎯 VISIBILITY
  visibility: { type: String, enum: ['public','premium','private'], default: 'public', index: true },
  // 📦 BATCH GROUP — all files posted together share this ID
  groupId:    { type: String, default: '', index: true },
  isPublic:   { type: Boolean, default: true },
  order:      { type: Number, default: 0 },
}, { timestamps: true });
module.exports = mongoose.model('Block', schema);