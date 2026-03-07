import mongoose from 'mongoose';

const doctorSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    specialization: {
      type: String,
      required: true,
      enum: [
        'Cardiology',
        'Neurology',
        'Pediatrics',
        'Dermatology',
        'Orthopedics',
        'General Medicine',
        'General Physician',
        'ENT',
        'Psychiatry',
        'Oncology',
        'Gastroenterology',
      ],
    },
    qualifications: {
      type: [String],
      required: true,
    },
    experience: {
      type: Number,
      required: true,
      min: 0,
    },
    bio: {
      type: String,
      default: '',
    },
    location: {
      clinicName: { type: String, default: '' },
      addressLine1: { type: String, default: '' },
      addressLine2: { type: String, default: '' },
      city: { type: String, default: '' },
      state: { type: String, default: '' },
      country: { type: String, default: 'India' },
      postalCode: { type: String, default: '' },
      latitude: { type: Number, default: null },
      longitude: { type: Number, default: null },
    },
    consultationFee: {
      type: Number,
      required: true,
      min: 0,
    },
    licenseNumber: {
      type: String,
      required: true,
      unique: true,
    },
    verificationStatus: {
      type: String,
      enum: ['pending', 'verified', 'rejected'],
      default: 'pending',
    },
    accountStatus: {
      type: String,
      enum: ['active', 'suspended'],
      default: 'active',
      index: true,
    },
    suspendedAt: {
      type: Date,
      default: null,
    },
    suspendedReason: {
      type: String,
      default: null,
      maxlength: 500,
    },
    rejectionReason: {
      type: String,
      default: null,
      maxlength: 500,
    },
    verificationDocument: {
      type: String,
      default: null,
    },
    // Simple metadata about uploaded documents (names or URLs)
    documents: {
      degreeCertName: { type: String, default: null },
      medicalLicenseName: { type: String, default: null },
      idProofName: { type: String, default: null },
      profilePhotoName: { type: String, default: null },
    },
    totalPatients: {
      type: Number,
      default: 0,
    },
    totalAppointments: {
      type: Number,
      default: 0,
    },
    totalEarnings: {
      type: Number,
      default: 0,
    },
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    availableSlots: {
      type: [String],
      default: ['09:00 AM', '10:00 AM', '02:00 PM', '04:00 PM'],
    },
    workingDays: {
      type: [String],
      enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
      default: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
    maxAppointmentsPerDay: {
      type: Number,
      default: 20,
      min: 1,
    },
    scheduleStatus: {
      type: String,
      enum: ['auto', 'pending_approval', 'approved', 'rejected'],
      default: 'auto',
    },
    scheduleNotes: {
      type: String,
      default: '',
      maxlength: 500,
    },
  },
  { timestamps: true }
);

export default mongoose.model('Doctor', doctorSchema);
