import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import User from './models/User.js';
import Order from './models/Order.js';

dotenv.config();

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/orderPunchList';

const seedData = async () => {
  try {
    console.log('Connecting to MongoDB for seeding...');
    await mongoose.connect(MONGO_URI);
    console.log('Connected successfully. Cleaning collections...');

    // Clear existing data to avoid duplicates
    await User.deleteMany({});
    await Order.deleteMany({});

    console.log('Creating sample users...');
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash('password123', salt);
    const adminHashedPassword = await bcrypt.hash('admin123', salt);

    // Create Admin
    const admin = await User.create({
      name: 'System Admin',
      email: 'admin@company.com',
      password: adminHashedPassword,
      role: 'admin'
    });

    // Create Booker
    const booker = await User.create({
      name: 'Sarah Booker',
      email: 'sarah@company.com',
      password: hashedPassword,
      role: 'booker'
    });

    // Create Packer
    const packer = await User.create({
      name: 'James Packer',
      email: 'james@company.com',
      password: hashedPassword,
      role: 'packer'
    });

    console.log('Creating sample orders...');
    
    // Order 1: Pending Order
    await Order.create({
      orderNumber: '3082',
      title: 'Order #3082 - Fragile Electronics',
      description: 'Contains high-value laboratory equipment. Requires ESD shielding bags.',
      bookerId: booker._id,
      packerId: null,
      status: 'pending',
      dateTime: new Date(),
      registerDate: new Date(),
      entryType: 'booked',
      punchList: [
        { item: 'Wrap oscilloscope in ESD bubblewrap', completed: false, notes: '' },
        { item: 'Place calibration certificates in document pouch', completed: false, notes: '' },
        { item: 'Apply FRAGILE warning label to shipping box outer layer', completed: false, notes: '' }
      ]
    });

    // Order 2: In-Progress Order
    await Order.create({
      orderNumber: '4109',
      title: 'Order #4109 - Heavy Duty Tools',
      description: 'Industrial drills and replacement batteries.',
      bookerId: booker._id,
      packerId: packer._id,
      status: 'packing',
      dateTime: new Date(),
      registerDate: new Date(),
      entryType: 'booked',
      punchList: [
        { item: 'Verify drill chuck key is attached', completed: true, notes: 'Double verified key is taped' },
        { item: 'Pack Li-ion batteries in protective hazard cases', completed: true, notes: 'Sealed in safe-box 3' },
        { item: 'Add instruction manuals in English & Spanish', completed: false, notes: '' },
        { item: 'Verify outer container bands are tight', completed: false, notes: '' }
      ]
    });

    console.log('\n🟢 Database seeded successfully!');
    console.log('--------------------------------------------------');
    console.log('You can now log in with the following test credentials:');
    console.log('\n🔑 ADMIN PORTAL:');
    console.log('   Email:    admin@company.com');
    console.log('   Password: admin123');
    console.log('\n💼 USER PORTAL (Booker & Packer):');
    console.log('   Booker Email:    sarah@company.com');
    console.log('   Packer Email:    james@company.com');
    console.log('   User Password:   password123');
    console.log('--------------------------------------------------\n');

    process.exit(0);
  } catch (error) {
    console.error('Error seeding database:', error);
    process.exit(1);
  }
};

seedData();
