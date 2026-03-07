import React, { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, RefreshControl, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import ScreenLayout from '../components/ScreenLayout';
import { listDiagnostics } from '../services/diagnosticService';
import { explainDiagnosticWithPython } from '../services/aiService';
import GlassCard from '../components/GlassCard';
import StaggerFadeIn from '../components/StaggerFadeIn';
import { typography } from '../theme/typography';
import { useTheme } from '../context/ThemeContext';
import { formatDateWithDay } from '../utils/dateTime';
import { useAuth } from '../context/AuthContext';

function ReportCard({ item, onExplain, styles }) {
  return (
    <TouchableOpacity onPress={() => onExplain(item)} activeOpacity={0.88}>
      <GlassCard style={styles.card}>
      <View style={styles.rowBetween}>
        <Text style={styles.type}>{item.type || 'lab'}</Text>
        <Text style={styles.date}>{formatDateWithDay(item.date)}</Text>
      </View>
      <Text style={styles.title}>{item.test}</Text>
      <Text style={styles.meta}>Result: {item.result}</Text>
      <Text style={styles.meta}>Status: {item.status}</Text>
      {!!item.doctor && <Text style={styles.meta}>Doctor: {item.doctor}</Text>}
      {!!item.referenceRange && <Text style={styles.meta}>Reference: {item.referenceRange}</Text>}
      {!!item.description && <Text style={styles.preview}>{item.description}</Text>}
      {!!item.additionalNotes && <Text style={styles.preview}>Notes: {item.additionalNotes}</Text>}
      <Text style={styles.tap}>Tap for AI explanation</Text>
      </GlassCard>
    </TouchableOpacity>
  );
}

export default function DiagnosticsScreen() {
  const { token, user } = useAuth();
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [explainLoading, setExplainLoading] = useState(false);
  const [explanation, setExplanation] = useState(null);

  const stats = useMemo(() => {
    return items.reduce(
      (acc, item) => {
        const type = (item.type || 'lab').toLowerCase();
        acc[type] = (acc[type] || 0) + 1;
        return acc;
      },
      { vital: 0, lab: 0, imaging: 0, genetic: 0 }
    );
  }, [items]);

  const loadData = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      const data = await listDiagnostics({
        token,
        patientEmail: user?.email,
      });
      setItems(data || []);
    } catch (error) {
      Alert.alert('Failed', error.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token, user?.email]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const handleExplain = async (item) => {
    try {
      setExplainLoading(true);
      const response = await explainDiagnosticWithPython({
        test: item.test,
        result: item.result,
        type: item.type,
        status: item.status,
        doctor: item.doctor,
      });
      setExplanation({ source: item, data: response.data });
    } catch (error) {
      Alert.alert('AI explanation failed', error.message);
    } finally {
      setExplainLoading(false);
    }
  };

  return (
    <ScreenLayout title="Diagnostics" subtitle="Reports, trends and AI interpretation" scroll={false}>
      <StaggerFadeIn index={0}>
      <View style={styles.statsRow}>
        <GlassCard style={styles.statCard}><Text style={styles.statLabel}>Vital</Text><Text style={styles.statValue}>{stats.vital}</Text></GlassCard>
        <GlassCard style={styles.statCard}><Text style={styles.statLabel}>Lab</Text><Text style={styles.statValue}>{stats.lab}</Text></GlassCard>
        <GlassCard style={styles.statCard}><Text style={styles.statLabel}>Imaging</Text><Text style={styles.statValue}>{stats.imaging}</Text></GlassCard>
        <GlassCard style={styles.statCard}><Text style={styles.statLabel}>Genetic</Text><Text style={styles.statValue}>{stats.genetic}</Text></GlassCard>
      </View>
      </StaggerFadeIn>

      {explanation && (
        <StaggerFadeIn index={1}>
        <GlassCard style={styles.explainCard}>
          <Text style={styles.explainTitle}>AI Explanation • {explanation.source.test}</Text>
          <Text style={styles.explainMeta}>Severity: {explanation.data.severity}</Text>
          <Text style={styles.explainText}>{explanation.data.summary}</Text>
          {Array.isArray(explanation.data.next_steps) && explanation.data.next_steps.map((step, index) => (
            <Text key={`${step}-${index}`} style={styles.step}>• {step}</Text>
          ))}
        </GlassCard>
        </StaggerFadeIn>
      )}

      {explainLoading && <ActivityIndicator color={colors.primary} style={{ marginBottom: 10 }} />}

      {loading ? (
        <View style={styles.listContainer}>
          <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 20 }} />
        </View>
      ) : (
        <FlatList
          style={styles.list}
          nestedScrollEnabled
          data={items}
          keyExtractor={(item) => String(item.id || item._id)}
          renderItem={({ item, index }) => (
            <StaggerFadeIn index={index + 2}>
              <ReportCard item={item} onExplain={handleExplain} styles={styles} />
            </StaggerFadeIn>
          )}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => loadData(true)} tintColor={colors.primary} />}
          ListEmptyComponent={<Text style={styles.empty}>No diagnostics found.</Text>}
          contentContainerStyle={styles.listContent}
        />
      )}
    </ScreenLayout>
  );
}

const createStyles = (colors) => StyleSheet.create({
  statsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  statCard: {
    flexBasis: '48%',
    flexGrow: 1,
    padding: 8,
  },
  statLabel: {
    color: colors.subtext,
    textTransform: 'uppercase',
    ...typography.caption,
  },
  statValue: {
    color: colors.text,
    ...typography.h3,
    marginTop: 4,
  },
  explainCard: {
    borderColor: colors.primary,
    padding: 12,
    marginBottom: 12,
  },
  explainTitle: {
    color: colors.text,
    ...typography.button,
    marginBottom: 4,
  },
  explainMeta: {
    color: colors.warning,
    ...typography.button,
    marginBottom: 6,
  },
  explainText: {
    color: colors.subtext,
    marginBottom: 6,
    ...typography.body,
  },
  step: {
    color: colors.text,
    ...typography.body,
  },
  card: {
    padding: 12,
    marginBottom: 10,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  type: {
    color: colors.primaryLight,
    textTransform: 'capitalize',
    fontWeight: '700',
  },
  date: {
    color: colors.subtext,
    ...typography.caption,
  },
  title: {
    color: colors.text,
    ...typography.h3,
    marginBottom: 4,
  },
  meta: {
    color: colors.subtext,
    marginBottom: 4,
    ...typography.caption,
  },
  preview: {
    color: colors.text,
    marginTop: 2,
    ...typography.body,
  },
  tap: {
    marginTop: 8,
    color: colors.primaryLight,
    ...typography.button,
  },
  empty: {
    textAlign: 'center',
    color: colors.subtext,
    marginTop: 20,
  },
  listContainer: {
    flex: 1,
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingBottom: 20,
  },
});
