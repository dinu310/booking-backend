import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';

let isMockMode = false;
const DATA_DIR = path.resolve('data');

export const connectDB = async () => {
  const mongoURI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/orderPunchList';
  try {
    console.log('Connecting to MongoDB at:', mongoURI);
    // Set connection timeout low so the fallback starts quickly if DB is not running
    await mongoose.connect(mongoURI, {
      serverSelectionTimeoutMS: 8000
    });
    console.log('MongoDB Connected Successfully.');
    isMockMode = false;
  } catch (err) {
    console.warn('\n⚠️  MongoDB connection failed! Falling back to local JSON-based mock database.');
    console.warn(`Error message: ${err.message}`);
    console.warn(`Data will be persisted in: ${DATA_DIR}\n`);
    isMockMode = true;
    
    // Ensure the data directory exists
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    
    // Initialize files if they don't exist
    const usersFile = path.join(DATA_DIR, 'users.json');
    const ordersFile = path.join(DATA_DIR, 'orders.json');
    
    if (!fs.existsSync(usersFile)) {
      fs.writeFileSync(usersFile, JSON.stringify([], null, 2));
    }
    if (!fs.existsSync(ordersFile)) {
      fs.writeFileSync(ordersFile, JSON.stringify([], null, 2));
    }
  }
};

export const getDbMode = () => isMockMode;
export const getDataDir = () => DATA_DIR;
