import * as Speech from 'expo-speech';
import { Platform } from 'react-native';
import { request } from './httpClient';

export function processAiMessage(message) {
  return request('/ai/process-message', {
    method: 'POST',
    body: { message },
  });
}

export function parseVoiceCommand(transcript) {
  return request('/ai/parse-command', {
    method: 'POST',
    body: { transcript },
  });
}

export function triageWithPython(text) {
  return request('/ai/triage-python', {
    method: 'POST',
    body: { text },
  });
}

export function explainDiagnosticWithPython(payload) {
  return request('/ai/diagnostics-explain-python', {
    method: 'POST',
    body: payload,
  });
}

export async function speak(text) {
  if (!text) return false;

  try {
    if (
      Platform.OS === 'web' &&
      typeof window !== 'undefined' &&
      'speechSynthesis' in window
    ) {
      window.speechSynthesis.cancel();
      const utterance = new window.SpeechSynthesisUtterance(text);
      utterance.lang = 'en-US';
      utterance.pitch = 1.0;
      utterance.rate = 0.95;
      window.speechSynthesis.speak(utterance);
      return true;
    }

    Speech.stop();
    Speech.speak(text, {
      language: 'en-US',
      pitch: 1.0,
      rate: 0.95,
    });
    return true;
  } catch (error) {
    return false;
  }
}

export function stopSpeaking() {
  try {
    if (
      Platform.OS === 'web' &&
      typeof window !== 'undefined' &&
      'speechSynthesis' in window
    ) {
      window.speechSynthesis.cancel();
      return;
    }

    Speech.stop();
  } catch (error) {
    // ignore stop failures
  }
}
