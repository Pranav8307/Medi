const ConsultationRecording = require('../models/consultationRecording');

exports.createRecording = async (req, res) => {
  try {
    const payload = req.body || {};

    if (!payload.doctor || !payload.startedAt || !payload.endedAt) {
      return res.status(400).json({
        success: false,
        error: 'doctor, startedAt and endedAt are required',
      });
    }

    const startedAt = new Date(payload.startedAt);
    const endedAt = new Date(payload.endedAt);

    if (Number.isNaN(startedAt.getTime()) || Number.isNaN(endedAt.getTime())) {
      return res.status(400).json({ success: false, error: 'Invalid start/end date' });
    }

    const durationSec = Math.max(1, Math.round((endedAt.getTime() - startedAt.getTime()) / 1000));

    const recording = await ConsultationRecording.create({
      patientEmail: req.user.email,
      patientName: req.user.name,
      doctor: payload.doctor,
      startedAt,
      endedAt,
      durationSec,
      storageType: payload.storageType || 'cloud',
      meetingId: payload.meetingId || null,
      transcript: Array.isArray(payload.transcript) ? payload.transcript : [],
      notes: payload.notes || null,
    });

    return res.status(201).json({ success: true, data: recording });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

exports.listRecordings = async (req, res) => {
  try {
    const recordings = await ConsultationRecording.find({ patientEmail: req.user.email })
      .sort({ createdAt: -1 })
      .limit(20);

    return res.json({ success: true, data: recordings });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};
