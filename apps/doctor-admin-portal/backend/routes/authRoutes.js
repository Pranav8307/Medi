import express from 'express';
import { adminLogin, doctorLogin, doctorRegister, logout, seedAdmin } from '../controllers/authController.js';

const router = express.Router();

router.post('/admin/login', adminLogin);
router.post('/doctor/login', doctorLogin);
router.post('/doctor/register', doctorRegister);
router.post('/logout', logout);
router.post('/seed-admin', seedAdmin);

export default router;
