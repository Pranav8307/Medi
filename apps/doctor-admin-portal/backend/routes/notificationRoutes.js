import express from 'express';
import { verifyAdmin, verifyToken } from '../middleware/authMiddleware.js';
import {
  getMyNotifications,
  getUnreadCount,
  markNotificationRead,
  adminSendDoctorMessage,
  doctorSendAdminMessage,
  replyToNotification,
} from '../controllers/notificationController.js';

const router = express.Router();

// Current user notifications (admin/doctor/patient if needed)
router.get('/me', verifyToken, getMyNotifications);
router.get('/me/unread-count', verifyToken, getUnreadCount);
router.patch('/:id/read', verifyToken, markNotificationRead);
router.post('/:id/reply', verifyToken, replyToNotification);

// Admin messaging
router.post('/admin/send-doctor', verifyAdmin, adminSendDoctorMessage);

// Doctor messaging
router.post('/doctor/send-admin', verifyToken, doctorSendAdminMessage);

export default router;

