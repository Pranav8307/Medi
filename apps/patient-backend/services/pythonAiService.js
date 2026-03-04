const axios = require('axios');
const Config = require('../config/configure');

class PythonAiService {
  constructor() {
    this.baseUrl = Config.PYTHON_AI_URL;
  }

  async health() {
    const { data } = await axios.get(`${this.baseUrl}/health`, {
      timeout: 6000,
    });
    return data;
  }

  async triage(text) {
    const { data } = await axios.post(
      `${this.baseUrl}/triage`,
      { text },
      {
        headers: { 'Content-Type': 'application/json' },
        timeout: 10000,
      }
    );
    return data;
  }

  async explainDiagnostic(payload) {
    const { data } = await axios.post(`${this.baseUrl}/diagnostics/explain`, payload, {
      headers: { 'Content-Type': 'application/json' },
      timeout: 10000,
    });
    return data;
  }
}

module.exports = new PythonAiService();
