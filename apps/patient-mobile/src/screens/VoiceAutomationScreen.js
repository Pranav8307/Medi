import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import ScreenLayout from '../components/ScreenLayout';
import GlassCard from '../components/GlassCard';
import GlowButton from '../components/GlowButton';
import { typography } from '../theme/typography';
import { useAuth } from '../context/AuthContext';
import { sendVoiceCommand } from '../services/voiceAutomationService';
import { speak } from '../services/aiService';
import { useTheme } from '../context/ThemeContext';

let SpeechRecognitionModule = null;
let useSpeechRecognitionEvent = () => {};

try {
  const speechRecognitionPackage = require('expo-speech-recognition');
  SpeechRecognitionModule = speechRecognitionPackage.ExpoSpeechRecognitionModule;
  useSpeechRecognitionEvent = speechRecognitionPackage.useSpeechRecognitionEvent;
} catch (error) {
  SpeechRecognitionModule = null;
  useSpeechRecognitionEvent = () => {};
}

function MessageBubble({ item, styles }) {
  const isUser = item.role === 'user';
  return (
    <View style={[styles.msgBubble, isUser ? styles.msgUser : styles.msgAssistant]}>
      <Text style={styles.msgRole}>{isUser ? 'You' : 'Voice AI'}</Text>
      <Text style={styles.msgText}>{item.text}</Text>
    </View>
  );
}

function mapVoiceScreenToRoute(screen) {
  const value = String(screen || '').trim();
  const tabs = new Set(['Home', 'Appointments', 'Diagnostics', 'Prescriptions', 'AI', 'Profile']);
  if (tabs.has(value)) {
    return { type: 'tab', screen: value };
  }

  const stack = new Set(['FindDoctor', 'DoctorDetails', 'History', 'VideoConsult', 'Analytics', 'VoiceAutomation']);
  if (stack.has(value)) {
    return { type: 'stack', screen: value };
  }

  return null;
}

export default function VoiceAutomationScreen({ navigation }) {
  const { token } = useAuth();
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const [isListening, setIsListening] = useState(false);
  const [draft, setDraft] = useState('');
  const [liveTranscript, setLiveTranscript] = useState('');
  const [loading, setLoading] = useState(false);
  const speechAvailable = !!SpeechRecognitionModule;
  const [messages, setMessages] = useState([
    {
      id: 'seed-voice',
      role: 'assistant',
      text: 'Voice command mode is ready. Try: "cancel my appointment with Dr Fresh Smile tomorrow".',
    },
  ]);

  useSpeechRecognitionEvent('start', () => {
    setIsListening(true);
  });

  useSpeechRecognitionEvent('end', () => {
    setIsListening(false);
  });

  useSpeechRecognitionEvent('result', (event) => {
    const transcript = event?.results?.[0]?.transcript || '';
    if (transcript) {
      setLiveTranscript(transcript);
      setDraft(transcript);
    }
  });

  useSpeechRecognitionEvent('error', (event) => {
    setIsListening(false);
    const message = event?.message || 'Speech recognition failed.';
    setMessages((prev) => [
      ...prev,
      { id: `${Date.now()}-err`, role: 'assistant', text: `Voice error: ${message}` },
    ]);
  });

  const reversed = useMemo(() => [...messages].reverse(), [messages]);

  const startListening = async () => {
    if (!SpeechRecognitionModule) {
      setMessages((prev) => [
        ...prev,
        {
          id: `${Date.now()}-speech-unavailable`,
          role: 'assistant',
          text: 'Speech recognition is unavailable in this runtime. Use typed commands or switch to a development build.',
        },
      ]);
      return;
    }

    const result = await SpeechRecognitionModule.requestPermissionsAsync();
    if (!result?.granted) {
      setMessages((prev) => [
        ...prev,
        {
          id: `${Date.now()}-perm`,
          role: 'assistant',
          text: 'Microphone permission is required for voice commands.',
        },
      ]);
      return;
    }

    setLiveTranscript('');
    SpeechRecognitionModule.start({
      lang: 'en-US',
      interimResults: true,
      continuous: true,
      requiresOnDeviceRecognition: false,
      addsPunctuation: true,
      androidIntentOptions: {
        EXTRA_LANGUAGE_MODEL: 'free_form',
      },
    });
  };

  const stopListening = () => {
    if (!SpeechRecognitionModule) return;
    SpeechRecognitionModule.stop();
  };

  const appendAssistantMessage = async (text) => {
    const clean = String(text || '').trim();
    if (!clean) return;

    setMessages((prev) => [
      ...prev,
      { id: `${Date.now()}-ai`, role: 'assistant', text: clean },
    ]);

    await speak(clean);
  };

  const navigateIfNeeded = (voiceData) => {
    const routeInfo = mapVoiceScreenToRoute(voiceData?.navigation?.screen);
    if (!routeInfo) return;

    if (routeInfo.type === 'tab') {
      navigation.navigate('Main', { screen: routeInfo.screen });
      return;
    }

    navigation.navigate(routeInfo.screen);
  };

  const sendCommand = async (overrideText) => {
    const command = String(overrideText ?? draft).trim();
    if (!command || !token) return;

    setMessages((prev) => [...prev, { id: `${Date.now()}-u`, role: 'user', text: command }]);
    setDraft('');
    setLiveTranscript('');
    setLoading(true);

    try {
      const response = await sendVoiceCommand(token, command);
      const payload = response?.data || {};

      await appendAssistantMessage(payload.message || 'Command processed.');
      navigateIfNeeded(payload);
    } catch (error) {
      await appendAssistantMessage(error.message || 'Voice command failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenLayout
      title="Voice Automation"
      subtitle="Conversational voice control with safe confirmations"
      scroll={false}
    >
      <View style={styles.container}>
        <GlassCard style={styles.controlCard}>
          {!speechAvailable && (
            <View style={styles.warningBox}>
              <Ionicons name="information-circle-outline" size={16} color={colors.warning} />
              <Text style={styles.warningText}>Voice STT unavailable in Expo Go runtime. You can still type commands here.</Text>
            </View>
          )}

          <View style={styles.listenRow}>
            <TouchableOpacity
              style={[styles.micBtn, isListening && styles.micBtnActive, !speechAvailable && styles.micBtnDisabled]}
              onPress={isListening ? stopListening : startListening}
              disabled={!speechAvailable}
              activeOpacity={0.88}
            >
              <Ionicons name={isListening ? 'mic' : 'mic-outline'} size={22} color="#fff" />
            </TouchableOpacity>

            <View style={{ flex: 1 }}>
              <Text style={styles.stateTitle}>{isListening ? 'Listening...' : 'Ready for command'}</Text>
              <Text style={styles.stateSubtitle}>
                {liveTranscript || 'Tap the mic and speak naturally.'}
              </Text>
            </View>
          </View>

          <TextInput
            style={styles.input}
            value={draft}
            onChangeText={setDraft}
            placeholder="Say or type command..."
            placeholderTextColor={colors.subtext}
            onSubmitEditing={() => sendCommand()}
            returnKeyType="send"
            blurOnSubmit
            multiline={false}
          />

          <View style={styles.actionRow}>
            <GlowButton
              title={loading ? 'Processing...' : 'Send Command'}
              onPress={() => sendCommand()}
              disabled={loading}
              style={styles.sendBtn}
            />
          </View>

          <View style={styles.quickConfirmRow}>
            <TouchableOpacity style={styles.quickBtn} onPress={() => sendCommand('yes')}>
              <Text style={styles.quickBtnText}>Yes</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.quickBtn} onPress={() => sendCommand('no')}>
              <Text style={styles.quickBtnText}>No</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.quickBtn} onPress={() => sendCommand('modify')}>
              <Text style={styles.quickBtnText}>Modify</Text>
            </TouchableOpacity>
          </View>
        </GlassCard>

        {loading && <ActivityIndicator color={colors.primaryLight} style={{ marginVertical: 8 }} />}

        <FlatList
          data={reversed}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <MessageBubble item={item} styles={styles} />}
          inverted
          contentContainerStyle={{ paddingBottom: 8 }}
          keyboardShouldPersistTaps="handled"
        />
      </View>
    </ScreenLayout>
  );
}

const createStyles = (colors) => StyleSheet.create({
  container: {
    flex: 1,
    gap: 8,
  },
  controlCard: {
    padding: 12,
  },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    padding: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(245,158,11,0.35)',
    backgroundColor: 'rgba(245,158,11,0.12)',
    marginBottom: 10,
  },
  warningText: {
    flex: 1,
    color: colors.warning,
    ...typography.caption,
  },
  listenRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  micBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
  },
  micBtnActive: {
    backgroundColor: colors.danger,
  },
  micBtnDisabled: {
    backgroundColor: '#64748b',
  },
  stateTitle: {
    color: colors.text,
    ...typography.button,
  },
  stateSubtitle: {
    color: colors.subtext,
    ...typography.caption,
    marginTop: 3,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceAlt,
    borderRadius: 12,
    color: colors.text,
    minHeight: Platform.OS === 'ios' ? 70 : 64,
    paddingHorizontal: 12,
    paddingVertical: 10,
    textAlignVertical: 'top',
    ...typography.body,
  },
  actionRow: {
    marginTop: 10,
  },
  sendBtn: {
    width: '100%',
  },
  quickConfirmRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  quickBtn: {
    flex: 1,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 9,
    alignItems: 'center',
    backgroundColor: colors.surface,
  },
  quickBtnText: {
    color: colors.text,
    ...typography.button,
  },
  msgBubble: {
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    marginBottom: 8,
  },
  msgUser: {
    alignSelf: 'flex-end',
    borderColor: 'rgba(147,197,253,0.35)',
    backgroundColor: 'rgba(37,99,235,0.22)',
    maxWidth: '86%',
  },
  msgAssistant: {
    alignSelf: 'flex-start',
    borderColor: colors.border,
    backgroundColor: colors.surface,
    maxWidth: '94%',
  },
  msgRole: {
    color: colors.primaryLight,
    ...typography.caption,
  },
  msgText: {
    color: colors.text,
    ...typography.body,
    marginTop: 4,
  },
});
