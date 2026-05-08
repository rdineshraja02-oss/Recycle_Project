const mongoose = require('mongoose');
require('dotenv').config();

async function dropAndCleanDatabase() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to DB');
    await mongoose.connection.db.dropDatabase();
    console.log('Database dropped successfully. It is now completely clean.');
    process.exit(0);
  } catch (err) {
    console.error('Error dropping database:', err);
    process.exit(1);
  }
}

dropAndCleanDatabase();
