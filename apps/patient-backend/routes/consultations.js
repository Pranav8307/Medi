const express = require('express');
const { auth } = require('../middleware/auth');
const { createRecording, listRecordings } = require('../controllers/consultationController');

const router = express.Router();

router.use(auth);
router.get('/recordings', listRecordings);
router.post('/recordings', createRecording);

module.exports = router;
