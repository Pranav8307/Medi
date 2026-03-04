const dotenv = require('dotenv');

// Load environment variables
dotenv.config();

class Config {
  static get DEEPGRAM_API_KEY() {
    return process.env.DEEPGRAM_API_KEY;
  }

  static get GROQ_API_KEY() {
    return process.env.GROQ_API_KEY;
  }

  static get N8N_WEBHOOK_URL() {
    return process.env.N8N_WEBHOOK_URL;
  }

  static get PYTHON_AI_URL() {
    return process.env.PYTHON_AI_URL || 'http://127.0.0.1:8000';
  }

  static validate() {
    const missing = [];

    if (!this.DEEPGRAM_API_KEY) {
      missing.push('DEEPGRAM_API_KEY');
    }
    if (!this.GROQ_API_KEY) {
      missing.push('GROQ_API_KEY');
    }

    if (missing.length > 0) {
      console.warn(
        `⚠️  Missing optional environment variables: ${missing.join(
          ', '
        )} - AI voice features will be disabled until these are set.`
      );
      return;
    }

    console.log('✅ All environment variables loaded successfully');
    console.log(`   DEEPGRAM_API_KEY: ${this.DEEPGRAM_API_KEY.substring(0, 10)}...`);
    console.log(`   GROQ_API_KEY: ${this.GROQ_API_KEY.substring(0, 10)}...`);
  }
}

// Validate configuration on import (non-fatal if missing keys)
Config.validate();

module.exports = Config;