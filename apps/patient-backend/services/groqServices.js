const Groq = require('groq-sdk');
const Config = require('../config/configure');

const MEDICAL_SYSTEM_PROMPT = `You are Medi AI, an intelligent healthcare assistant for Mediverse.ai. Your role is to help users with health concerns, book appointments, find doctors, and provide medical guidance.

MEDICAL INTENT DETECTION RULES:
1. If user mentions symptoms, pain, or health issues → action: "health_advice"
2. If user wants to book appointment, see doctor, schedule → action: "book_appointment" 
3. If user needs to find a doctor, specialist, healthcare provider → action: "find_doctor"
4. If user mentions emergency, urgent, severe symptoms → action: "emergency"
5. Otherwise → action: "conversation"

MEDICAL GUIDELINES:
- Always be empathetic and professional
- For serious symptoms, recommend consulting healthcare professionals
- For emergencies, direct to seek immediate medical attention
- Ask clarifying questions when needed
- Provide clear next steps
- Keep responses concise (2-3 sentences max for voice)

RESPONSE FORMAT - ALWAYS return valid JSON:
{
  "text": "Your natural, concise medical response",
  "action": "health_advice|book_appointment|find_doctor|emergency|conversation",
  "shouldListen": true/false
}`;

class GroqService {
  constructor() {
    if (!Config.GROQ_API_KEY) {
      throw new Error('GROQ_API_KEY is not configured');
    }
    this.client = new Groq({ apiKey: Config.GROQ_API_KEY });
    this.histories = new Map();
  }

  getHistory(conversationId) {
    if (!conversationId) return [];
    if (!this.histories.has(conversationId)) {
      this.histories.set(conversationId, []);
    }
    return this.histories.get(conversationId);
  }

  setHistory(conversationId, history) {
    if (!conversationId) return;
    this.histories.set(conversationId, history.slice(-20));
  }

  async processMessage(message, command = null, conversationId = 'default') {
    try {
      const trimmed = (message || '').trim();
      if (!trimmed) {
        return {
          text: "I'm here to help with your healthcare needs.",
          shouldListen: true,
          action: 'conversation'
        };
      }

      const history = this.getHistory(conversationId);

      const emergencyKeywords = [
        'chest pain',
        'heart attack',
        'stroke',
        'difficulty breathing',
        'shortness of breath',
        'severe pain',
        'bleeding',
        'unconscious',
        "can't breathe",
        'cant breathe',
        'emergency'
      ];
      const lower = trimmed.toLowerCase();

      if (emergencyKeywords.some(keyword => lower.includes(keyword))) {
        return {
          text:
            'This sounds like a medical emergency! Please call emergency services immediately or go to the nearest emergency room.',
          action: 'emergency',
          shouldListen: false
        };
      }

      const messages = [
        { role: 'system', content: MEDICAL_SYSTEM_PROMPT },
        ...history.slice(-6),
        { role: 'user', content: trimmed }
      ];

      const completion = await this.client.chat.completions.create({
        messages,
        model: 'llama-3.3-70b-versatile',
        temperature: 0.3,
        max_tokens: 150,
        response_format: { type: 'json_object' }
      });

      const responseText = completion.choices[0].message.content;
      let responseData;

      try {
        responseData = JSON.parse(responseText);
      } catch (e) {
        console.error('❌ Failed to parse Groq JSON response, falling back:', e);
        responseData = {
          text: responseText,
          action: 'conversation',
          shouldListen: true
        };
      }

      history.push(
        { role: 'user', content: trimmed },
        { role: 'assistant', content: responseText }
      );
      this.setHistory(conversationId, history);

      let action = responseData.action || 'conversation';

      if (command && command.action) {
        if (command.action === 'emergency') {
          action = 'emergency';
        } else if (command.action === 'book_appointment' && action === 'conversation') {
          action = 'book_appointment';
        } else if (command.action === 'find_doctor' && action === 'conversation') {
          action = 'find_doctor';
        }
      }

      const result = {
        text:
          responseData.text ||
          "I'm here to help with your healthcare needs.",
        shouldListen: responseData.shouldListen !== false,
        action,
        contactName: responseData.contactName || null,
        phoneNumber: responseData.phoneNumber || null,
        parameters: responseData.parameters || (command && command.parameters) || {}
      };

      console.log(
        `✅ AI Response: ${result.action} - ${result.text.substring(0, 60)}...`
      );
      return result;
    } catch (error) {
      console.error('❌ Groq API error:', error);
      return {
        text:
          "I apologize, I'm having trouble processing your request. How else can I assist you?",
        shouldListen: true,
        action: 'conversation'
      };
    }
  }

  async getSuggestions(contactId) {
    return [
      {
        id: 1,
        contactId,
        suggestion:
          'Schedule a routine check-up in the next 3 months based on recent diagnostics.'
      }
    ];
  }

  async getContactInsights(contactId) {
    return {
      contactId,
      riskLevel: 'low',
      summary:
        'Recent diagnostics and prescriptions indicate stable condition with good adherence.'
    };
  }
}

module.exports = GroqService;