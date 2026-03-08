import React, { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Linking, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect } from '@react-navigation/native';
import ScreenLayout from '../components/ScreenLayout';
import GlassCard from '../components/GlassCard';
import StaggerFadeIn from '../components/StaggerFadeIn';
import { typography } from '../theme/typography';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { listVideoAppointments, startVideoConsultation } from '../services/appointmentService';
import { formatDateTimeWithDay } from '../utils/dateTime';

const SAFE_MEET_FALLBACK_URL = 'https://meet.google.com/';
const VIDEO_JOIN_LEAD_MINUTES = 10;
const VIDEO_JOIN_GRACE_MINUTES = 60;

function isJoinWindowOpen(datetime) {
  const when = new Date(datetime).getTime();
  if (Number.isNaN(when)) return false;
  const now = Date.now();
  return now >= when - VIDEO_JOIN_LEAD_MINUTES * 60 * 1000 && now <= when + VIDEO_JOIN_GRACE_MINUTES * 60 * 1000;
}

export default function VideoConsultScreen() {
  const { colors } = useTheme();
  const { token } = useAuth();
  const styles = createStyles(colors);

  const [loading, setLoading] = useState(false);
  const [appointments, setAppointments] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const loadVideoAppointments = useCallback(async () => {
    if (!token) return;

    try {
      setLoading(true);
      const data = await listVideoAppointments(token);
      const sorted = Array.isArray(data)
        ? data.sort((a, b) => new Date(a.datetime).getTime() - new Date(b.datetime).getTime())
        : [];
      setAppointments(sorted);
      if (!selectedId && sorted[0]) {
        setSelectedId(String(sorted[0].id || sorted[0]._id));
      }
    } catch (error) {
      Alert.alert('Video consultation', error.message);
      setAppointments([]);
    } finally {
      setLoading(false);
    }
  }, [token, selectedId]);

  useFocusEffect(
    useCallback(() => {
      loadVideoAppointments();
    }, [loadVideoAppointments])
  );

  const selected = useMemo(() => {
    const picked = appointments.find((item) => String(item.id || item._id) === selectedId);
    return picked || appointments[0] || null;
  }, [appointments, selectedId]);

  const canStart = selected
    ? selected.status === 'upcoming' && isJoinWindowOpen(selected.datetime)
    : false;

  const isActive = selected?.videoSessionStatus === 'active';
  const joinUrl = selected?.videoJoinUrl || '';

  const normalizeVideoUrl = (url) => {
    const raw = String(url || '').trim();
    if (!raw) return SAFE_MEET_FALLBACK_URL;
    if (/^https?:\/\/meet\.google\.com\/new\/?$/i.test(raw)) {
      return SAFE_MEET_FALLBACK_URL;
    }
    return raw;
  };

  const openExternal = async (url) => {
    const targetUrl = normalizeVideoUrl(url);
    try {
      await Linking.openURL(targetUrl);
    } catch (error) {
      const message = String(error?.message || '');
      const blockedByIntentPermission =
        /permission\s+denial/i.test(message) || /call_phone/i.test(message);

      if (blockedByIntentPermission) {
        try {
          await Linking.openURL(`https://www.google.com/url?q=${encodeURIComponent(targetUrl)}`);
          return;
        } catch (secondError) {
          Alert.alert('Open link failed', secondError.message || message);
          return;
        }
      }

      Alert.alert('Open link failed', message || 'Unable to open consultation link');
    }
  };

  const handleStartOrJoin = async () => {
    if (!selected) return;

    try {
      setActionLoading(true);
      if (!isActive) {
        const updated = await startVideoConsultation(token, selected.id || selected._id);
        await loadVideoAppointments();
        await openExternal(updated?.videoJoinUrl || joinUrl || SAFE_MEET_FALLBACK_URL);
      } else {
        await openExternal(joinUrl || SAFE_MEET_FALLBACK_URL);
      }
    } catch (error) {
      Alert.alert('Video consultation', error.message);
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <ScreenLayout title="Video Consultation" subtitle="Google Meet based consult workflow">
      <StaggerFadeIn index={0}>
        <GlassCard style={styles.infoCard}>
          <Text style={styles.infoTitle}>How it works</Text>
          <Text style={styles.infoText}>1. Book appointment with consultation type "Video Call".</Text>
          <Text style={styles.infoText}>2. At consult time, tap Start/Join to open Google Meet.</Text>
          <Text style={styles.infoText}>3. Calendar link includes doctor, patient and schedule details.</Text>
        </GlassCard>
      </StaggerFadeIn>

      {loading ? (
        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 20 }} />
      ) : (
        <>
          <StaggerFadeIn index={1}>
            <Text style={styles.sectionTitle}>Your Video Appointments</Text>
            {appointments.length === 0 && (
              <Text style={styles.empty}>No video consultations found. Book one from Appointments.</Text>
            )}
            <View style={styles.selectorWrap}>
              {appointments.slice(0, 6).map((item) => {
                const id = String(item.id || item._id);
                const active = id === String(selected?.id || selected?._id || '');
                return (
                  <TouchableOpacity
                    key={id}
                    style={[styles.selectorChip, active && styles.selectorChipActive]}
                    onPress={() => setSelectedId(id)}
                  >
                    <Text style={[styles.selectorText, active && styles.selectorTextActive]} numberOfLines={1}>
                      {formatDateTimeWithDay(item.datetime)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </StaggerFadeIn>

          {!!selected && (
            <StaggerFadeIn index={2}>
              <GlassCard style={styles.consultCard}>
                <View style={styles.rowBetween}>
                  <Text style={styles.consultTitle}>With {selected.doctor || 'Doctor'}</Text>
                  <Text style={styles.statusText}>{selected.videoSessionStatus || 'scheduled'}</Text>
                </View>
                <Text style={styles.meta}>When: {formatDateTimeWithDay(selected.datetime)}</Text>
                <Text style={styles.meta}>Type: {selected.consultationType}</Text>
                <Text style={styles.meta}>Appointment status: {selected.status}</Text>

                <View style={styles.actionsRow}>
                  <TouchableOpacity
                    style={[
                      styles.mainAction,
                      (!isActive && !canStart) && styles.mainActionDisabled,
                    ]}
                    disabled={actionLoading || (!isActive && !canStart)}
                    onPress={handleStartOrJoin}
                  >
                    <Ionicons name="videocam-outline" size={18} color="#fff" />
                    <Text style={styles.mainActionText}>
                      {actionLoading ? 'Please wait...' : isActive ? 'Join Consultation' : 'Start Consultation'}
                    </Text>
                  </TouchableOpacity>

                  {!!selected.videoCalendarUrl && (
                    <TouchableOpacity
                      style={styles.secondaryAction}
                      onPress={() => openExternal(selected.videoCalendarUrl)}
                    >
                      <Ionicons name="calendar-outline" size={16} color={colors.primaryLight} />
                      <Text style={styles.secondaryActionText}>Open Calendar Details</Text>
                    </TouchableOpacity>
                  )}
                </View>

                {!canStart && !isActive && selected.status === 'upcoming' && (
                  <Text style={styles.windowHint}>
                    Start button becomes active 10 minutes before appointment time.
                  </Text>
                )}
              </GlassCard>
            </StaggerFadeIn>
          )}
        </>
      )}
    </ScreenLayout>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    infoCard: {
      marginBottom: 10,
    },
    infoTitle: {
      color: colors.text,
      ...typography.button,
      marginBottom: 6,
    },
    infoText: {
      color: colors.subtext,
      ...typography.caption,
      marginBottom: 4,
    },
    sectionTitle: {
      color: colors.text,
      ...typography.button,
      marginBottom: 8,
    },
    empty: {
      color: colors.subtext,
      ...typography.caption,
      marginBottom: 10,
    },
    selectorWrap: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
      marginBottom: 10,
    },
    selectorChip: {
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 999,
      backgroundColor: colors.surface,
      paddingVertical: 8,
      paddingHorizontal: 12,
      maxWidth: '100%',
    },
    selectorChipActive: {
      borderColor: colors.primary,
      backgroundColor: colors.chip,
    },
    selectorText: {
      color: colors.subtext,
      ...typography.caption,
      maxWidth: 220,
    },
    selectorTextActive: {
      color: colors.primaryLight,
      ...typography.button,
    },
    consultCard: {
      marginBottom: 10,
    },
    rowBetween: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 8,
      marginBottom: 6,
    },
    consultTitle: {
      color: colors.text,
      ...typography.h3,
      flex: 1,
    },
    statusText: {
      color: colors.primaryLight,
      textTransform: 'capitalize',
      ...typography.caption,
      fontWeight: '700',
    },
    meta: {
      color: colors.subtext,
      ...typography.caption,
      marginBottom: 4,
    },
    actionsRow: {
      marginTop: 10,
      gap: 8,
    },
    mainAction: {
      borderRadius: 12,
      backgroundColor: colors.primary,
      paddingVertical: 11,
      paddingHorizontal: 14,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
    },
    mainActionDisabled: {
      opacity: 0.45,
    },
    mainActionText: {
      color: '#fff',
      ...typography.button,
    },
    secondaryAction: {
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      paddingVertical: 10,
      paddingHorizontal: 12,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      backgroundColor: colors.surface,
    },
    secondaryActionText: {
      color: colors.primaryLight,
      ...typography.button,
    },
    windowHint: {
      marginTop: 8,
      color: colors.warning,
      ...typography.caption,
    },
  });
