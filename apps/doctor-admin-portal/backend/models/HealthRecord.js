import mongoose from 'mongoose';

const healthRecordSchema = new mongoose.Schema(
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
    // Vital Signs
    bloodPressure: {
      systolic: { type: Number, default: 0 },
      diastolic: { type: Number, default: 0 },
    },
    heartRate: {
      type: Number,
      default: 0,
      min: 0,
    },
    temperature: {
      type: Number,
      default: 0,
      min: 0,
    },
    respiratoryRate: {
      type: Number,
      default: 0,
      min: 0,
    },
    bloodSugar: {
      type: Number,
      default: 0,
      min: 0,
    },
    weight: {
      type: Number,
      default: 0,
      min: 0,
    },
    height: {
      type: Number,
      default: 0,
      min: 0,
    },
    // Calculated Values
    bmi: {
      type: Number,
      default: 0,
    },
    // AI Risk Score (0-100)
    healthScore: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    riskLevel: {
      type: String,
      enum: ['Low', 'Medium', 'High'],
      default: 'Low',
    },
    // Medical Notes
    symptoms: {
      type: [String],
      default: [],
    },
    diagnosis: {
      type: String,
      default: '',
    },
    prescription: {
      type: String,
      default: '',
    },
    doctorNotes: {
      type: String,
      default: '',
    },
    // Recommendations
    lifestyleRecommendations: {
      type: String,
      default: '',
    },
    // Record Status
    status: {
      type: String,
      enum: ['recorded', 'reviewed', 'acted-upon'],
      default: 'recorded',
    },
    // Who recorded
    recordedByDoctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Doctor',
      default: null,
    },
  },
  { timestamps: true }
);

// Index for faster queries
healthRecordSchema.index({ patientId: 1, createdAt: -1 });
healthRecordSchema.index({ riskLevel: 1, patientId: 1 });

export default mongoose.model('HealthRecord', healthRecordSchema);
