const express = require('express');
const router = express.Router();
const Prediction = require('../models/Prediction');
const { auth } = require('./auth');

// Get all user predictions
router.get('/', auth, async (req, res) => {
  try {
    const predictions = await Prediction.find({ userId: req.user.id, isDeleted: { $ne: true } })
      .sort({ created_at: -1 });
    res.json(predictions);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete a prediction (soft delete)
router.delete('/:id', auth, async (req, res) => {
  try {
    const prediction = await Prediction.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id },
      { $set: { isDeleted: true } },
      { new: true }
    );
    
    if (!prediction) {
      return res.status(404).json({ error: 'Prediction not found' });
    }
    
    res.json({ message: 'Prediction deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
