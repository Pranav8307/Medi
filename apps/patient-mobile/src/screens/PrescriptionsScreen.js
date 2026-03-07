import React, { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, RefreshControl, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import ScreenLayout from '../components/ScreenLayout';
import { listPrescriptions } from '../services/prescriptionService';
import GlassCard from '../components/GlassCard';
import GlowButton from '../components/GlowButton';
import { typography } from '../theme/typography';
import StaggerFadeIn from '../components/StaggerFadeIn';
import { useTheme } from '../context/ThemeContext';
import { formatDateWithDay } from '../utils/dateTime';
import { useAuth } from '../context/AuthContext';

const tabs = ['active', 'history', 'expired'];

function mapStatus(status) {
  if (status === 'active') return 'active';
  if (status === 'expired') return 'expired';
  return 'history';
}

function PrescriptionCard({ item, styles, onSetReminder }) {
  return (
    <GlassCard style={styles.card}>
      <View style={styles.rowBetween}>
        <Text style={styles.id}>#{item.id || item._id}</Text>
        <Text style={[styles.status, mapStatus(item.status) === 'active' ? styles.active : styles.history]}>
          {item.status || 'active'}
        </Text>
      </View>

      <Text style={styles.doc}>Doctor: {item.doctor}</Text>
      {!!item.doctorSpecialty && <Text style={styles.meta}>Specialty: {item.doctorSpecialty}</Text>}
      {!!item.condition && <Text style={styles.meta}>For: {item.condition}</Text>}
      {Array.isArray(item.medicines) && item.medicines.map((med, idx) => (
        <Text key={`${med.name}-${idx}`} style={styles.meta}>
          - {med.name} ({med.dose}), {med.frequency}, {med.duration || 'duration N/A'}, {med.instructions || 'as directed'}
        </Text>
      ))}
      {!!item.notes && <Text style={styles.meta}>Notes: {item.notes}</Text>}
      {!!item.validUntil && <Text style={styles.meta}>Valid until: {formatDateWithDay(item.validUntil)}</Text>}

      <View style={styles.actions}>
        <GlowButton title="View Details" onPress={() => Alert.alert('Details', 'Detailed prescription view opened')} style={styles.primaryBtn} />
        <TouchableOpacity style={styles.secondaryBtn} onPress={() => Alert.alert('Order', 'Redirecting to pharmacy ordering flow')}>
          <Text style={styles.secondaryText}>Order</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.secondaryBtn} onPress={() => onSetReminder(item)}>
          <Text style={styles.secondaryText}>Set Reminder</Text>
        </TouchableOpacity>
      </View>
    </GlassCard>
  );
}

export default function PrescriptionsScreen({ navigation }) {
  const { token, user } = useAuth();
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [tab, setTab] = useState('active');

  const loadData = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      const data = await listPrescriptions({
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

  const filtered = useMemo(() => {
    return items.filter((item) => mapStatus(item.status) === tab);
  }, [items, tab]);

  return (
    <ScreenLayout title="E-Prescriptions" subtitle="Doctor instructions, dosage and duration" scroll={false}>
      <StaggerFadeIn index={0}>
        <View style={styles.tabs}>
          {tabs.map((name) => (
            <TouchableOpacity key={name} style={[styles.tab, tab === name && styles.tabActive]} onPress={() => setTab(name)}>
              <Text style={[styles.tabText, tab === name && styles.tabTextActive]}>{name.toUpperCase()}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </StaggerFadeIn>

      {loading ? (
        <View style={styles.listContainer}>
          <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 20 }} />
        </View>
      ) : (
        <FlatList
          style={styles.list}
          nestedScrollEnabled
          data={filtered}
          keyExtractor={(item) => String(item.id || item._id)}
          renderItem={({ item, index }) => (
            <StaggerFadeIn index={index + 1}>
              <PrescriptionCard
                item={item}
                styles={styles}
                onSetReminder={(prescription) => {
                  const firstMedicine = Array.isArray(prescription.medicines) ? prescription.medicines[0] : null;
                  navigation.navigate('MedicationReminders', {
                    prefillReminder: {
                      medicineName: firstMedicine?.name || '',
                      dosage: firstMedicine?.dose || '',
                      schedule: firstMedicine?.frequency || '',
                    },
                  });
                }}
              />
            </StaggerFadeIn>
          )}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => loadData(true)} tintColor={colors.primary} />}
          ListEmptyComponent={<Text style={styles.empty}>No prescriptions in this tab.</Text>}
          contentContainerStyle={styles.listContent}
        />
      )}
    </ScreenLayout>
  );
}

const createStyles = (colors) => StyleSheet.create({
  tabs: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    alignItems: 'center',
    backgroundColor: colors.surface,
  },
  tabActive: {
    borderColor: colors.primary,
    backgroundColor: colors.chip,
  },
  tabText: {
    color: colors.subtext,
    ...typography.caption,
    fontWeight: '600',
  },
  tabTextActive: {
    color: colors.primaryLight,
  },
  card: {
    padding: 12,
    marginBottom: 10,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  id: {
    color: colors.text,
    ...typography.button,
  },
  status: {
    textTransform: 'capitalize',
    ...typography.caption,
    fontWeight: '700',
  },
  active: {
    color: colors.success,
  },
  history: {
    color: colors.warning,
  },
  doc: {
    color: colors.text,
    ...typography.button,
    marginBottom: 3,
  },
  meta: {
    color: colors.subtext,
    marginBottom: 3,
    ...typography.caption,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  primaryBtn: {
    minWidth: 130,
    flexGrow: 1,
  },
  secondaryBtn: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    flexGrow: 1,
    alignItems: 'center',
  },
  secondaryText: {
    color: colors.text,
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
