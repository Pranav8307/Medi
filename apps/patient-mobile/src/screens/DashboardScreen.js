import React, { useEffect, useMemo, useState } from 'react';
import { Image, Linking, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { API_BASE_URL } from '../config/api';
import ScreenLayout from '../components/ScreenLayout';
import GlassCard from '../components/GlassCard';
import GlowButton from '../components/GlowButton';
import NeuralHeroPanel from '../components/NeuralHeroPanel';
import { successFeedback } from '../utils/haptics';
import Ionicons from '@expo/vector-icons/Ionicons';
import StaggerFadeIn from '../components/StaggerFadeIn';
import { typography } from '../theme/typography';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../context/ThemeContext';
import { seedDemoData } from '../services/demoService';
import { APP_NAME, APP_TAGLINE } from '../config/branding';
import { getDueMedicationReminders, listMedicationReminders } from '../services/medicationReminderService';
import { listVideoAppointments, startVideoConsultation } from '../services/appointmentService';
import { formatDateTimeWithDay } from '../utils/dateTime';

const SAFE_MEET_FALLBACK_URL = 'https://meet.google.com/';

function normalizeVideoUrl(url) {
  const raw = String(url || '').trim();
  if (!raw) return SAFE_MEET_FALLBACK_URL;
  if (/^https?:\/\/meet\.google\.com\/new\/?$/i.test(raw)) {
    return SAFE_MEET_FALLBACK_URL;
  }
  return raw;
}

const shortcuts = [
  { title: 'Find Doctor', route: 'FindDoctor', icon: 'search-outline' },
  { title: 'Video Consult', route: 'VideoConsult', icon: 'videocam-outline' },
  { title: 'Order History', route: 'History', icon: 'cube-outline' },
  // { title: 'Analytics', route: 'Analytics', icon: 'stats-chart-outline' },
  { title: 'Health Guard', route: 'HealthGuard', icon: 'shield-checkmark-outline' },
  { title: 'Med Reminders', route: 'MedicationReminders', icon: 'alarm-outline' },
  { title: 'AI Assistant', route: 'AI', icon: 'sparkles-outline' },
  // {title: 'Shashank Badwa Hai', route: 'AI', icon: 'search-outline' },
];

const careActions = [
  { title: 'Book Visit', subtitle: 'Appointments', route: 'Appointments', icon: 'calendar-outline' },
  { title: 'Diagnosis', subtitle: 'Health reports', route: 'Diagnostics', icon: 'flask-outline' },
  { title: 'Prescriptions', subtitle: 'Medicine plan', route: 'Prescriptions', icon: 'medical-outline' },
];

function getGreetingLabel() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export default function DashboardScreen({ navigation }) {
  const { user, token } = useAuth();
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const [activeReminderCount, setActiveReminderCount] = useState(0);
  const [dueReminderCount, setDueReminderCount] = useState(0);
  const [nextVideoConsult, setNextVideoConsult] = useState(null);

  const profileCompletion = useMemo(() => {
    const checks = [Boolean(user?.name), Boolean(user?.email), Boolean(user?.phone)];
    const done = checks.filter(Boolean).length;
    return Math.round((done / checks.length) * 100);
  }, [user]);

  useEffect(() => {
    let mounted = true;

    async function checkDueReminders() {
      try {
        const due = await getDueMedicationReminders();
        const all = await listMedicationReminders();
        if (!mounted) return;

        setDueReminderCount(due.length);
        setActiveReminderCount(all.filter((item) => item.active).length);
        if (due.length === 0) return;

        const names = due.slice(0, 3).map((item) => item.medicineName).join(', ');
        alert(`Medication reminder: Time to take ${names}.`);
      } catch (error) {
        // no-op
      }
    }

    checkDueReminders();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let mounted = true;

    async function loadVideoConsult() {
      if (!token) return;
      try {
        const items = await listVideoAppointments(token);
        if (!mounted) return;
        const upcoming = (Array.isArray(items) ? items : [])
          .filter((item) => item.status === 'upcoming')
          .sort((a, b) => new Date(a.datetime).getTime() - new Date(b.datetime).getTime());
        setNextVideoConsult(upcoming[0] || null);
      } catch (error) {
        if (!mounted) return;
        setNextVideoConsult(null);
      }
    }

    loadVideoConsult();
    return () => {
      mounted = false;
    };
  }, [token]);

  const handleSeedDemo = async () => {
    try {
      const response = await seedDemoData(token);
      const created = response?.data?.appointments?.createdCount || 0;
      alert(
        created > 0
          ? `Demo ready: ${created} appointments created. Check Appointments and AI assistant.`
          : 'Demo doctors already exist. Appointments were already seeded for your account.'
      );
    } catch (error) {
      alert(`Demo seed failed: ${error.message}`);
    }
  };

  return (
    <ScreenLayout
      title={APP_NAME}
      subtitle={APP_TAGLINE}
      right={
        <TouchableOpacity
          style={styles.emergencyBtn}
          onPress={async () => {
            await successFeedback();
            navigation.navigate('EmergencySOS');
          }}
        >
          <Text style={styles.emergencyText}>Emergency</Text>
        </TouchableOpacity>
      }
    >
      {/* <NeuralHeroPanel /> */}

      <StaggerFadeIn index={0}>
      {/* <LinearGradient
        colors={['#3b82f6', '#2563eb', '#1d4ed8']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.blueHero}
      >
        <View style={{ flex: 1 }}>
          <Text style={styles.blueHeroTitle}>Find expert care tailored to your needs.</Text>
          <Text style={styles.blueHeroSub}>Modern telehealth booking, diagnostics and follow-up in one app.</Text>
          <TouchableOpacity style={styles.blueHeroCta} onPress={() => navigation.navigate('FindDoctor')}>
            <Text style={styles.blueHeroCtaText}>Explore Doctors</Text>
          </TouchableOpacity>
        </View>
        <Image
          source={{ uri: 'https://images.unsplash.com/photo-1537368910025-700350fe46c7?auto=format&fit=crop&w=700&q=80' }}
          style={styles.blueHeroImage}
        />
      </LinearGradient> */}
      </StaggerFadeIn>

      <StaggerFadeIn index={1}>
      <GlassCard>
        <Text style={styles.greeting}>{getGreetingLabel()}</Text>
        <Text style={styles.cardTitle}>Welcome, {user?.name || 'Patient'}</Text>
        <Text style={styles.cardText}>Consultation, diagnostics, prescriptions and AI guidance in one place.</Text>

        {/* <View style={styles.heroStats}>
          <View>
            <Text style={styles.heroStatLabel}>Health Score</Text>
            <Text style={styles.heroStatValue}>92%</Text>
          </View>
          <View>
            <Text style={styles.heroStatLabel}>Today</Text>
            <Text style={styles.heroStatValue}>0 Alerts</Text>
          </View>
        </View> */}
      </GlassCard>
      </StaggerFadeIn>

      <StaggerFadeIn index={2}>
      {/* <LinearGradient
        colors={[colors.primary, colors.cyan, colors.primary]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.carePanel}
      >
        <Text style={styles.careTitle}>Today's Care Snapshot</Text>
        <Text style={styles.careSubtitle}>Track reminders, profile readiness and next clinical actions.</Text>
        <View style={styles.careStatsRow}>
          <View style={styles.careStat}>
            <Text style={styles.careStatLabel}>Due Now</Text>
            <Text style={styles.careStatValue}>{dueReminderCount}</Text>
          </View>
          <View style={styles.careStat}>
            <Text style={styles.careStatLabel}>Active Meds</Text>
            <Text style={styles.careStatValue}>{activeReminderCount}</Text>
          </View>
          <View style={styles.careStat}>
            <Text style={styles.careStatLabel}>Profile</Text>
            <Text style={styles.careStatValue}>{profileCompletion}%</Text>
          </View>
        </View>
      </LinearGradient> */}
      </StaggerFadeIn>

      <StaggerFadeIn index={3}>
      <View style={styles.careActionRow}>
        {careActions.map((item) => (
          <TouchableOpacity
            key={item.title}
            style={styles.careActionCard}
            onPress={() => navigation.navigate(item.route)}
            activeOpacity={0.9}
          >
            <Ionicons name={item.icon} size={20} color={colors.primaryLight} />
            <Text style={styles.careActionTitle}>{item.title}</Text>
            <Text style={styles.careActionSubtitle}>{item.subtitle}</Text>
          </TouchableOpacity>
        ))}
      </View>
      </StaggerFadeIn>

      {!!nextVideoConsult && (
        <StaggerFadeIn index={4}>
          <GlassCard style={styles.videoCard}>
            <View style={styles.videoRow}>
              <Text style={styles.videoTitle}>Next Video Consult</Text>
              <Text style={styles.videoDoctor}>{nextVideoConsult.doctor}</Text>
            </View>
            <Text style={styles.videoMeta}>{formatDateTimeWithDay(nextVideoConsult.datetime)}</Text>
            <View style={styles.videoActions}>
              <TouchableOpacity
                style={styles.videoPrimary}
                onPress={async () => {
                  try {
                    const active = nextVideoConsult.videoSessionStatus === 'active';
                    const data = active
                      ? nextVideoConsult
                      : await startVideoConsultation(token, nextVideoConsult.id || nextVideoConsult._id);
                    const url = normalizeVideoUrl(
                      data?.videoJoinUrl || nextVideoConsult.videoJoinUrl || SAFE_MEET_FALLBACK_URL
                    );
                    await Linking.openURL(url);
                  } catch (error) {
                    alert(error.message);
                  }
                }}
              >
                <Text style={styles.videoPrimaryText}>
                  {nextVideoConsult.videoSessionStatus === 'active' ? 'Join now' : 'Start at consult time'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.videoSecondary} onPress={() => navigation.navigate('VideoConsult')}>
                <Text style={styles.videoSecondaryText}>Open Video Console</Text>
              </TouchableOpacity>
            </View>
          </GlassCard>
        </StaggerFadeIn>
      )}

      {/* <StaggerFadeIn index={2}>
      <GlassCard style={styles.cardSpacing}>
        <Text style={styles.metaLabel}>Signed in email</Text>
        <Text style={styles.metaValue}>{user?.email}</Text>
      </GlassCard>
      </StaggerFadeIn>

      <StaggerFadeIn index={3}>
      <GlassCard style={styles.cardSpacing}>
        <Text style={styles.metaLabel}>Connected backend API</Text>
        <Text style={styles.metaValue}>{API_BASE_URL}</Text>
      </GlassCard>
      </StaggerFadeIn> */}

      {/* <StaggerFadeIn index={4}>
      <View style={styles.statusRow}>
        <GlassCard style={styles.statusCard}>
          <Text style={styles.statusTitle}>System</Text>
          <Text style={[styles.statusValue, { color: colors.success }]}>Online</Text>
        </GlassCard>
        <GlassCard style={styles.statusCard}>
          <Text style={styles.statusTitle}>AI Neural</Text>
          <Text style={[styles.statusValue, { color: colors.purple }]}>Active</Text>
        </GlassCard>
      </View>
      </StaggerFadeIn> */}

      <StaggerFadeIn index={6}>
      <Text style={styles.sectionTitle}>More Services</Text>
      <View style={styles.shortcutWrap}>
        {shortcuts.map((item) => (
          <TouchableOpacity key={item.title} style={styles.shortcut} onPress={() => navigation.navigate(item.route)} activeOpacity={0.88}>
            <Ionicons name={item.icon} size={21} color={colors.primaryLight} />
            <Text style={styles.shortcutText}>{item.title}</Text>
            <View style={styles.shortcutBottomRow}>
              <Text style={styles.shortcutHint}>Open module</Text>
              <Ionicons name="arrow-forward-outline" size={14} color={colors.subtext} />
            </View>
          </TouchableOpacity>
        ))}
      </View>
      </StaggerFadeIn>

      <StaggerFadeIn index={7}>
      <GlowButton title="Open AI Assistant" onPress={() => navigation.navigate('AI')} style={{ marginTop: 6 }} />
      </StaggerFadeIn>

      {/* <StaggerFadeIn index={7}>
      <GlowButton title="Load Demo Doctors & Appointments" onPress={handleSeedDemo} style={{ marginTop: 10 }} />
      </StaggerFadeIn> */}
    </ScreenLayout>
  );
}

const createStyles = (colors) => StyleSheet.create({
  emergencyBtn: {
    backgroundColor: colors.danger,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  emergencyText: { color: '#fff', fontWeight: '700' },
  blueHero: {
    minHeight: 172,
    borderRadius: 20,
    padding: 14,
    marginBottom: 12,
    flexDirection: 'row',
    gap: 10,
    borderWidth: 1,
    borderColor: 'rgba(191,219,254,0.35)',
    overflow: 'hidden',
  },
  blueHeroTitle: {
    color: '#eff6ff',
    ...typography.h3,
  },
  blueHeroSub: {
    marginTop: 5,
    color: '#dbeafe',
    ...typography.caption,
  },
  blueHeroCta: {
    marginTop: 12,
    alignSelf: 'flex-start',
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.30)',
  },
  blueHeroCtaText: {
    color: '#fff',
    ...typography.button,
  },
  blueHeroImage: {
    width: 108,
    height: 152,
    borderRadius: 16,
  },
  greeting: {
    color: colors.primaryLight,
    ...typography.caption,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  cardTitle: {
    ...typography.h3,
    color: colors.text,
    marginTop: 2,
  },
  cardText: {
    marginTop: 8,
    color: colors.subtext,
    ...typography.body,
  },
  carePanel: {
    marginTop: 12,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.22,
    shadowRadius: 12,
    elevation: 7,
  },
  careTitle: {
    color: '#f8fafc',
    ...typography.h3,
  },
  careSubtitle: {
    marginTop: 4,
    color: '#e2e8f0',
    ...typography.caption,
  },
  careStatsRow: {
    flexDirection: 'row',
    marginTop: 12,
    gap: 8,
  },
  careStat: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.22)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    paddingVertical: 10,
    paddingHorizontal: 8,
  },
  careStatLabel: {
    color: '#dbeafe',
    ...typography.caption,
  },
  careStatValue: {
    marginTop: 2,
    color: '#ffffff',
    ...typography.h3,
  },
  careActionRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  careActionCard: {
    flex: 1,
    backgroundColor: colors.surfaceStrong,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 12,
    paddingHorizontal: 10,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 5,
  },
  careActionTitle: {
    marginTop: 7,
    color: colors.text,
    ...typography.button,
  },
  careActionSubtitle: {
    marginTop: 3,
    color: colors.subtext,
    ...typography.caption,
  },
  videoCard: {
    marginTop: 12,
  },
  videoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  videoTitle: {
    color: colors.text,
    ...typography.button,
  },
  videoDoctor: {
    color: colors.primaryLight,
    ...typography.caption,
    fontWeight: '700',
  },
  videoMeta: {
    marginTop: 5,
    color: colors.subtext,
    ...typography.caption,
  },
  videoActions: {
    marginTop: 10,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  videoPrimary: {
    borderRadius: 10,
    backgroundColor: colors.primary,
    paddingVertical: 10,
    paddingHorizontal: 12,
    flexGrow: 1,
    alignItems: 'center',
  },
  videoPrimaryText: {
    color: '#fff',
    ...typography.button,
  },
  videoSecondary: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingVertical: 10,
    paddingHorizontal: 12,
    flexGrow: 1,
    alignItems: 'center',
  },
  videoSecondaryText: {
    color: colors.primaryLight,
    ...typography.button,
  },
  heroStats: {
    marginTop: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(59,130,246,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(147,197,253,0.25)',
    borderRadius: 12,
    padding: 10,
  },
  heroStatLabel: {
    color: colors.subtext,
    fontSize: 12,
  },
  heroStatValue: {
    marginTop: 4,
    color: colors.primaryLight,
    fontWeight: '700',
  },
  cardSpacing: {
    marginTop: 12,
  },
  metaLabel: {
    fontSize: 12,
    color: colors.subtext,
    textTransform: 'uppercase',
  },
  metaValue: {
    marginTop: 6,
    color: colors.text,
  },
  statusRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  statusCard: {
    flex: 1,
    padding: 12,
  },
  statusTitle: {
    color: colors.subtext,
    fontSize: 12,
  },
  statusValue: {
    marginTop: 6,
    fontWeight: '700',
  },
  sectionTitle: {
    marginTop: 14,
    marginBottom: 10,
    color: colors.text,
    ...typography.button,
  },
  shortcutWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  shortcut: {
    width: '48%',
    backgroundColor: colors.surfaceStrong,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.24,
    shadowRadius: 10,
    elevation: 6,
  },
  shortcutIcon: { fontSize: 20 },
  shortcutText: {
    marginTop: 8,
    color: colors.text,
    fontWeight: '700',
  },
  shortcutBottomRow: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  shortcutHint: {
    color: colors.subtext,
    fontSize: 12,
  },
});
