import mongoose from 'mongoose';

const appointmentSchema = new mongoose.Schema(
  {
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Doctor',
      required: true,
    },
    patientEmail: {
      type: String,
      required: true,
    },
    patientName: {
      type: String,
      required: true,
    },
    patientPhone: {
      type: String,
      required: true,
    },
    appointmentDate: {
      type: Date,
      required: true,
    },
    timeSlot: {
      type: String,
      required: true,
    },
    consultationType: {
      type: String,
      enum: ['Video Call', 'Audio Call', 'In-Person'],
      default: 'Video Call',
    },
    reason: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: ['scheduled', 'confirmed', 'completed', 'cancelled', 'no-show'],
      default: 'scheduled',
    },
    notes: {
      type: String,
      default: '',
    },
    consultationFee: {
      type: Number,
      required: true,
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'completed', 'refunded'],
      default: 'pending',
    },
    videoProvider: {
      type: String,
      enum: ['google-meet', 'none'],
      default: 'none',
    },
    videoJoinUrl: {
      type: String,
      default: '',
    },
    videoCalendarUrl: {
      type: String,
      default: '',
    },
    videoSessionStatus: {
      type: String,
      enum: ['scheduled', 'active', 'ended', 'cancelled'],
      default: 'scheduled',
    },
    videoStartedAt: {
      type: Date,
      default: null,
    },
    videoEndedAt: {
      type: Date,
      default: null,
    },
    videoStartedByRole: {
      type: String,
      enum: ['patient', 'doctor', 'admin', 'system', ''],
      default: '',
    },
    externalSource: {
      type: String,
      index: true,
    },
    externalId: {
      type: String,
      index: true,
    },
  },
  { timestamps: true }
);

appointmentSchema.index({ externalSource: 1, externalId: 1 }, { unique: true, sparse: true });

export default mongoose.model('Appointment', appointmentSchema);
