import mongoose from 'mongoose';
import User from '../models/User.js';
import Admin from '../models/Admin.js';
import { hashPassword } from '../utils/helpers.js';
import dotenv from 'dotenv';

dotenv.config();

const seedAdmin = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Check if admin exists
    const existingAdmin = await User.findOne({ email: 'admin@medbook.com', role: 'admin' });
    
    if (existingAdmin) {
      console.log('Admin already exists');
      process.exit(0);
    }

    // Create admin user
    const hashedPassword = await hashPassword('admin123');
    const adminUser = new User({
      name: 'Admin',
      email: 'admin@medbook.com',
      password: hashedPassword,
      role: 'admin',
      phone: '+1234567890',
    });

    await adminUser.save();
    console.log('✓ Admin user created:', adminUser.email);

    // Create admin config
    const adminConfig = new Admin({
      userId: adminUser._id,
      permissions: {
        manageDoctors: true,
        managePatients: true,
        manageAppointments: true,
        viewAnalytics: true,
        exportData: true,
        manageAlerts: true,
        viewLogs: true,
      },
      adminType: 'super_admin',
      isActive: true,
    });

    await adminConfig.save();
    console.log('✓ Admin config created');
    console.log('\n--- Login Credentials ---');
    console.log('Email: admin@medbook.com');
    console.log('Password: admin123');
    console.log('------------------------\n');

    process.exit(0);
  } catch (error) {
    console.error('Error seeding admin:', error);
    process.exit(1);
  }
};

seedAdmin();
