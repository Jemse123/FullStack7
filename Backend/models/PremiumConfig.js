const mongoose = require('mongoose');

const premiumConfigSchema = new mongoose.Schema({
  instructions: { type: String, default: 'Send payment to the accounts above and upload the screenshot below.' },
  methods: [{
    id: String,
    name: String,
    category: String, // 'local' or 'international'
    amount: { type: Number, default: 500 },
    currency: { type: String, default: 'ETB' },
    accountName: String,
    accountNumber: String,
    link: String,
    note: String
  }]
}, { timestamps: true });

module.exports = mongoose.model('PremiumConfig', premiumConfigSchema);
