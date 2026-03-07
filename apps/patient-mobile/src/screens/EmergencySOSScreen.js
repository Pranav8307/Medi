import React, { useState } from 'react';
import { Alert, Linking, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import ScreenLayout from '../components/ScreenLayout';
import GlowButton from '../components/GlowButton';
import { typography } from '../theme/typography';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { triggerSos } from '../services/careAssistantService';

const emergencyTypes = ['medical', 'cardiac', 'respiratory', 'fall', 'other'];
const severities = ['high', 'critical'];

export default function EmergencySOSScreen() {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const { token, user } = useAuth();

  const [emergencyType, setEmergencyType] = useState('medical');
  const [severity, setSeverity] = useState('high');
  const [symptoms, setSymptoms] = useState('');
  const [locationLabel, setLocationLabel] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [loading, setLoading] = useState(false);

  const handleTriggerSos = async () => {
    try {
      setLoading(true);
      const response = await triggerSos(token, {
        patientName: user?.name,
        patientEmail: user?.email,
        emergencyType,
        severity,
        symptoms,
        locationLabel,
        emergencyContactName: contactName,
        emergencyContactPhone: contactPhone,
      });

      const data = response?.data || {};
      Alert.alert(
        'SOS Triggered',
        `${data.message || 'Emergency request submitted.'}\nEmergency number: ${data.emergencyCallNumber || '112'}`,
        [
          {
            text: 'Call 112',
            onPress: () => Linking.openURL('tel:112').catch(() => {}),
          },
          {
            text: 'Nearest Hospital',
            onPress: () => {
              if (data.nearbyHospitalUrl) {
                Linking.openURL(data.nearbyHospitalUrl).catch(() => {});
              }
            },
          },
          { text: 'OK' },
        ]
      );
    } catch (error) {
      Alert.alert('SOS failed', error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenLayout title="Emergency SOS" subtitle="Immediate help and nearest hospital guidance">
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Emergency Type</Text>
        <View style={styles.chipRow}>
          {emergencyTypes.map((item) => (
            <TouchableOpacity
              key={item}
              style={[styles.chip, emergencyType === item && styles.chipActive]}
              onPress={() => setEmergencyType(item)}
            >
              <Text style={[styles.chipText, emergencyType === item && styles.chipTextActive]}>
                {item}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={[styles.sectionTitle, { marginTop: 10 }]}>Severity</Text>
        <View style={styles.chipRow}>
          {severities.map((item) => (
            <TouchableOpacity
              key={item}
              style={[styles.chip, severity === item && styles.chipDangerActive]}
              onPress={() => setSeverity(item)}
            >
              <Text style={[styles.chipText, severity === item && styles.chipTextActive]}>
                {item}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <TextInput
          style={[styles.input, styles.textArea]}
          value={symptoms}
          onChangeText={setSymptoms}
          placeholder="Describe symptoms quickly (e.g., chest pain, dizziness)"
          placeholderTextColor={colors.subtext}
          multiline
        />
        <TextInput
          style={styles.input}
          value={locationLabel}
          onChangeText={setLocationLabel}
          placeholder="Current location (optional)"
          placeholderTextColor={colors.subtext}
        />
        <TextInput
          style={styles.input}
          value={contactName}
          onChangeText={setContactName}
          placeholder="Emergency contact name (optional)"
          placeholderTextColor={colors.subtext}
        />
        <TextInput
          style={styles.input}
          value={contactPhone}
          onChangeText={setContactPhone}
          placeholder="Emergency contact phone (optional)"
          placeholderTextColor={colors.subtext}
          keyboardType="phone-pad"
        />

        <GlowButton
          title={loading ? 'Triggering SOS...' : 'Trigger SOS'}
          onPress={handleTriggerSos}
          style={styles.sosBtn}
        />
      </View>
    </ScreenLayout>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    card: {
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 14,
      backgroundColor: colors.surface,
      padding: 12,
    },
    sectionTitle: {
      color: colors.text,
      ...typography.button,
      marginBottom: 8,
    },
    chipRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    chip: {
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 999,
      paddingHorizontal: 10,
      paddingVertical: 6,
      backgroundColor: colors.surfaceAlt,
    },
    chipActive: {
      borderColor: colors.primary,
      backgroundColor: colors.chip,
    },
    chipDangerActive: {
      borderColor: colors.danger,
      backgroundColor: 'rgba(239,68,68,0.16)',
    },
    chipText: {
      color: colors.subtext,
      ...typography.caption,
      textTransform: 'capitalize',
    },
    chipTextActive: {
      color: colors.text,
      fontWeight: '700',
    },
    input: {
      marginTop: 10,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 10,
      backgroundColor: colors.surfaceAlt,
      color: colors.text,
      paddingHorizontal: 12,
      paddingVertical: 10,
    },
    textArea: {
      minHeight: 70,
      textAlignVertical: 'top',
    },
    sosBtn: {
      marginTop: 14,
    },
  });

