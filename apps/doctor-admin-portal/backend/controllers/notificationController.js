import Notification from '../models/Notification.js';
import Doctor from '../models/Doctor.js';
import User from '../models/User.js';
import { asyncHandler, ApiError } from '../utils/errors.js';

export const getMyNotifications = asyncHandler(async (req, res) => {
  const userId = req.user?.id;
  const role = String(req.user?.role || '').toLowerCase();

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
    .populate('senderUserId', 'name email role')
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

export const getUnreadCount = asyncHandler(async (req, res) => {
  const userId = req.user?.id;
  const role = String(req.user?.role || '').toLowerCase();

  if (!userId || !role) {
    throw new ApiError(401, 'Unauthorized');
  }

  const unreadCount = await Notification.countDocuments({
    recipientUserId: userId,
    recipientRole: role,
    readAt: null,
  });

  res.status(200).json({
    success: true,
    message: 'Unread count retrieved',
    data: { count: unreadCount },
  });
});

export const markNotificationRead = asyncHandler(async (req, res) => {
  const userId = req.user?.id;
  const role = String(req.user?.role || '').toLowerCase();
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

export const markAllNotificationsRead = asyncHandler(async (req, res) => {
  const userId = req.user?.id;
  const role = String(req.user?.role || '').toLowerCase();

  if (!userId || !role) {
    throw new ApiError(401, 'Unauthorized');
  }

  const result = await Notification.updateMany(
    { recipientUserId: userId, recipientRole: role, readAt: null },
    { $set: { readAt: new Date() } }
  );

  res.status(200).json({
    success: true,
    message: 'All notifications marked as read',
    data: { modifiedCount: result.modifiedCount || 0 },
  });
});

export const clearMyNotifications = asyncHandler(async (req, res) => {
  const userId = req.user?.id;
  const role = String(req.user?.role || '').toLowerCase();

  if (!userId || !role) {
    throw new ApiError(401, 'Unauthorized');
  }

  const result = await Notification.deleteMany({
    recipientUserId: userId,
    recipientRole: role,
  });

  res.status(200).json({
    success: true,
    message: 'All notifications cleared',
    data: { deletedCount: result.deletedCount || 0 },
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

// Doctor can send message to admins
export const doctorSendAdminMessage = asyncHandler(async (req, res) => {
  const senderUserId = req.user?.id || null;
  const normalizedRole = String(req.user?.role || '').toLowerCase();
  if (normalizedRole !== 'doctor') {
    throw new ApiError(403, 'Doctor access required');
  }

  let doctorId = req.user?.doctorId || null;
  if (!doctorId && senderUserId) {
    const doctor = await Doctor.findOne({ userId: senderUserId }).select('_id');
    doctorId = doctor?._id || null;
  }

  const { title, message, severity = 'info' } = req.body;

  if (!title || !message) {
    throw new ApiError(400, 'title and message are required');
  }

  const admins = await User.find({ role: 'admin' }).select('_id');
  if (!admins.length) {
    throw new ApiError(404, 'No admin users found');
  }

  const payload = admins.map((admin) => ({
    senderUserId,
    recipientUserId: admin._id,
    recipientRole: 'admin',
    category: 'MESSAGE',
    title,
    message,
    severity,
    metadata: { doctorId, fromRole: 'doctor' },
  }));

  const created = await Notification.insertMany(payload);

  res.status(201).json({
    success: true,
    message: 'Message sent to admin',
    data: created,
  });
});

// Reply to a notification (admin <-> doctor)
export const replyToNotification = asyncHandler(async (req, res) => {
  const userId = req.user?.id;
  const role = req.user?.role;
  const doctorId = req.user?.doctorId || null;
  const { id } = req.params;
  const { message, severity = 'info' } = req.body;

  if (!message || !String(message).trim()) {
    throw new ApiError(400, 'message is required');
  }

  const original = await Notification.findById(id);
  if (!original) {
    throw new ApiError(404, 'Original notification not found');
  }

  // User can reply if they received the original or sent it.
  const canReply =
    String(original.recipientUserId) === String(userId) ||
    String(original.senderUserId || '') === String(userId);

  if (!canReply) {
    throw new ApiError(403, 'You are not allowed to reply to this message');
  }

  const title = original.title ? `Re: ${original.title}` : 'Reply';

  if (role === 'admin') {
    let targetDoctorUserId = original.senderUserId || null;

    if (!targetDoctorUserId && original.metadata?.doctorId) {
      const doctor = await Doctor.findById(original.metadata.doctorId).select('userId');
      targetDoctorUserId = doctor?.userId || null;
    }

    if (!targetDoctorUserId) {
      throw new ApiError(400, 'Cannot determine doctor recipient for this reply');
    }

    const reply = await Notification.create({
      senderUserId: userId,
      recipientUserId: targetDoctorUserId,
      recipientRole: 'doctor',
      category: 'MESSAGE',
      title,
      message: String(message).trim(),
      severity,
      metadata: { replyToNotificationId: original._id, fromRole: 'admin', doctorId: original.metadata?.doctorId || null },
    });

    return res.status(201).json({
      success: true,
      message: 'Reply sent to doctor',
      data: reply,
    });
  }

  // doctor reply -> send to all admins if sender is unknown, else send to original sender admin
  const recipientAdminIds = [];
  if (original.senderUserId) {
    recipientAdminIds.push(original.senderUserId);
  } else {
    const admins = await User.find({ role: 'admin' }).select('_id');
    admins.forEach((a) => recipientAdminIds.push(a._id));
  }

  if (!recipientAdminIds.length) {
    throw new ApiError(404, 'No admin recipient found for reply');
  }

  const replyPayload = recipientAdminIds.map((adminId) => ({
    senderUserId: userId,
    recipientUserId: adminId,
    recipientRole: 'admin',
    category: 'MESSAGE',
    title,
    message: String(message).trim(),
    severity,
    metadata: { replyToNotificationId: original._id, fromRole: 'doctor', doctorId },
  }));

  const created = await Notification.insertMany(replyPayload);

  return res.status(201).json({
    success: true,
    message: 'Reply sent to admin',
    data: created,
  });
});

