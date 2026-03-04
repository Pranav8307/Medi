import mongoose from 'mongoose';

const alertSchema = new mongoose.Schema(
  {
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Patient',
      required: true,
    },
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Doctor',
      default: null,
    },
    healthRecordId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'HealthRecord',
      default: null,
    },
    // Alert Details
    alertType: {
      type: String,
      enum: ['HighBloodPressure', 'LowBloodSugar', 'HighBloodSugar', 'AbnormalHeartRate', 'HighRiskScore', 'CriticalEscalation'],
      required: true,
    },
    severity: {
      type: String,
      enum: ['Low', 'Medium', 'High', 'Critical'],
      required: true,
    },
    message: {
      type: String,
      required: true,
    },
    // Risk Tracking
    consecutiveHighDays: {
      type: Number,
      default: 1,
    },
    // Status
    status: {
      type: String,
      enum: ['active', 'acknowledged', 'resolved'],
      default: 'active',
    },
    acknowledgedAt: {
      type: Date,
      default: null,
    },
    acknowledgedByDoctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Doctor',
      default: null,
    },
    resolutionNotes: {
      type: String,
      default: '',
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

// Index for faster queries
alertSchema.index({ patientId: 1, status: 1 });
alertSchema.index({ severity: 1, status: 1 });
alertSchema.index({ doctorId: 1, status: 1 });
alertSchema.index({ createdAt: -1 });

export default mongoose.model('Alert', alertSchema);
