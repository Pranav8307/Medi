const Appointment = require('../models/appointment');
const {
    mirrorCreateToDoctorPortal,
    mirrorUpdateToDoctorPortal,
    mirrorDeleteToDoctorPortal,
} = require('../services/doctorPortalAppointmentSync');
const {
    buildVideoLinkPayload,
    isJoinWindowOpen,
} = require('../services/videoConsultationService');
const { getGoogleMeetConfigStatus } = require('../services/googleMeetService');

function normalizeText(value) {
    return String(value || '').trim();
}

function withVideoComputed(appointment) {
    const plain = typeof appointment?.toObject === 'function' ? appointment.toObject() : appointment;
    if (!plain) return plain;

    const isVideo = plain.consultationType === 'Video Call';
    return {
        ...plain,
        videoCanJoin: isVideo && plain.status === 'upcoming' && isJoinWindowOpen(plain.datetime),
        videoIsActive: isVideo && plain.videoSessionStatus === 'active',
    };
}

// Get all appointments
exports.getAppointments = async (req, res) => {
    try {
        let query = {};

        // If user is a patient, show only their appointments
        if (req.user.role === 'patient') {
            query.patientEmail = req.user.email;
        }
        // If user is a doctor, show only their appointments
        else if (req.user.role === 'doctor') {
            query.doctor = req.user.name;
        }

        const appointments = await Appointment.find(query)
            .sort({ datetime: -1 });
        res.json(appointments.map(withVideoComputed));
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// Get single appointment
exports.getAppointment = async (req, res) => {
    try {
        const appointment = await Appointment.findById(req.params.id);
        
        if (!appointment) {
            return res.status(404).json({ error: 'Appointment not found' });
        }

        // Check if user has permission to view this appointment
        if (req.user.role === 'patient' && appointment.patientEmail !== req.user.email) {
            return res.status(403).json({ error: 'Not authorized to view this appointment' });
        }
        if (req.user.role === 'doctor' && appointment.doctor !== req.user.name) {
            return res.status(403).json({ error: 'Not authorized to view this appointment' });
        }

        res.json(withVideoComputed(appointment));
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// Create appointment
exports.createAppointment = async (req, res) => {
    try {
        // If user is a patient, ensure they're booking for themselves
        if (req.user.role === 'patient') {
            req.body.patientEmail = req.user.email;
            req.body.patientName = req.user.name;
        }

        const appointment = new Appointment(req.body);
        const isVideo = appointment.consultationType === 'Video Call';
        if (isVideo) {
            const video = await buildVideoLinkPayload(appointment);
            appointment.videoProvider = video.videoProvider;
            appointment.videoJoinUrl = video.videoJoinUrl;
            appointment.videoCalendarUrl = video.videoCalendarUrl;
            appointment.videoCreationSource = video.videoCreationSource || 'fallback';
            appointment.videoCreationError = video.videoCreationError || '';
            appointment.videoSessionStatus = 'scheduled';
        } else {
            appointment.videoProvider = 'none';
            appointment.videoJoinUrl = '';
            appointment.videoCalendarUrl = '';
            appointment.videoCreationSource = 'fallback';
            appointment.videoCreationError = '';
            appointment.videoSessionStatus = 'scheduled';
            appointment.videoStartedAt = null;
            appointment.videoEndedAt = null;
            appointment.videoStartedByRole = '';
        }
        await appointment.save();

        try {
            const mirrored = await mirrorCreateToDoctorPortal(appointment);
            if (mirrored?.ok) {
                appointment.doctorPortalAppointmentId = mirrored.portalAppointmentId;
                appointment.doctorPortalDoctorId =
                    appointment.doctorPortalDoctorId || mirrored.doctorPortalDoctorId;
                await appointment.save();
            } else {
                console.warn('⚠️ Appointment mirror skipped:', mirrored?.reason || 'unknown');
            }
        } catch (mirrorError) {
            console.warn('⚠️ Appointment mirror failed:', mirrorError.message);
        }
        
        res.status(201).json(withVideoComputed(appointment));
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
};

// Update appointment
exports.updateAppointment = async (req, res) => {
    try {
        const appointment = await Appointment.findById(req.params.id);
        
        if (!appointment) {
            return res.status(404).json({ error: 'Appointment not found' });
        }

        // Check if user has permission to update this appointment
        if (req.user.role === 'patient' && appointment.patientEmail !== req.user.email) {
            return res.status(403).json({ error: 'Not authorized to update this appointment' });
        }
        if (req.user.role === 'doctor' && appointment.doctor !== req.user.name) {
            return res.status(403).json({ error: 'Not authorized to update this appointment' });
        }

        const adminAllowed = ['patientEmail', 'patientName', 'doctor', 'doctorPortalDoctorId'];
        const commonAllowed = [
            'datetime',
            'timeSlot',
            'consultationType',
            'notes',
            'status',
            'cancellationReason',
            'consultationFee',
            'patientPhone',
            'patientAge',
        ];
        const adminVideoAllowed = [
            'videoJoinUrl',
            'videoCalendarUrl',
            'videoSessionStatus',
            'videoStartedAt',
            'videoEndedAt',
            'videoStartedByRole',
        ];
        const allowedFields = req.user.role === 'admin'
            ? [...commonAllowed, ...adminAllowed, ...adminVideoAllowed]
            : commonAllowed;

        const updates = Object.fromEntries(
            Object.entries(req.body || {}).filter(([key]) => allowedFields.includes(key))
        );

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({ error: 'No valid fields provided for update' });
        }

        Object.assign(appointment, updates);
        const timingChanged =
            Object.prototype.hasOwnProperty.call(updates, 'datetime') ||
            Object.prototype.hasOwnProperty.call(updates, 'timeSlot');
        const providedVideoJoinUrl = normalizeText(req.body?.videoJoinUrl);
        const providedVideoCalendarUrl = normalizeText(req.body?.videoCalendarUrl);

        if (updates.consultationType) {
            if (updates.consultationType === 'Video Call') {
                const video = await buildVideoLinkPayload(appointment);
                appointment.videoProvider = 'google-meet';
                appointment.videoJoinUrl = normalizeText(appointment.videoJoinUrl) || video.videoJoinUrl;
                appointment.videoCalendarUrl = normalizeText(appointment.videoCalendarUrl) || video.videoCalendarUrl;
                appointment.videoCreationSource = video.videoCreationSource || 'fallback';
                appointment.videoCreationError = video.videoCreationError || '';
                appointment.videoSessionStatus = appointment.videoSessionStatus || 'scheduled';
            } else {
                appointment.videoProvider = 'none';
                appointment.videoJoinUrl = '';
                appointment.videoCalendarUrl = '';
                appointment.videoCreationSource = 'fallback';
                appointment.videoCreationError = '';
                appointment.videoSessionStatus = 'scheduled';
                appointment.videoStartedAt = null;
                appointment.videoEndedAt = null;
                appointment.videoStartedByRole = '';
            }
        } else if (appointment.consultationType === 'Video Call' && timingChanged) {
            const regenerated = await buildVideoLinkPayload(appointment);
            appointment.videoProvider = 'google-meet';
            if (!providedVideoJoinUrl) {
                appointment.videoJoinUrl = regenerated.videoJoinUrl;
            }
            if (!providedVideoCalendarUrl) {
                appointment.videoCalendarUrl = regenerated.videoCalendarUrl;
            }
            appointment.videoCreationSource = regenerated.videoCreationSource || 'fallback';
            appointment.videoCreationError = regenerated.videoCreationError || '';
            appointment.videoSessionStatus = appointment.videoSessionStatus || 'scheduled';
        }
        await appointment.save();

        try {
            const mirrored = await mirrorUpdateToDoctorPortal(appointment, updates);
            if (!mirrored?.ok && mirrored?.reason) {
                console.warn('⚠️ Appointment mirror update skipped:', mirrored.reason);
            }
        } catch (mirrorError) {
            console.warn('⚠️ Appointment mirror update failed:', mirrorError.message);
        }
        
        res.json(withVideoComputed(appointment));
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
};

exports.getVideoAppointments = async (req, res) => {
    try {
        let query = {
            consultationType: 'Video Call',
            status: { $in: ['upcoming', 'completed'] },
        };

        if (req.user.role === 'patient') {
            query.patientEmail = req.user.email;
        } else if (req.user.role === 'doctor') {
            query.doctor = req.user.name;
        }

        const items = await Appointment.find(query).sort({ datetime: 1 });
        res.json(items.map(withVideoComputed));
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.startVideoSession = async (req, res) => {
    try {
        const appointment = await Appointment.findById(req.params.id);
        if (!appointment) {
            return res.status(404).json({ error: 'Appointment not found' });
        }

        if (req.user.role === 'patient' && appointment.patientEmail !== req.user.email) {
            return res.status(403).json({ error: 'Not authorized to start this consultation' });
        }
        if (req.user.role === 'doctor' && appointment.doctor !== req.user.name) {
            return res.status(403).json({ error: 'Not authorized to start this consultation' });
        }

        if (appointment.consultationType !== 'Video Call') {
            return res.status(400).json({ error: 'This appointment is not a video consultation' });
        }

        if (appointment.status !== 'upcoming') {
            return res.status(400).json({ error: 'Only upcoming appointments can start video consultation' });
        }

        if (!isJoinWindowOpen(appointment.datetime)) {
            return res.status(400).json({
                error: 'Video consultation can be started 10 minutes before scheduled time until 60 minutes after start',
            });
        }

        if (!normalizeText(appointment.videoJoinUrl)) {
            const generated = await buildVideoLinkPayload(appointment);
            appointment.videoProvider = generated.videoProvider;
            appointment.videoJoinUrl = generated.videoJoinUrl;
            appointment.videoCalendarUrl = generated.videoCalendarUrl;
            appointment.videoCreationSource = generated.videoCreationSource || 'fallback';
            appointment.videoCreationError = generated.videoCreationError || '';
        }

        appointment.videoSessionStatus = 'active';
        appointment.videoStartedAt = appointment.videoStartedAt || new Date();
        appointment.videoStartedByRole = req.user.role || 'system';
        await appointment.save();

        try {
            const mirrored = await mirrorUpdateToDoctorPortal(appointment, {
                videoProvider: appointment.videoProvider,
                videoJoinUrl: appointment.videoJoinUrl,
                videoCalendarUrl: appointment.videoCalendarUrl,
                videoSessionStatus: appointment.videoSessionStatus,
                videoStartedAt: appointment.videoStartedAt,
                videoStartedByRole: appointment.videoStartedByRole,
            });
            if (!mirrored?.ok && mirrored?.reason) {
                console.warn('⚠️ Video session mirror update skipped:', mirrored.reason);
            }
        } catch (mirrorError) {
            console.warn('⚠️ Video session mirror update failed:', mirrorError.message);
        }

        return res.status(200).json(withVideoComputed(appointment));
    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
};

exports.getVideoIntegrationStatus = async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Admin access required' });
        }

        const status = getGoogleMeetConfigStatus();
        return res.json({
            ...status,
            note: 'If videoCreationSource is fallback on new appointments, check calendar sharing and credentials.',
        });
    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
};

// Delete appointment
exports.deleteAppointment = async (req, res) => {
    try {
        const appointment = await Appointment.findById(req.params.id);
        
        if (!appointment) {
            return res.status(404).json({ error: 'Appointment not found' });
        }

        // Check if user has permission to delete this appointment
        if (req.user.role === 'patient' && appointment.patientEmail !== req.user.email) {
            return res.status(403).json({ error: 'Not authorized to delete this appointment' });
        }
        if (req.user.role === 'doctor' && appointment.doctor !== req.user.name) {
            return res.status(403).json({ error: 'Not authorized to delete this appointment' });
        }

        try {
            const mirrored = await mirrorDeleteToDoctorPortal(appointment);
            if (!mirrored?.ok && mirrored?.reason) {
                console.warn('⚠️ Appointment mirror delete skipped:', mirrored.reason);
            }
        } catch (mirrorError) {
            console.warn('⚠️ Appointment mirror delete failed:', mirrorError.message);
        }

        await appointment.deleteOne();
        res.json({ message: 'Appointment deleted successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};
