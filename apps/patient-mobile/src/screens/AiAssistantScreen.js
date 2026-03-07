import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Keyboard, Platform, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import ScreenLayout from '../components/ScreenLayout';
import GlowButton from '../components/GlowButton';
import StaggerFadeIn from '../components/StaggerFadeIn';
import { typography } from '../theme/typography';
import { useAuth } from '../context/AuthContext';
import { processAiMessage, speak, stopSpeaking, triageWithPython } from '../services/aiService';
import { sendVoiceCommand } from '../services/voiceAutomationService';
import { getUnifiedDoctors } from '../services/doctorService';
import { useTheme } from '../context/ThemeContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { formatDateTimeWithDay } from '../utils/dateTime';
import { APP_NAME } from '../config/branding';
import { getRiskWarning, getSmartDoctorRecommendations } from '../services/careAssistantService';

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

function Bubble({ item, styles }) {
  const mine = item.role === 'user';
  return (
    <View style={[styles.bubble, mine ? styles.userBubble : styles.aiBubble]}>
      <Text style={styles.bubbleRole}>{mine ? 'You' : APP_NAME}</Text>
      <Text style={styles.bubbleText}>{item.text}</Text>
      {!!item.meta && <Text style={styles.meta}>{item.meta}</Text>}
    </View>
  );
}

function mapVoiceScreenToRoute(screen) {
  const value = String(screen || '').trim();
  const tabs = new Set(['Home', 'Appointments', 'Diagnostics', 'Prescriptions', 'AI', 'Profile']);
  if (tabs.has(value)) {
    return { type: 'tab', screen: value };
  }

  const stack = new Set([
    'FindDoctor',
    'DoctorDetails',
    'History',
    'VideoConsult',
    'Analytics',
    'EmergencySOS',
    'HealthGuard',
    'MedicationReminders',
  ]);
  if (stack.has(value)) {
    return { type: 'stack', screen: value };
  }

  return null;
}

function isAutomationCommand(text) {
  const value = String(text || '').toLowerCase();
  return /\b(book|appointment|schedule|cancel|reschedule|doctor|open|navigate|show my appointments|next appointment)\b/.test(value);
}

function isSosCommand(text) {
  return /\b(sos|emergency|urgent help|call emergency)\b/i.test(String(text || ''));
}

function isRiskCommand(text) {
  return /\b(risk|warning|analyze symptoms|health guard|risk scan)\b/i.test(String(text || ''));
}

function isRecommendationCommand(text) {
  return /\b(recommend|specialist|which doctor|best doctor)\b/i.test(String(text || ''));
}

function isMedicationReminderCommand(text) {
  return /\b(medication reminder|medicine reminder|reminder for medicine|pill reminder)\b/i.test(String(text || ''));
}

function dedupeDoctors(doctors) {
  const source = Array.isArray(doctors) ? doctors : [];
  const seen = new Set();

  return source.filter((doctor, index) => {
    const stable =
      doctor?._id ||
      doctor?.id ||
      doctor?.email ||
      `${doctor?.name || 'doctor'}-${doctor?.specialtyType || doctor?.specialty || 'general'}-${index}`;

    const key = String(stable);
    if (seen.has(key)) {
      return false;
    }

    seen.add(key);
    return true;
  });
}

function getDoctorChipKey(doctor, index) {
  const stable = doctor?._id || doctor?.id || doctor?.email || doctor?.name || 'doctor';
  return `${String(stable)}-${index}`;
}

export default function AiAssistantScreen({ navigation }) {
  const { token } = useAuth();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const listRef = useRef(null);
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [messages, setMessages] = useState([
    {
      id: 'seed',
      role: 'ai',
      text: 'Hello! I can answer health questions and automate appointments/navigation with safe confirmations.',
      meta: 'Try: "Book appointment with Dr Fresh Smile tomorrow at 5 PM"',
    },
  ]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [isListening, setIsListening] = useState(false);
  const [registeredDoctors, setRegisteredDoctors] = useState([]);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const speechAvailable = !!SpeechRecognitionModule;

  const quickOptions = useMemo(
    () => [
      'Book appointment tomorrow',
      'Show my appointments',
      'Cancel my next appointment',
      'Open prescriptions screen',
      'Run risk scan for chest pain and dizziness',
      'Recommend specialist for migraines',
      'Open medication reminders',
      'Open emergency SOS',
      'What symptoms should I track for fever?',
    ],
    []
  );

  useSpeechRecognitionEvent('start', () => setIsListening(true));
  useSpeechRecognitionEvent('end', () => setIsListening(false));
  useSpeechRecognitionEvent('result', (event) => {
    const transcript = event?.results?.[0]?.transcript || '';
    if (transcript) setText(transcript);
  });
  useSpeechRecognitionEvent('error', (event) => {
    setIsListening(false);
    const message = event?.message || 'Voice recognition failed.';
    setMessages((prev) => [...prev, { id: `${Date.now()}-voice-err`, role: 'ai', text: `Voice error: ${message}` }]);
  });

  useEffect(() => {
    let mounted = true;

    async function loadDoctors() {
      if (!token) {
        setRegisteredDoctors([]);
        return;
      }

      try {
        const doctors = await getUnifiedDoctors(token);
        if (!mounted) return;
        setRegisteredDoctors(dedupeDoctors(doctors));
      } catch (error) {
        if (!mounted) return;
        setRegisteredDoctors([]);
      }
    }

    loadDoctors();
    return () => {
      mounted = false;
    };
  }, [token]);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const onShow = Keyboard.addListener(showEvent, () => setKeyboardVisible(true));
    const onHide = Keyboard.addListener(hideEvent, () => setKeyboardVisible(false));

    return () => {
      onShow.remove();
      onHide.remove();
    };
  }, []);

  useEffect(() => {
    // Auto-scroll only when a new message is appended.
    const timer = setTimeout(() => {
      listRef.current?.scrollToEnd({ animated: true });
    }, 50);
    return () => clearTimeout(timer);
  }, [messages]);

  const navigateFromVoicePayload = (voiceData) => {
    const routeInfo = mapVoiceScreenToRoute(voiceData?.navigation?.screen);
    if (!routeInfo) return;

    if (routeInfo.type === 'tab') {
      navigation.navigate('Main', { screen: routeInfo.screen });
      return;
    }

    navigation.navigate(routeInfo.screen);
  };

  const sendAutomation = async (message) => {
    if (!token) return null;
    const automation = await sendVoiceCommand(token, message);
    const voiceData = automation?.data;
    if (!voiceData?.message) return null;

    navigateFromVoicePayload(voiceData);

    return {
      text: voiceData.message,
      raw: voiceData,
      meta:
        voiceData.type === 'CONFIRMATION_REQUIRED'
          ? 'Reply with: Yes / No / Modify'
          : voiceData.action_result?.intent
            ? `Intent: ${voiceData.action_result.intent}`
            : null,
    };
  };

  const sendChat = async (message) => {
    const [groqResult, triageResult] = await Promise.allSettled([
      processAiMessage(message),
      triageWithPython(message),
    ]);

    if (groqResult.status !== 'fulfilled') {
      throw new Error(groqResult.reason?.message || 'Groq service unavailable');
    }

    const aiText = groqResult.value?.data?.text || 'No response from AI.';
    let triageMeta = null;
    if (triageResult.status === 'fulfilled' && triageResult.value?.data) {
      const triage = triageResult.value;
      triageMeta = `Action: ${triage.data.action} • Urgency: ${Math.round((triage.data.urgency || 0) * 100)}%`;
    } else {
      triageMeta = 'Triage service offline (Python AI not running).';
    }

    return { text: aiText, meta: triageMeta };
  };

  const sendRiskWarning = async (message) => {
    if (!token) {
      throw new Error('Please login again to run risk analysis.');
    }

    const risk = await getRiskWarning(token, {
      symptoms: message,
      history: '',
      diagnostics: [],
    });

    const data = risk?.data || {};
    const warnings = Array.isArray(data.warnings) ? data.warnings.join(' ') : 'No risk warning available.';
    return {
      text: `Risk severity: ${(data.severity || 'unknown').toUpperCase()}. ${warnings}`,
      meta: `Recommended specialty: ${data.recommendedSpecialty || 'General Medicine'}`,
    };
  };

  const sendRecommendation = async (message) => {
    if (!token) {
      throw new Error('Please login again to get recommendations.');
    }

    const recommendation = await getSmartDoctorRecommendations({
      token,
      symptoms: message,
      location: '',
    });

    const doctors = Array.isArray(recommendation?.doctors) ? recommendation.doctors : [];
    if (doctors.length === 0) {
      return {
        text: `I could not find a strong specialist match right now.`,
        meta: `Inferred specialty: ${recommendation?.inferredSpecialty || 'General Medicine'}`,
      };
    }

    const summary = doctors
      .slice(0, 3)
      .map((doctor) => `${doctor.name} (${doctor.specialization})`)
      .join(', ');

    return {
      text: `Top recommended doctors: ${summary}`,
      meta: `Inferred specialty: ${recommendation?.inferredSpecialty || 'General Medicine'}`,
    };
  };

  const send = async (overrideText) => {
    const message = String(overrideText ?? text).trim();
    if (!message) return;

    setMessages((prev) => [...prev, { id: `${Date.now()}-u`, role: 'user', text: message }]);
    setText('');
    setLoading(true);
    Keyboard.dismiss();

    try {
      let result = null;

      if (isSosCommand(message)) {
        navigation.navigate('EmergencySOS');
        result = {
          text: 'Opening Emergency SOS now. If this is severe, call 112 immediately.',
          meta: 'Emergency workflow opened',
        };
      }

      if (!result && isMedicationReminderCommand(message)) {
        navigation.navigate('MedicationReminders');
        result = {
          text: 'Opening Medication Reminders so you can add or manage pill schedules.',
          meta: 'Navigation: MedicationReminders',
        };
      }

      if (!result && isRiskCommand(message)) {
        result = await sendRiskWarning(message);
      }

      if (!result && isRecommendationCommand(message)) {
        result = await sendRecommendation(message);
      }

      const automationQuery = isAutomationCommand(message);

      if (automationQuery && !token) {
        throw new Error('Please login again to run appointment automation commands.');
      }

      if (!result && automationQuery) {
        result = await sendAutomation(message);
      } else if (!result) {
        try {
          result = await sendAutomation(message);
        } catch (voiceError) {
          result = null;
        }
      }

      if (!result) {
        result = await sendChat(message);
      }

      setMessages((prev) => [...prev, { id: `${Date.now()}-a`, role: 'ai', text: result.text, meta: result.meta }]);

      const actionIntent = result?.raw?.action_result?.intent;
      if (actionIntent === 'BOOK_APPOINTMENT' && result?.raw?.type === 'ACTION_EXECUTED') {
        const doctor = result.raw.action_result?.doctor || 'doctor';
        const when = result.raw.action_result?.datetime
          ? formatDateTimeWithDay(result.raw.action_result.datetime)
          : 'scheduled time';
        Alert.alert('Appointment booked', `Confirmed with ${doctor} on ${when}.`);
      }

      if (voiceEnabled) {
        const spoken = await speak(result.text);
        if (!spoken) {
          Alert.alert('Voice unavailable', 'Text response works, but speech is not available in this runtime/device.');
        }
      }
    } catch (error) {
      Alert.alert('AI error', error.message);
      setMessages((prev) => [...prev, { id: `${Date.now()}-e`, role: 'ai', text: 'I could not process that right now. Please try again.' }]);
    } finally {
      setLoading(false);
    }
  };

  const startListening = async () => {
    if (!SpeechRecognitionModule) {
      setMessages((prev) => [
        ...prev,
        {
          id: `${Date.now()}-speech-unavailable`,
          role: 'ai',
          text: 'Voice STT is unavailable in Expo Go runtime. You can still type commands here.',
        },
      ]);
      return;
    }

    const permission = await SpeechRecognitionModule.requestPermissionsAsync();
    if (!permission?.granted) {
      setMessages((prev) => [
        ...prev,
        {
          id: `${Date.now()}-speech-permission`,
          role: 'ai',
          text: 'Microphone permission is needed for voice commands.',
        },
      ]);
      return;
    }

    SpeechRecognitionModule.start({
      lang: 'en-US',
      interimResults: true,
      continuous: true,
      addsPunctuation: true,
      requiresOnDeviceRecognition: false,
    });
  };

  const stopListening = () => {
    if (!SpeechRecognitionModule) return;
    SpeechRecognitionModule.stop();
  };

  return (
    <ScreenLayout title="AI Assistant" subtitle="Health Q&A + appointment/navigation automation" scroll={false}>
      <View style={styles.container}>
        <StaggerFadeIn index={0}>
          <View style={styles.toolbarRow}>
            <TouchableOpacity
              style={[styles.smallBtn, isListening ? styles.off : styles.on, !speechAvailable && styles.disabledBtn]}
              disabled={!speechAvailable || loading}
              onPress={isListening ? stopListening : startListening}
            >
              <Text style={styles.smallBtnText}>{isListening ? 'Stop Listening' : 'Start Listening'}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.smallBtn, voiceEnabled ? styles.on : styles.off]}
              onPress={() => {
                const next = !voiceEnabled;
                setVoiceEnabled(next);
                if (!next) stopSpeaking();
              }}
            >
              <Text style={styles.smallBtnText}>{voiceEnabled ? 'Voice On' : 'Voice Off'}</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.smallBtn} onPress={() => setMessages(messages.slice(0, 1))}>
              <Text style={styles.smallBtnText}>Clear</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.optionsWrap}>
            {quickOptions.map((option) => (
              <TouchableOpacity key={option} style={styles.optionChip} onPress={() => send(option)}>
                <Ionicons name="flash-outline" size={12} color={colors.primaryLight} />
                <Text style={styles.optionChipText}>{option}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {registeredDoctors.length > 0 && (
            <View style={styles.optionsWrap}>
              {registeredDoctors.slice(0, 4).map((doctor, index) => (
                <TouchableOpacity
                  key={getDoctorChipKey(doctor, index)}
                  style={styles.optionChip}
                  onPress={() => send(`Book appointment with ${doctor.name} tomorrow at 5 PM`)}
                >
                  <Ionicons name="person-outline" size={12} color={colors.primaryLight} />
                  <Text style={styles.optionChipText}>{doctor.name}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </StaggerFadeIn>

        <StaggerFadeIn index={1} style={{ flex: 1 }}>
          <FlatList
            ref={listRef}
            style={styles.chatList}
            scrollEnabled
            nestedScrollEnabled
            data={messages}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => <Bubble item={item} styles={styles} />}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            contentContainerStyle={[
              styles.chatContent,
              keyboardVisible && { paddingBottom: Math.max(20, insets.bottom + 16) },
            ]}
          />
        </StaggerFadeIn>

        <StaggerFadeIn index={2}>
          <View style={styles.inputRow}>
            <TextInput
              numberOfLines={3}
              style={styles.input}
              placeholder="Ask health question or give command (book/cancel/reschedule/open...)"
              placeholderTextColor={colors.subtext}
              value={text}
              onChangeText={setText}
              onSubmitEditing={() => send()}
              returnKeyType="send"
              blurOnSubmit
              multiline={false}
            />
            <View style={styles.sendWrap}>
              {loading ? (
                <View style={styles.loadingWrap}>
                  <ActivityIndicator color="#fff" />
                </View>
              ) : (
                <GlowButton title="Send" onPress={() => send()} style={styles.sendBtn} />
              )}
            </View>
          </View>
        </StaggerFadeIn>
      </View>
    </ScreenLayout>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      paddingHorizontal: 0,
      paddingBottom: 0,
    },
    toolbarRow: {
      flexDirection: 'row',
      gap: 8,
      marginBottom: 8,
    },
    optionsWrap: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
      marginBottom: 10,
    },
    optionChip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 999,
      backgroundColor: colors.surface,
      paddingHorizontal: 10,
      paddingVertical: 6,
    },
    optionChipText: {
      color: colors.text,
      flexShrink: 1,
      ...typography.caption,
    },
    chatContent: {
      paddingBottom: 14,
      paddingHorizontal: 2,
      flexGrow: 1,
      justifyContent: 'flex-end',
    },
    chatList: {
      flex: 1,
      minHeight: 180,
    },
    bubble: {
      borderRadius: 14,
      padding: 10,
      marginBottom: 8,
      borderWidth: 1,
    },
    userBubble: {
      alignSelf: 'flex-end',
      backgroundColor: colors.primary,
      borderColor: colors.primaryLight,
      maxWidth: '88%',
    },
    aiBubble: {
      alignSelf: 'flex-start',
      backgroundColor: colors.surfaceStrong,
      borderColor: colors.border,
      maxWidth: '94%',
    },
    bubbleRole: {
      color: colors.primaryLight,
      marginBottom: 4,
      ...typography.caption,
      fontWeight: '700',
    },
    bubbleText: {
      color: colors.text,
      flexShrink: 1,
      ...typography.body,
    },
    meta: {
      marginTop: 6,
      color: colors.warning,
      ...typography.caption,
    },
    smallBtn: {
      flex: 1,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      borderRadius: 10,
      paddingHorizontal: 12,
      paddingVertical: 8,
    },
    on: {
      borderColor: colors.success,
    },
    off: {
      borderColor: colors.warning,
    },
    disabledBtn: {
      opacity: 0.6,
    },
    smallBtnText: {
      color: colors.text,
      ...typography.button,
    },
    inputRow: {
      flexDirection: 'row',
      alignItems: 'flex-end',
      gap: 8,
      paddingBottom: 4,
    },
    input: {
      flex: 1,
      maxHeight: 120,
      minHeight: 56,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      backgroundColor: colors.surface,
      color: colors.text,
      paddingHorizontal: 12,
      paddingVertical: 10,
      textAlignVertical: 'top',
      ...typography.body,
    },
    sendWrap: {
      width: 88,
    },
    sendBtn: {
      width: '100%',
    },
    loadingWrap: {
      backgroundColor: colors.primary,
      borderRadius: 12,
      paddingVertical: 12,
      alignItems: 'center',
    },
  });
