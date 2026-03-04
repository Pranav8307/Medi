const express = require('express');
const GroqService = require('../services/groqServices');
const { parseCommandFromText } = require('../services/parse_voice');
const pythonAiService = require('../services/pythonAiService');

const router = express.Router();

let groqService = null;
try {
  groqService = new GroqService();
} catch (err) {
  console.warn(
    '⚠️  GroqService is disabled because GROQ_API_KEY is not configured. /api/ai responses will be basic only.'
  );
}

// Process message with Groq AI
router.post('/process-message', async (req, res) => {
  try {
    const { message, command } = req.body;

    if (!message) {
      return res.status(400).json({
        success: false,
        error: 'Message is required'
      });
    }

    console.log(`🤖 Processing message: '${message}'`);

    if (!groqService) {
      return res.json({
        success: true,
        data: {
          text: 'AI processing is not configured on this server yet.',
          shouldListen: true,
          action: 'conversation'
        }
      });
    }

    const response = await groqService.processMessage(message, command, 'http-api');

    res.json({
      success: true,
      data: {
        text: response.text,
        shouldListen: response.shouldListen,
        action: response.action,
        contactName: response.contactName,
        phoneNumber: response.phoneNumber
      }
    });
  } catch (error) {
    console.error('❌ Error processing message:', error.message);
    res.status(500).json({
      success: false,
      error: `Message processing failed: ${error.message}`
    });
  }
});

// Parse voice command from transcript
router.post('/parse-command', (req, res) => {
  try {
    const { transcript } = req.body;

    if (!transcript) {
      return res.status(400).json({
        success: false,
        error: 'Transcript is required'
      });
    }

    console.log(`🎯 Parsing command from: '${transcript}'`);

    const command = parseCommandFromText(transcript);

    res.json({
      success: true,
      data: command
    });
  } catch (error) {
    console.error('❌ Error parsing command:', error.message);
    res.status(500).json({
      success: false,
      error: `Command parsing failed: ${error.message}`
    });
  }
});

// Get AI suggestions for a contact (stubbed for now)
router.get('/suggestions/:contact_id', async (req, res) => {
  try {
    const { contact_id } = req.params;
    const suggestions = await groqService.getSuggestions(contact_id);

    res.json({
      success: true,
      data: suggestions
    });
  } catch (error) {
    console.error('❌ Error getting suggestions:', error.message);
    res.status(500).json({
      success: false,
      error: `Suggestions error: ${error.message}`
    });
  }
});

// Get contact insights (stubbed for now)
router.get('/contact-insights/:contact_id', async (req, res) => {
  try {
    const { contact_id } = req.params;
    const insights = await groqService.getContactInsights(contact_id);

    res.json({
      success: true,
      data: insights
    });
  } catch (error) {
    console.error('❌ Error getting insights:', error.message);
    res.status(500).json({
      success: false,
      error: `Insights error: ${error.message}`
    });
  }
});

// Health check
router.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'ai-processor',
    message: 'Ready to process AI messages'
  });
});

router.get('/python-health', async (req, res) => {
  try {
    const data = await pythonAiService.health();
    res.json({ success: true, data });
  } catch (error) {
    res.status(502).json({
      success: false,
      error: `Python AI service unavailable: ${error.message}`
    });
  }
});

router.post('/triage-python', async (req, res) => {
  try {
    const { text } = req.body;
    if (!text) {
      return res.status(400).json({ success: false, error: 'text is required' });
    }

    const data = await pythonAiService.triage(text);
    return res.json({ success: true, data });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: `Python triage failed: ${error.message}`
    });
  }
});

router.post('/diagnostics-explain-python', async (req, res) => {
  try {
    const payload = req.body || {};
    if (!payload.test || !payload.result) {
      return res.status(400).json({
        success: false,
        error: 'test and result are required'
      });
    }

    const data = await pythonAiService.explainDiagnostic(payload);
    return res.json({ success: true, data });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: `Python diagnostics explanation failed: ${error.message}`
    });
  }
});

module.exports = router;