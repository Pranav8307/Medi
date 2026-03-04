const mongoose = require('mongoose');

const transcriptLineSchema = new mongoose.Schema(
  {
    speaker: { type: String, required: true },
    text: { type: String, required: true },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const consultationRecordingSchema = new mongoose.Schema(
  {
    patientEmail: { type: String, required: true, index: true },
    patientName: { type: String, required: true },
    doctor: { type: String, required: true },
    startedAt: { type: Date, required: true },
    endedAt: { type: Date, required: true },
    durationSec: { type: Number, required: true },
    storageType: {
      type: String,
      enum: ['cloud', 'mobile', 'hybrid'],
      default: 'cloud',
    },
    meetingId: { type: String },
    transcript: [transcriptLineSchema],
    notes: { type: String },
  },
  { timestamps: true }
);

consultationRecordingSchema.virtual('id').get(function () {
  return this._id.toString();
});

consultationRecordingSchema.set('toJSON', { virtuals: true });
consultationRecordingSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('ConsultationRecording', consultationRecordingSchema);
