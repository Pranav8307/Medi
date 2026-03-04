import mongoose from 'mongoose';

const adminSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    // Admin Permissions
    permissions: {
      manageDoctors: { type: Boolean, default: true },
      managePatients: { type: Boolean, default: true },
      manageAlerts: { type: Boolean, default: true },
      viewAnalytics: { type: Boolean, default: true },
      viewLogs: { type: Boolean, default: true },
      manageAdmins: { type: Boolean, default: false },
      systemSettings: { type: Boolean, default: false },
    },
    // Admin Type
    adminType: {
      type: String,
      enum: ['super_admin', 'admin', 'moderator'],
      default: 'admin',
    },
    // Department/Organization
    department: {
      type: String,
      default: 'Operations',
    },
    // Status
    isActive: {
      type: Boolean,
      default: true,
    },
    lastLoginAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

export default mongoose.model('Admin', adminSchema);
