const express = require('express');
const { auth } = require('../middleware/auth');
const { voiceCommand } = require('../controllers/voiceController');

const router = express.Router();

router.use(auth);
router.post('/', voiceCommand);

module.exports = router;
