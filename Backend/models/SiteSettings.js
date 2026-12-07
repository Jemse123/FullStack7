const mongoose = require('mongoose');

const siteSettingsSchema = new mongoose.Schema({
  lockdownMode: { type: Boolean, default: false },
  guestPasses: [{
    email: String,
    token: String,
    expiresAt: Date
  }]
}, { timestamps: true });

module.exports = mongoose.model('SiteSettings', siteSettingsSchema);
