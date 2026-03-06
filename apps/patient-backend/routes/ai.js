const express = require('express');
const GroqService = require('../services/groqServices');
const { parseCommandFromText } = require('../services/parse_voice');
const pythonAiService = require('../services/pythonAiService');
const { auth } = require('../middleware/auth');
const User = require('../models/user');
const EmergencyAlert = require('../models/emergencyAlert');

const router = express.Router();

const SPECIALTY_HINTS = [
  { specialty: 'cardiology', keywords: ['chest pain', 'blood pressure', 'heart', 'palpitation', 'cardiac'] },
  { specialty: 'neurology', keywords: ['headache', 'migraine', 'dizziness', 'seizure', 'numbness'] },
  { specialty: 'pediatrics', keywords: ['child', 'infant', 'kid', 'baby'] },
  { specialty: 'dermatology', keywords: ['skin', 'rash', 'acne', 'itching', 'eczema'] },
  { specialty: 'orthopedics', keywords: ['joint', 'bone', 'fracture', 'back pain', 'knee'] },
  { specialty: 'ent', keywords: ['ear', 'nose', 'throat', 'sinus', 'hearing'] },
  { specialty: 'psychiatry', keywords: ['anxiety', 'depression', 'stress', 'panic', 'sleep'] },
  { specialty: 'general medicine', keywords: ['fever', 'cough', 'fatigue', 'weakness', 'infection'] },
];

function normalizeText(value) {
  return String(value || '').trim();
}

function severityFromUrgency(urgency) {
  const value = Number(urgency || 0);
  if (value >= 0.85) return 'critical';
  if (value >= 0.65) return 'high';
  if (value >= 0.4) return 'medium';
  return 'low';
}

function detectSpecialtyFromText(input) {
  const text = normalizeText(input).toLowerCase();
  if (!text) return 'general medicine';

  const matched = SPECIALTY_HINTS.find((entry) =>
    entry.keywords.some((keyword) => text.includes(keyword))
  );

  return matched?.specialty || 'general medicine';
}

function buildNearbyHospitalLink(locationLabel) {
  const q = encodeURIComponent(`${locationLabel || 'near me'} hospitals emergency`);
  return `https://www.google.com/maps/search/?api=1&query=${q}`;
}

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

router.post('/risk-warning', auth, async (req, res) => {
  try {
    const payload = req.body || {};
    const symptoms = normalizeText(payload.symptoms);
    const history = normalizeText(payload.history);
    const diagnostics = Array.isArray(payload.diagnostics) ? payload.diagnostics : [];

    if (!symptoms && !history && diagnostics.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Provide symptoms, history, or diagnostics for risk analysis',
      });
    }

    const abnormalDiagnostics = diagnostics.filter((item) =>
      /abnormal|critical|high|positive/i.test(String(item?.status || item?.result || ''))
    );

    const triageText = [
      symptoms ? `Symptoms: ${symptoms}` : '',
      history ? `History: ${history}` : '',
      abnormalDiagnostics.length
        ? `Diagnostics: ${abnormalDiagnostics
            .slice(0, 5)
            .map((item) => `${item.test || 'test'}=${item.result || item.status || 'flagged'}`)
            .join('; ')}`
        : '',
    ]
      .filter(Boolean)
      .join('\n');

    let triage = null;
    try {
      triage = await pythonAiService.triage(triageText || symptoms || history);
    } catch (error) {
      triage = null;
    }

    const urgency = Number(triage?.urgency || 0);
    const severity = severityFromUrgency(urgency);
    const recommendationSpecialty = detectSpecialtyFromText(
      `${symptoms} ${history} ${(triage?.matched_conditions || []).join(' ')}`
    );

    const warnings = [];
    if (severity === 'critical') {
      warnings.push('Critical risk pattern detected. Seek urgent care now.');
    } else if (severity === 'high') {
      warnings.push('High risk trend detected. Book a doctor consultation soon.');
    } else if (severity === 'medium') {
      warnings.push('Moderate risk trend detected. Monitor closely for 24-48 hours.');
    } else {
      warnings.push('Current risk appears low. Continue routine monitoring.');
    }

    if (abnormalDiagnostics.length > 0) {
      warnings.push(`${abnormalDiagnostics.length} diagnostic item(s) look abnormal and need review.`);
    }

    const nextSteps = [
      'Track symptoms every 6-8 hours',
      `Consult a ${recommendationSpecialty} specialist if symptoms persist`,
      'Use Emergency SOS immediately if severe pain, breathing difficulty, or fainting occurs',
    ];

    return res.json({
      success: true,
      data: {
        severity,
        urgency,
        action: triage?.action || 'monitor',
        conditions: triage?.matched_conditions || [],
        warnings,
        nextSteps,
        recommendedSpecialty: recommendationSpecialty,
        triageSummary: triage?.summary || null,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: `Risk warning failed: ${error.message}`,
    });
  }
});

router.post('/recommend-doctors', auth, async (req, res) => {
  try {
    const { symptoms = '', specialization = '', limit = 5 } = req.body || {};
    const inferredSpecialty = detectSpecialtyFromText(`${symptoms} ${specialization}`);
    const normalizedLimit = Math.min(Math.max(Number(limit) || 5, 1), 20);

    const allDoctors = await User.find({ role: 'doctor', active: true })
      .select('name email specialization phoneNumber profileImage')
      .sort({ createdAt: -1 })
      .lean();

    const scored = allDoctors.map((doctor) => {
      const docSpecialty = normalizeText(doctor.specialization).toLowerCase();
      let score = 1;

      if (docSpecialty.includes(inferredSpecialty)) score += 6;
      if (inferredSpecialty.includes('general') && docSpecialty) score += 2;
      if (normalizeText(symptoms) && docSpecialty.includes('medicine')) score += 1;

      return {
        ...doctor,
        recommendationScore: score,
      };
    });

    const topDoctors = scored
      .sort((a, b) => b.recommendationScore - a.recommendationScore)
      .slice(0, normalizedLimit)
      .map((doctor) => ({
        id: String(doctor._id),
        name: doctor.name,
        specialization: doctor.specialization || 'General Medicine',
        email: doctor.email,
        phoneNumber: doctor.phoneNumber || '',
        profileImage: doctor.profileImage || '',
      }));

    return res.json({
      success: true,
      data: {
        inferredSpecialty,
        doctors: topDoctors,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: `Doctor recommendation failed: ${error.message}`,
    });
  }
});

router.post('/sos', auth, async (req, res) => {
  try {
    const payload = req.body || {};
    const patient = req.user;

    const alert = await EmergencyAlert.create({
      patientUserId: patient?._id || null,
      patientName: normalizeText(payload.patientName) || patient?.name || 'Patient',
      patientEmail: normalizeText(payload.patientEmail) || patient?.email || 'unknown@example.com',
      patientPhone: normalizeText(payload.patientPhone) || patient?.phoneNumber || '',
      emergencyType: normalizeText(payload.emergencyType).toLowerCase() || 'medical',
      severity: normalizeText(payload.severity).toLowerCase() || 'high',
      symptoms: normalizeText(payload.symptoms),
      locationLabel: normalizeText(payload.locationLabel),
      emergencyContactName: normalizeText(payload.emergencyContactName),
      emergencyContactPhone: normalizeText(payload.emergencyContactPhone),
      status: 'triggered',
    });

    const locationLabel = normalizeText(payload.locationLabel) || 'near me';

    return res.status(201).json({
      success: true,
      data: {
        alertId: String(alert._id),
        status: alert.status,
        message: 'Emergency SOS triggered. Contact emergency services immediately if condition is severe.',
        emergencyCallNumber: '112',
        nearbyHospitalUrl: buildNearbyHospitalLink(locationLabel),
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: `SOS trigger failed: ${error.message}`,
    });
  }
});

module.exports = router;
