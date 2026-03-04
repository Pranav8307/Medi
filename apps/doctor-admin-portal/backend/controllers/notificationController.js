import Notification from '../models/Notification.js';
import Doctor from '../models/Doctor.js';
import { asyncHandler, ApiError } from '../utils/errors.js';

export const getMyNotifications = asyncHandler(async (req, res) => {
  const userId = req.user?.id;
  const role = req.user?.role;

  if (!userId || !role) {
    throw new ApiError(401, 'Unauthorized');
  }

  const { page = 1, limit = 20, unread } = req.query;
  const skip = (page - 1) * limit;

  const query = {
    recipientUserId: userId,
    recipientRole: role,
    ...(unread === 'true' ? { readAt: null } : {}),
  };

  const items = await Notification.find(query)
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(Number(limit));

  const total = await Notification.countDocuments(query);

  res.status(200).json({
    success: true,
    message: 'Notifications retrieved',
    data: items,
    pagination: {
      total,
      pages: Math.ceil(total / limit),
      currentPage: Number(page),
    },
  });
});

export const markNotificationRead = asyncHandler(async (req, res) => {
  const userId = req.user?.id;
  const role = req.user?.role;
  const { id } = req.params;

  const notif = await Notification.findOneAndUpdate(
    { _id: id, recipientUserId: userId, recipientRole: role },
    { readAt: new Date() },
    { new: true }
  );

  if (!notif) {
    throw new ApiError(404, 'Notification not found');
  }

  res.status(200).json({
    success: true,
    message: 'Notification marked as read',
    data: notif,
  });
});

// Admin can send direct message to a doctor (by doctorId)
export const adminSendDoctorMessage = asyncHandler(async (req, res) => {
  const senderUserId = req.user?.id || null;
  const { doctorId, title, message, severity = 'info' } = req.body;

  if (!doctorId || !title || !message) {
    throw new ApiError(400, 'doctorId, title, and message are required');
  }

  const doctor = await Doctor.findById(doctorId).populate('userId', '_id name email');
  if (!doctor?.userId?._id) {
    throw new ApiError(404, 'Doctor not found');
  }

  const notif = await Notification.create({
    senderUserId,
    recipientUserId: doctor.userId._id,
    recipientRole: 'doctor',
    category: 'MESSAGE',
    title,
    message,
    severity,
    metadata: { doctorId: doctor._id },
  });

  res.status(201).json({
    success: true,
    message: 'Message sent to doctor',
    data: notif,
  });
});

