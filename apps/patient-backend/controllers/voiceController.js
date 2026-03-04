const voiceService = require('../services/voiceService');

exports.voiceCommand = async (req, res) => {
  try {
    const { text } = req.body || {};

    if (!text || !String(text).trim()) {
      return res.status(400).json({
        success: false,
        error: 'text is required',
      });
    }

    const data = await voiceService.processVoiceCommand({
      user: req.user,
      text,
    });

    return res.json({
      success: true,
      data,
    });
  } catch (error) {
    console.error('❌ voiceCommand failed:', error.message);
    return res.status(500).json({
      success: false,
      error: `Voice command failed: ${error.message}`,
    });
  }
};
