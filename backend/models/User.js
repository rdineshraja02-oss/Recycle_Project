const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, sparse: true }, 
  mobile: { type: String, sparse: true },
  password: { type: String, required: true },
  securityQuestion: { type: String, required: false },
  securityAnswer: { type: String, required: false },
  createdAt: { type: Date, default: Date.now },
  predictions: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Prediction' }],
  chatHistory: { type: mongoose.Schema.Types.ObjectId, ref: 'ChatHistory' },
});

module.exports = mongoose.model('User', userSchema);
