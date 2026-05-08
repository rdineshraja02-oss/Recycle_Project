const mongoose = require('mongoose');

const predictionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  image_url: { type: String, required: true },
  predicted_class: { type: String, required: true },
  item_name: { type: String },
  confidence_score: { type: Number, required: true },
  recycling_info: {
    recycling_bin: { type: String },
    environmental_impact: { type: String },
    sustainability_tips: [{ type: String }],
    safe_disposal_steps: [{ type: String }],
    recycling_steps: [{ type: String }],
    recycling_methods: [{ 
      title: { type: String },
      explanation: { type: String }
    }],
    recommended_method: { 
      title: { type: String },
      reason: { type: String }
    },
  },
  chat_response: { type: String },
  created_at: { type: Date, default: Date.now },
  isDeleted: { type: Boolean, default: false },
});

module.exports = mongoose.model('Prediction', predictionSchema);
