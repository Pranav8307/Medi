const express = require('express');
const { auth } = require('../middleware/auth');
const { seedDemoData } = require('../controllers/demoController');

const router = express.Router();

router.use(auth);
router.post('/seed', seedDemoData);

module.exports = router;
