const axios = require('axios');
const Config = require('../config/configure');

class IntentEngineClient {
  constructor() {
    this.baseUrl = Config.PYTHON_AI_URL;
  }

  async interpret({ text, sessionId }) {
    const { data } = await axios.post(
      `${this.baseUrl}/voice/interpret`,
      {
        text,
        session_id: sessionId,
      },
      {
        headers: { 'Content-Type': 'application/json' },
        timeout: 12000,
      }
    );

    return data;
  }
}

module.exports = new IntentEngineClient();
