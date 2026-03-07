import React from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import ScreenLayout from '../components/ScreenLayout';
import { typography } from '../theme/typography';
import StaggerFadeIn from '../components/StaggerFadeIn';
import GlassCard from '../components/GlassCard';
import { useTheme } from '../context/ThemeContext';

const metrics = [
  { label: 'Patient Volume', value: '1,248', trend: '+12%', progress: 82 },
  { label: 'Staff Productivity', value: '87%', trend: '+4%', progress: 74 },
  { label: 'Revenue Dept.', value: '$142K', trend: '+9%', progress: 79 },
  { label: 'Treatment Outcome', value: '91%', trend: '+3%', progress: 88 },
  { label: 'Resource Utilization', value: '76%', trend: '+1%', progress: 69 },
  { label: 'Claims Processing', value: '95%', trend: '+2%', progress: 93 },
];

export default function AnalyticsScreen() {
  const { width } = useWindowDimensions();
  const compact = width < 380;
  const { colors } = useTheme();
  const styles = createStyles(colors);
  return (
    <ScreenLayout title="Analytics" subtitle="Healthcare intelligence overview" scroll={false}>
      <StaggerFadeIn index={0}>
        <View style={[styles.heroRow, compact && styles.heroRowCompact]}>
          <GlassCard style={styles.heroCard}>
            <Text style={styles.heroLabel}>Monthly Health Index</Text>
            <Text style={styles.heroValue}>92.4</Text>
            <Text style={styles.heroTrend}>+2.8% vs last month</Text>
          </GlassCard>
          <GlassCard style={styles.heroCard}>
            <Text style={styles.heroLabel}>Live Patients</Text>
            <Text style={styles.heroValue}>284</Text>
            <Text style={styles.heroTrend}>Stable load</Text>
          </GlassCard>
        </View>
      </StaggerFadeIn>

      <View style={styles.grid}>
        {metrics.map((item, index) => (
          <StaggerFadeIn key={item.label} index={index}>
          <GlassCard style={[styles.card, { width: compact ? '100%' : '48%' }]}>
            <Text style={styles.label}>{item.label}</Text>
            <Text style={styles.value}>{item.value}</Text>
            <Text style={styles.trend}>{item.trend} this month</Text>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${item.progress}%` }]} />
            </View>
          </GlassCard>
          </StaggerFadeIn>
        ))}
      </View>
    </ScreenLayout>
  );
}

const createStyles = (colors) => StyleSheet.create({
  heroRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  heroRowCompact: {
    flexDirection: 'column',
  },
  heroCard: {
    flex: 1,
    padding: 12,
  },
  heroLabel: {
    color: colors.subtext,
    ...typography.caption,
  },
  heroValue: {
    marginTop: 4,
    color: colors.primaryLight,
    ...typography.h2,
  },
  heroTrend: {
    color: colors.success,
    ...typography.caption,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  card: {
    width: '48%',
    padding: 12,
    marginBottom: 10,
  },
  label: {
    color: colors.subtext,
    ...typography.caption,
  },
  value: {
    color: colors.text,
    ...typography.h2,
    marginTop: 6,
  },
  trend: {
    color: colors.success,
    marginTop: 4,
    ...typography.caption,
  },
  progressTrack: {
    marginTop: 10,
    width: '100%',
    height: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(148,163,184,0.20)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: colors.primary,
  },
});
