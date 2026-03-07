import React, { useState } from 'react';
import { Alert, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import ScreenLayout from '../components/ScreenLayout';
import StaggerFadeIn from '../components/StaggerFadeIn';
import { typography } from '../theme/typography';
import { useTheme } from '../context/ThemeContext';
import { formatDateWithDay } from '../utils/dateTime';

const orders = [
  { id: 'ORD-10021', status: 'Delivered', date: '2026-02-24', items: 'Paracetamol, Vitamin D' },
  { id: 'ORD-10018', status: 'In Transit', date: '2026-02-19', items: 'Blood pressure tablets' },
  { id: 'ORD-10002', status: 'Delivered', date: '2026-02-01', items: 'Diabetes medication refill' },
];

export default function HistoryScreen() {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const [trackId, setTrackId] = useState('');

  const onTrack = () => {
    if (!trackId.trim()) {
      Alert.alert('Missing ID', 'Please enter an order ID to track.');
      return;
    }
    Alert.alert('Tracking', `Live tracking loaded for ${trackId}`);
  };

  return (
    <ScreenLayout title="Order & History" subtitle="Medicine orders, tracking and quick actions">
      <StaggerFadeIn index={0}>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Track order</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter Order ID"
          placeholderTextColor={colors.subtext}
          value={trackId}
          onChangeText={setTrackId}
        />
        <TouchableOpacity style={styles.primaryBtn} onPress={onTrack}>
          <Text style={styles.primaryText}>Track</Text>
        </TouchableOpacity>
      </View>
      </StaggerFadeIn>

      {orders.map((order, index) => (
        <StaggerFadeIn key={order.id} index={index + 1}>
        <View style={styles.card}>
          <Text style={styles.orderId}>{order.id}</Text>
          <Text style={styles.meta}>Date: {formatDateWithDay(order.date)}</Text>
          <Text style={styles.meta}>Items: {order.items}</Text>
          <Text style={[styles.meta, order.status === 'Delivered' ? styles.success : styles.warning]}>
            Status: {order.status}
          </Text>

          <View style={styles.actions}>
            <TouchableOpacity style={styles.secondaryBtn} onPress={() => Alert.alert('Details', `Showing details for ${order.id}`)}>
              <Text style={styles.secondaryText}>Details</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.secondaryBtn} onPress={() => Alert.alert('Reorder', `Reordering ${order.id}`)}>
              <Text style={styles.secondaryText}>Reorder</Text>
            </TouchableOpacity>
          </View>
        </View>
        </StaggerFadeIn>
      ))}
    </ScreenLayout>
  );
}

const createStyles = (colors) => StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
  },
  cardTitle: {
    color: colors.text,
    ...typography.button,
    marginBottom: 8,
  },
  input: {
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    color: colors.text,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 8,
  },
  primaryBtn: {
    backgroundColor: colors.primary,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  primaryText: {
    color: '#fff',
    ...typography.button,
  },
  orderId: {
    color: colors.text,
    ...typography.h3,
    marginBottom: 4,
  },
  meta: {
    color: colors.subtext,
    marginBottom: 3,
    ...typography.caption,
  },
  success: {
    color: colors.success,
  },
  warning: {
    color: colors.warning,
  },
  actions: {
    marginTop: 10,
    flexDirection: 'row',
    gap: 8,
  },
  secondaryBtn: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  secondaryText: {
    color: colors.text,
    ...typography.button,
  },
});
