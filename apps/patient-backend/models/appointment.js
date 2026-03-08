const mongoose = require('mongoose');

const appointmentSchema = new mongoose.Schema({
    patientName: {
        type: String,
        required: true
    },
    doctor: {
        type: String,
        required: true
    },
    doctorPortalDoctorId: {
        type: String,
        default: null,
        index: true,
    },
    doctorPortalAppointmentId: {
        type: String,
        default: null,
        index: true,
    },
    datetime: {
        type: Date,
        required: true
    },
    timeSlot: {
        type: String,
    },
    consultationType: {
        type: String,
        enum: ['Video Call', 'Audio Call', 'In-Person'],
        default: 'Video Call'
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
    videoCreationSource: {
        type: String,
        enum: ['google-calendar', 'fallback'],
        default: 'fallback',
    },
    videoCreationError: {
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
    status: {
        type: String,
        enum: ['upcoming', 'completed', 'cancelled'],
        default: 'upcoming'
    },
    notes: String,
    consultationFee: {
        type: Number,
        default: 0,
        min: 0,
    },
    patientEmail: String,
    patientPhone: String,
    patientAge: Number,
    cancellationReason: String
}, {
    timestamps: true
});

// expose `id` virtual for frontend convenience and include virtuals in JSON output
appointmentSchema.virtual('id').get(function () {
    return this._id.toString();
});
appointmentSchema.set('toJSON', { virtuals: true });
appointmentSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Appointment', appointmentSchema, 'patient_appointments');
