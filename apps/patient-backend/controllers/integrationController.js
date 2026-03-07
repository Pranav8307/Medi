const Appointment = require('../models/appointment');
const mongoose = require('mongoose');

function normalizeText(value) {
  return String(value || '').trim();
}

function mapPortalStatusToPatientStatus(status) {
  const normalized = normalizeText(status).toLowerCase();

  if (!normalized) return '';
  if (normalized === 'completed') return 'completed';
  if (normalized === 'cancelled' || normalized === 'no-show') return 'cancelled';
  if (normalized === 'scheduled' || normalized === 'confirmed') return 'upcoming';

  return '';
}

function verifyPatientBackendSyncKey(req, res, next) {
  const expected = normalizeText(
    process.env.PATIENT_BACKEND_SYNC_KEY || process.env.DOCTOR_PORTAL_SYNC_KEY
  );

  if (!expected) {
    next();
    return;
  }

  const provided = normalizeText(
    req.headers['x-sync-key'] || req.headers['x-patient-backend-sync-key']
  );

  if (provided !== expected) {
    res.status(401).json({
      success: false,
      message: 'Invalid integration sync key',
    });
    return;
  }

  next();
}

async function syncExternalAppointmentStatus(req, res) {
  try {
    const externalId = normalizeText(req.params.externalId);
    if (!externalId) {
      return res.status(400).json({
        success: false,
        message: 'externalId is required',
      });
    }

    if (!mongoose.Types.ObjectId.isValid(externalId)) {
      return res.status(400).json({
        success: false,
        message: 'externalId must be a valid appointment id',
      });
    }

    const appointment = await Appointment.findById(externalId);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found for externalId',
      });
    }

    const updates = {};

    if (req.body?.status !== undefined) {
      const mappedStatus = mapPortalStatusToPatientStatus(req.body.status);
      if (!mappedStatus) {
        return res.status(400).json({
          success: false,
          message: 'Invalid status. Allowed values: scheduled, confirmed, completed, cancelled, no-show',
        });
      }

      updates.status = mappedStatus;
    }

    if (req.body?.notes !== undefined) {
      updates.notes = normalizeText(req.body.notes);
    }

    if (req.body?.datetime !== undefined) {
      const parsed = new Date(req.body.datetime);
      if (Number.isNaN(parsed.getTime())) {
        return res.status(400).json({
          success: false,
          message: 'datetime must be a valid ISO date',
        });
      }
      updates.datetime = parsed;
    }

    if (req.body?.timeSlot !== undefined) {
      updates.timeSlot = normalizeText(req.body.timeSlot);
    }

    if (req.body?.videoProvider !== undefined) {
      const provider = normalizeText(req.body.videoProvider).toLowerCase();
      if (provider && !['google-meet', 'none'].includes(provider)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid videoProvider. Allowed values: google-meet, none',
        });
      }
      updates.videoProvider = provider || 'none';
    }

    if (req.body?.videoJoinUrl !== undefined) {
      updates.videoJoinUrl = normalizeText(req.body.videoJoinUrl);
    }

    if (req.body?.videoCalendarUrl !== undefined) {
      updates.videoCalendarUrl = normalizeText(req.body.videoCalendarUrl);
    }

    if (req.body?.videoSessionStatus !== undefined) {
      const sessionStatus = normalizeText(req.body.videoSessionStatus).toLowerCase();
      if (sessionStatus && !['scheduled', 'active', 'ended', 'cancelled'].includes(sessionStatus)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid videoSessionStatus. Allowed values: scheduled, active, ended, cancelled',
        });
      }
      updates.videoSessionStatus = sessionStatus || 'scheduled';
    }

    if (req.body?.videoStartedAt !== undefined) {
      const parsed = new Date(req.body.videoStartedAt);
      if (Number.isNaN(parsed.getTime())) {
        return res.status(400).json({
          success: false,
          message: 'videoStartedAt must be a valid ISO date',
        });
      }
      updates.videoStartedAt = parsed;
    }

    if (req.body?.videoEndedAt !== undefined) {
      const parsed = new Date(req.body.videoEndedAt);
      if (Number.isNaN(parsed.getTime())) {
        return res.status(400).json({
          success: false,
          message: 'videoEndedAt must be a valid ISO date',
        });
      }
      updates.videoEndedAt = parsed;
    }

    if (req.body?.videoStartedByRole !== undefined) {
      const startedByRole = normalizeText(req.body.videoStartedByRole).toLowerCase();
      if (startedByRole && !['patient', 'doctor', 'admin', 'system'].includes(startedByRole)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid videoStartedByRole',
        });
      }
      updates.videoStartedByRole = startedByRole;
    }

    if (Object.keys(updates).length > 0) {
      appointment.set(updates);
      await appointment.save();
    }

    return res.status(200).json({
      success: true,
      message: 'Appointment status synced from doctor portal',
      data: appointment,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
}

module.exports = {
  verifyPatientBackendSyncKey,
  syncExternalAppointmentStatus,
};
