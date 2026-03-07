import React, { useCallback, useEffect, useState } from 'react';
import { Alert, FlatList, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import ScreenLayout from '../components/ScreenLayout';
import GlassCard from '../components/GlassCard';
import GlowButton from '../components/GlowButton';
import { typography } from '../theme/typography';
import { useTheme } from '../context/ThemeContext';
import {
  addMedicationReminder,
  listMedicationReminders,
  markMedicationTaken,
  removeMedicationReminder,
  toggleMedicationReminder,
} from '../services/medicationReminderService';

function ReminderItem({ item, onToggle, onTake, onRemove, styles }) {
  return (
    <GlassCard style={styles.itemCard}>
      <View style={styles.rowBetween}>
        <Text style={styles.medName}>{item.medicineName}</Text>
        <Text style={[styles.status, item.active ? styles.active : styles.paused]}>
          {item.active ? 'Active' : 'Paused'}
        </Text>
      </View>
      {!!item.dosage && <Text style={styles.meta}>Dose: {item.dosage}</Text>}
      {!!item.schedule && <Text style={styles.meta}>Schedule: {item.schedule}</Text>}
      {!!item.lastTakenAt && <Text style={styles.meta}>Last taken: {new Date(item.lastTakenAt).toLocaleString()}</Text>}

      <View style={styles.actions}>
        <TouchableOpacity style={styles.actionBtn} onPress={() => onToggle(item.id)}>
          <Text style={styles.actionText}>{item.active ? 'Pause' : 'Resume'}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionBtn} onPress={() => onTake(item.id)}>
          <Text style={styles.actionText}>Mark Taken</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.actionBtn, styles.deleteBtn]} onPress={() => onRemove(item.id)}>
          <Text style={[styles.actionText, styles.deleteText]}>Delete</Text>
        </TouchableOpacity>
      </View>
    </GlassCard>
  );
}

export default function MedicationRemindersScreen({ route }) {
  const { colors } = useTheme();
  const styles = createStyles(colors);

  const [medicineName, setMedicineName] = useState('');
  const [dosage, setDosage] = useState('');
  const [schedule, setSchedule] = useState('');
  const [items, setItems] = useState([]);

  useEffect(() => {
    const prefill = route?.params?.prefillReminder;
    if (!prefill) return;

    if (prefill.medicineName) setMedicineName(prefill.medicineName);
    if (prefill.dosage) setDosage(prefill.dosage);
    if (prefill.schedule) setSchedule(prefill.schedule);
  }, [route?.params]);

  const load = async () => {
    const data = await listMedicationReminders();
    setItems(data || []);
  };

  useFocusEffect(
    useCallback(() => {
      load();
    }, [])
  );

  const onAdd = async () => {
    if (!medicineName.trim()) {
      Alert.alert('Missing medicine', 'Please enter medicine name.');
      return;
    }

    const next = await addMedicationReminder({
      medicineName,
      dosage,
      schedule,
      active: true,
    });
    setItems(next);
    setMedicineName('');
    setDosage('');
    setSchedule('');
  };

  const onToggle = async (id) => {
    const next = await toggleMedicationReminder(id);
    setItems(next);
  };

  const onTake = async (id) => {
    const next = await markMedicationTaken(id);
    setItems(next);
  };

  const onRemove = async (id) => {
    const next = await removeMedicationReminder(id);
    setItems(next);
  };

  return (
    <ScreenLayout title="Medication Reminders" subtitle="Track medicine schedules and adherence" scroll={false}>
      <View style={styles.form}>
        <TextInput
          style={styles.input}
          value={medicineName}
          onChangeText={setMedicineName}
          placeholder="Medicine name"
          placeholderTextColor={colors.subtext}
        />
        <TextInput
          style={styles.input}
          value={dosage}
          onChangeText={setDosage}
          placeholder="Dosage (e.g., 500 mg)"
          placeholderTextColor={colors.subtext}
        />
        <TextInput
          style={styles.input}
          value={schedule}
          onChangeText={setSchedule}
          placeholder="Schedule (e.g., 8 AM, 8 PM)"
          placeholderTextColor={colors.subtext}
        />
        <GlowButton title="Add Reminder" onPress={onAdd} />
      </View>

      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <ReminderItem
            item={item}
            onToggle={onToggle}
            onTake={onTake}
            onRemove={onRemove}
            styles={styles}
          />
        )}
        contentContainerStyle={{ paddingBottom: 18 }}
        ListEmptyComponent={<Text style={styles.empty}>No reminders yet. Add your first medicine reminder.</Text>}
      />
    </ScreenLayout>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    form: {
      marginBottom: 10,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      backgroundColor: colors.surface,
      padding: 10,
    },
    input: {
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 10,
      backgroundColor: colors.surfaceAlt,
      color: colors.text,
      paddingHorizontal: 12,
      paddingVertical: 10,
      marginBottom: 8,
    },
    itemCard: {
      marginBottom: 10,
      padding: 12,
    },
    rowBetween: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 8,
      marginBottom: 6,
    },
    medName: {
      color: colors.text,
      ...typography.button,
    },
    status: {
      fontSize: 11,
      borderWidth: 1,
      borderRadius: 999,
      paddingHorizontal: 8,
      paddingVertical: 3,
      overflow: 'hidden',
    },
    active: {
      color: colors.success,
      borderColor: colors.success,
    },
    paused: {
      color: colors.warning,
      borderColor: colors.warning,
    },
    meta: {
      color: colors.subtext,
      marginBottom: 3,
      ...typography.caption,
    },
    actions: {
      marginTop: 8,
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    actionBtn: {
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 8,
      paddingVertical: 8,
      paddingHorizontal: 10,
      backgroundColor: colors.surfaceAlt,
    },
    actionText: {
      color: colors.text,
      ...typography.caption,
      fontWeight: '700',
    },
    deleteBtn: {
      borderColor: colors.danger,
    },
    deleteText: {
      color: colors.danger,
    },
    empty: {
      marginTop: 20,
      textAlign: 'center',
      color: colors.subtext,
      ...typography.body,
    },
  });
