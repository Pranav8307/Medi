import express from 'express';
import { verifyAdmin, verifyDoctor, verifyToken } from '../middleware/authMiddleware.js';
import {
  getMyNotifications,
  markNotificationRead,
  adminSendDoctorMessage,
} from '../controllers/notificationController.js';

const router = express.Router();

// Current user notifications (admin/doctor/patient if needed)
router.get('/me', verifyToken, getMyNotifications);
router.patch('/:id/read', verifyToken, markNotificationRead);

// Admin messaging
router.post('/admin/send-doctor', verifyAdmin, adminSendDoctorMessage);

export default router;

