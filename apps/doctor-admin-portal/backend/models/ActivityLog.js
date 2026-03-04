import mongoose from 'mongoose';

const activityLogSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    userRole: {
      type: String,
      enum: ['admin', 'doctor', 'patient'],
      required: true,
    },
    action: {
      type: String,
      required: true,
      // Examples: 'doctor_verified', 'patient_assigned', 'alert_created', 'record_updated'
    },
    actionType: {
      type: String,
      enum: ['CREATE', 'READ', 'UPDATE', 'DELETE', 'LOGIN', 'LOGOUT'],
      required: true,
    },
    // What was affected
    entityType: {
      type: String,
      enum: ['Doctor', 'Patient', 'HealthRecord', 'Alert', 'Appointment', 'Admin', 'User'],
      required: true,
    },
    entityId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    // Details
    description: {
      type: String,
      default: '',
    },
    metadata: {
      type: Object,
      default: {},
    },
    // IP and Browser Info (optional)
    ipAddress: {
      type: String,
      default: '',
    },
    userAgent: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: ['success', 'failure'],
      default: 'success',
    },
  },
  { timestamps: true }
);

// Index for faster queries
activityLogSchema.index({ userId: 1, createdAt: -1 });
activityLogSchema.index({ userRole: 1 });
activityLogSchema.index({ entityType: 1, entityId: 1 });
activityLogSchema.index({ createdAt: -1 });

export default mongoose.model('ActivityLog', activityLogSchema);
