import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import User from './models/User.js';

dotenv.config();

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/orderPunchList';

const createAdmin = async () => {
  try {
    console.log('Connecting to database...');
    await mongoose.connect(MONGO_URI);
    console.log('Connected. Checking if admin already exists...');

    const adminEmail = 'admin@company.com';
    const adminExists = await User.findOne({ email: adminEmail });

    if (adminExists) {
      console.log(`⚠️  Admin user with email ${adminEmail} already exists!`);
      process.exit(0);
    }

    console.log('Creating admin account...');
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash('admin123', salt);

    const admin = await User.create({
      name: 'System Admin',
      email: adminEmail,
      password: hashedPassword,
      role: 'admin'
    });

    console.log('\n🟢 Admin user created successfully!');
    console.log('-------------------------------------------');
    console.log(`Email:    ${admin.email}`);
    console.log('Password: admin123');
    console.log('-------------------------------------------\n');

    process.exit(0);
  } catch (error) {
    console.error('Error creating admin user:', error);
    process.exit(1);
  }
};

createAdmin();
