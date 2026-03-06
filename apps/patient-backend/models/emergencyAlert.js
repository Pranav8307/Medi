const mongoose = require('mongoose');

const emergencyAlertSchema = new mongoose.Schema(
  {
    patientUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    patientName: {
      type: String,
      required: true,
      trim: true,
    },
    patientEmail: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      index: true,
    },
    patientPhone: {
      type: String,
      default: '',
      trim: true,
    },
    emergencyType: {
      type: String,
      enum: ['medical', 'fall', 'cardiac', 'respiratory', 'other'],
      default: 'medical',
    },
    severity: {
      type: String,
      enum: ['low', 'medium', 'high', 'critical'],
      default: 'high',
      index: true,
    },
    symptoms: {
      type: String,
      default: '',
      trim: true,
    },
    locationLabel: {
      type: String,
      default: '',
      trim: true,
    },
    emergencyContactName: {
      type: String,
      default: '',
      trim: true,
    },
    emergencyContactPhone: {
      type: String,
      default: '',
      trim: true,
    },
    status: {
      type: String,
      enum: ['triggered', 'acknowledged', 'resolved'],
      default: 'triggered',
      index: true,
    },
  },
  { timestamps: true }
);

emergencyAlertSchema.virtual('id').get(function idGetter() {
  return this._id.toString();
});
emergencyAlertSchema.set('toJSON', { virtuals: true });
emergencyAlertSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('EmergencyAlert', emergencyAlertSchema, 'patient_emergency_alerts');

