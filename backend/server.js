require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

const path = require('path');

// Routes
const authRoutes = require('./routes/auth').router;
const chatRoutes = require('./routes/chat');
const predictionRoutes = require('./routes/predictions');
const uploadRoutes = require('./routes/upload');

// Serve static files from the uploads directory
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.use('/api/auth', authRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/predictions', predictionRoutes);
app.use('/api', uploadRoutes);

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI)
  .then(async () => {
    console.log('Connected to MongoDB');

    // Clear old problematic indexes that block mobile registration
    try {
      const User = require('./models/User');
      await User.collection.dropIndex('email_1');
      console.log('Legacy email index dropped successfully');
    } catch (err) {
      // Ignored: index might already be dropped or not exist
    }

    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  })
  .catch(err => console.error('MongoDB connection error. Please set MONGODB_URI in backend/.env'));
