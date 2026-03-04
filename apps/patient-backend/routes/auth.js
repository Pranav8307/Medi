const express = require('express');
const authController = require('../controllers/authController');
const userController = require('../controllers/userController');
const validate = require('../middleware/validation');
const { auth } = require('../middleware/auth');

const router = express.Router();

// Register new user
router.post('/register', validate('register'), authController.register);

// Login
router.post('/login', validate('login'), authController.login);

// Current authenticated user profile
router.get('/me', auth, userController.getProfile);

// Active doctors list
router.get('/doctors', auth, userController.getDoctors);

// Logout current device
router.post('/logout', auth, authController.logout);

// Logout all devices
router.post('/logout-all', auth, authController.logoutAll);

module.exports = router;

