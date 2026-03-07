import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ScreenLayout from '../components/ScreenLayout';
import Ionicons from '@expo/vector-icons/Ionicons';
import { typography } from '../theme/typography';
import StaggerFadeIn from '../components/StaggerFadeIn';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { createConsultationRecording, listConsultationRecordings } from '../services/consultationService';

const LOCAL_RECORDINGS_KEY = 'mediverse_local_consultation_recordings';

const mockLines = [
  { speaker: 'Dr. Johnson', text: 'Can you describe the chest discomfort in detail?' },
  { speaker: 'You', text: 'It is sharp and mostly appears during stress.' },
  { speaker: 'Dr. Johnson', text: 'Let us schedule ECG and blood work for safety.' },
];

export default function VideoConsultScreen() {
  const { colors, isDark } = useTheme();
  const styles = createStyles(colors);
  const { token } = useAuth();
  const [muted, setMuted] = useState(false);
  const [videoOn, setVideoOn] = useState(true);
  const [recording, setRecording] = useState(false);
  const [recordStartAt, setRecordStartAt] = useState(null);
  const [saveState, setSaveState] = useState('No recording saved yet');
  const [savedCount, setSavedCount] = useState(0);
  const [transcript, setTranscript] = useState(mockLines);

  useEffect(() => {
    let mounted = true;

    async function loadSaved() {
      if (!token) return;
      try {
        const cloud = await listConsultationRecordings(token);
        const count = Array.isArray(cloud?.data) ? cloud.data.length : 0;
        if (!mounted) return;
        setSavedCount(count);
        if (count > 0) {
          setSaveState(`Cloud recordings: ${count}`);
        }
      } catch (error) {
        const localRaw = await AsyncStorage.getItem(LOCAL_RECORDINGS_KEY);
        const local = localRaw ? JSON.parse(localRaw) : [];
        if (!mounted) return;
        setSavedCount(local.length);
        if (local.length > 0) {
          setSaveState(`Mobile recordings: ${local.length}`);
        }
      }
    }

    loadSaved();
    return () => {
      mounted = false;
    };
  }, [token]);

  useEffect(() => {
    const id = setInterval(() => {
      setTranscript((prev) => {
        const random = Math.random() > 0.5
          ? { speaker: 'Dr. Johnson', text: 'Any dizziness, breathlessness, or palpitations recently?' }
          : { speaker: 'You', text: 'Mild dizziness sometimes, no severe breathlessness.' };
        return [...prev.slice(-7), random];
      });
    }, 15000);

    return () => clearInterval(id);
  }, []);

  const callStatus = useMemo(() => {
    if (!videoOn && muted) return 'Audio and video off';
    if (!videoOn) return 'Video off';
    if (muted) return 'Muted';
    return 'Live consultation';
  }, [videoOn, muted]);

  const saveRecordingNow = async () => {
    const startedAt = recordStartAt || new Date();
    const endedAt = new Date();
    const payload = {
      doctor: 'Dr. Fresh Smile',
      startedAt,
      endedAt,
      meetingId: `video-${Date.now()}`,
      notes: 'Demo consultation recording',
      storageType: 'hybrid',
      transcript: transcript.slice(-10).map((line, index) => ({
        speaker: line.speaker,
        text: line.text,
        timestamp: new Date(endedAt.getTime() - (10 - index) * 15000),
      })),
    };

    try {
      await createConsultationRecording(token, payload);
      setSaveState('Recording saved to cloud');
      setSavedCount((prev) => prev + 1);
      Alert.alert('Recording saved', 'Consultation recording stored in cloud.');
      return;
    } catch (error) {
      const raw = await AsyncStorage.getItem(LOCAL_RECORDINGS_KEY);
      const local = raw ? JSON.parse(raw) : [];
      local.unshift({ ...payload, savedAt: new Date().toISOString(), storageType: 'mobile' });
      await AsyncStorage.setItem(LOCAL_RECORDINGS_KEY, JSON.stringify(local.slice(0, 20)));
      setSaveState('Cloud unavailable — saved on mobile');
      setSavedCount(local.length);
      Alert.alert('Recording saved locally', 'Cloud was unavailable, recording was stored on this device.');
    }
  };

  const toggleRecording = async () => {
    if (recording) {
      setRecording(false);
      await saveRecordingNow();
      setRecordStartAt(null);
      return;
    }

    setRecordStartAt(new Date());
    setRecording(true);
  };

  return (
    <ScreenLayout title="Video Consultation" subtitle="AI-assisted telemedicine session">
      <StaggerFadeIn index={0}>
      <View style={styles.stageWrap}>
        <Image
          source={{ uri: 'https://images.unsplash.com/photo-1612349316228-5942a9b489c2?auto=format&fit=crop&w=1000&q=80' }}
          style={styles.stageImage}
        />
        <LinearGradient colors={['transparent', isDark ? 'rgba(2,6,23,0.76)' : 'rgba(15,23,42,0.28)']} style={styles.stageShade}>
          <Text style={styles.name}>Dr. Fresh Smile</Text>
          <Text style={styles.status}>{callStatus}</Text>
        </LinearGradient>
        <View style={styles.selfPreview}>
          <Image
            source={{ uri: 'https://images.unsplash.com/photo-1607990281513-2c110a25bd8c?auto=format&fit=crop&w=400&q=80' }}
            style={styles.selfPreviewImg}
          />
        </View>
      </View>
      </StaggerFadeIn>

      <StaggerFadeIn index={1}>
      <View style={styles.controlsDock}>
        <TouchableOpacity style={styles.ctrlCircle} onPress={() => setMuted((v) => !v)}>
          <Ionicons name={muted ? 'mic-off-outline' : 'mic-outline'} size={20} color={colors.text} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.ctrlCircle} onPress={() => setVideoOn((v) => !v)}>
          <Ionicons name={videoOn ? 'videocam-outline' : 'videocam-off-outline'} size={20} color={colors.text} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.ctrlCircle} onPress={toggleRecording}>
          <Ionicons name={recording ? 'radio-button-on' : 'radio-button-on-outline'} size={20} color={recording ? colors.danger : colors.text} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.endCallBtn} onPress={() => Alert.alert('Call ended', 'Returning to dashboard...')}>
          <Ionicons name="call" size={20} color="#fff" />
        </TouchableOpacity>
      </View>
      </StaggerFadeIn>

      <StaggerFadeIn index={2}>
      <View style={styles.recordingInfoCard}>
        <Text style={styles.recordingInfoTitle}>Recording Storage</Text>
        <Text style={styles.recordingInfoText}>{saveState}</Text>
        <Text style={styles.recordingInfoText}>Saved recordings: {savedCount}</Text>
      </View>
      </StaggerFadeIn>

      <StaggerFadeIn index={3}>
      <View style={styles.quickActionsRow}>
        <TouchableOpacity style={styles.quickAction} onPress={() => Alert.alert('Prescription', 'E-prescription draft opened')}>
          <Ionicons name="document-text-outline" size={16} color={colors.primaryLight} />
          <Text style={styles.quickActionText}>Prescription</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.quickAction} onPress={() => Alert.alert('Emergency', 'Emergency protocol activated. Reach nearest ER immediately.')}>
          <Ionicons name="warning-outline" size={16} color={colors.warning} />
          <Text style={styles.quickActionText}>Emergency</Text>
        </TouchableOpacity>
      </View>
      </StaggerFadeIn>

      <StaggerFadeIn index={4}>
      <View style={styles.transcriptCard}>
        <Text style={styles.transcriptTitle}>Real-time transcription</Text>
        {transcript.map((line, index) => (
          <Text key={`${line.speaker}-${index}`} style={styles.line}>
            <Text style={styles.speaker}>{line.speaker}: </Text>
            {line.text}
          </Text>
        ))}
      </View>
      </StaggerFadeIn>
    </ScreenLayout>
  );
}

const createStyles = (colors) => StyleSheet.create({
  stageWrap: {
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceStrong,
    marginBottom: 10,
    minHeight: 340,
    position: 'relative',
  },
  stageImage: {
    width: '100%',
    height: 340,
  },
  stageShade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: 14,
  },
  name: {
    color: '#fff',
    ...typography.h3,
  },
  status: {
    color: '#e2e8f0',
    marginTop: 2,
    ...typography.caption,
  },
  selfPreview: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 78,
    height: 102,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
    overflow: 'hidden',
    backgroundColor: colors.surfaceStrong,
  },
  selfPreviewImg: {
    width: '100%',
    height: '100%',
  },
  controlsDock: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 10,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceStrong,
    paddingVertical: 8,
  },
  ctrlCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  endCallBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.danger,
  },
  quickActionsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  quickAction: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingVertical: 10,
  },
  quickActionText: {
    color: colors.text,
    ...typography.button,
  },
  transcriptCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
  },
  recordingInfoCard: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    padding: 12,
    marginBottom: 10,
  },
  recordingInfoTitle: {
    color: colors.text,
    ...typography.button,
    marginBottom: 4,
  },
  recordingInfoText: {
    color: colors.subtext,
    ...typography.caption,
    marginBottom: 2,
  },
  transcriptTitle: {
    color: colors.text,
    ...typography.button,
    marginBottom: 8,
  },
  line: {
    color: colors.subtext,
    marginBottom: 6,
    ...typography.body,
  },
  speaker: {
    color: colors.primaryLight,
    ...typography.button,
  },
});
