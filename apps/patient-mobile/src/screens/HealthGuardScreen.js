import React, { useMemo, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import ScreenLayout from '../components/ScreenLayout';
import GlassCard from '../components/GlassCard';
import GlowButton from '../components/GlowButton';
import { typography } from '../theme/typography';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { getRiskWarning, getSmartDoctorRecommendations } from '../services/careAssistantService';
import { listDiagnostics } from '../services/diagnosticService';

export default function HealthGuardScreen({ navigation }) {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const { token } = useAuth();

  const [symptoms, setSymptoms] = useState('');
  const [history, setHistory] = useState('');
  const [location, setLocation] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [riskData, setRiskData] = useState(null);
  const [recommendationData, setRecommendationData] = useState(null);

  const severityColor = useMemo(() => {
    const severity = String(riskData?.severity || '').toLowerCase();
    if (severity === 'critical') return colors.danger;
    if (severity === 'high') return '#f97316';
    if (severity === 'medium') return colors.warning;
    return colors.success;
  }, [riskData, colors]);

  const handleAnalyze = async () => {
    if (!symptoms.trim() && !history.trim()) {
      Alert.alert('Input needed', 'Please enter symptoms or history before analysis.');
      return;
    }

    try {
      setAnalyzing(true);
      const diagnostics = await listDiagnostics().catch(() => []);

      const [riskResponse, recommendationResponse] = await Promise.all([
        getRiskWarning(token, {
          symptoms,
          history,
          diagnostics: diagnostics.slice(0, 8),
        }),
        getSmartDoctorRecommendations({
          token,
          symptoms,
          location,
        }),
      ]);

      setRiskData(riskResponse?.data || null);
      setRecommendationData(recommendationResponse || null);
    } catch (error) {
      Alert.alert('Analysis failed', error.message);
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <ScreenLayout title="Health Guard AI" subtitle="Early risk warning + smart specialist recommendations">
      <ScrollView contentContainerStyle={{ paddingBottom: 16 }}>
        <GlassCard style={styles.formCard}>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={symptoms}
            onChangeText={setSymptoms}
            placeholder="Current symptoms (e.g., chest pain, breathlessness)"
            placeholderTextColor={colors.subtext}
            multiline
          />
          <TextInput
            style={[styles.input, styles.textArea]}
            value={history}
            onChangeText={setHistory}
            placeholder="Relevant history (e.g., hypertension, diabetes)"
            placeholderTextColor={colors.subtext}
            multiline
          />
          <TextInput
            style={styles.input}
            value={location}
            onChangeText={setLocation}
            placeholder="Location (optional, for recommendation)"
            placeholderTextColor={colors.subtext}
          />
          <GlowButton title={analyzing ? 'Analyzing...' : 'Run AI Risk Scan'} onPress={handleAnalyze} />
          <TouchableOpacity style={styles.sosLink} onPress={() => navigation.navigate('EmergencySOS')}>
            <Text style={styles.sosText}>Need urgent help? Open Emergency SOS</Text>
          </TouchableOpacity>
        </GlassCard>

        {analyzing && <ActivityIndicator color={colors.primary} style={{ marginTop: 14 }} />}

        {riskData && (
          <GlassCard style={styles.sectionCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.sectionTitle}>Risk Result</Text>
              <Text style={[styles.badge, { color: severityColor, borderColor: severityColor }]}>
                {(riskData.severity || 'unknown').toUpperCase()}
              </Text>
            </View>
            {!!riskData.triageSummary && <Text style={styles.summary}>{riskData.triageSummary}</Text>}
            {Array.isArray(riskData.warnings) && riskData.warnings.map((warning, index) => (
              <Text key={`${warning}-${index}`} style={styles.listText}>- {warning}</Text>
            ))}
            {Array.isArray(riskData.nextSteps) && riskData.nextSteps.length > 0 && (
              <View style={{ marginTop: 8 }}>
                <Text style={styles.stepTitle}>Suggested next steps</Text>
                {riskData.nextSteps.map((step, index) => (
                  <Text key={`${step}-${index}`} style={styles.listText}>- {step}</Text>
                ))}
              </View>
            )}
          </GlassCard>
        )}

        {recommendationData && (
          <GlassCard style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>
              Smart Recommendations ({recommendationData.inferredSpecialty || 'General Medicine'})
            </Text>
            {Array.isArray(recommendationData.doctors) && recommendationData.doctors.length > 0 ? (
              recommendationData.doctors.map((doctor, index) => (
                <View key={`${doctor.id || doctor.name}-${index}`} style={styles.doctorCard}>
                  <Text style={styles.doctorName}>{doctor.name}</Text>
                  <Text style={styles.doctorMeta}>{doctor.specialization}</Text>
                  {!!doctor.location && <Text style={styles.doctorMeta}>Location: {doctor.location}</Text>}
                  {!!doctor.rating && <Text style={styles.doctorMeta}>Rating: {doctor.rating}</Text>}
                </View>
              ))
            ) : (
              <Text style={styles.summary}>No matching doctors found. Try broadening symptoms/location.</Text>
            )}
          </GlassCard>
        )}
      </ScrollView>
    </ScreenLayout>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    formCard: {
      padding: 12,
    },
    input: {
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 10,
      backgroundColor: colors.surfaceAlt,
      color: colors.text,
      paddingHorizontal: 12,
      paddingVertical: 10,
      marginBottom: 10,
    },
    textArea: {
      minHeight: 70,
      textAlignVertical: 'top',
    },
    sosLink: {
      marginTop: 10,
      alignItems: 'center',
    },
    sosText: {
      color: colors.danger,
      ...typography.button,
    },
    sectionCard: {
      marginTop: 12,
      padding: 12,
    },
    rowBetween: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 8,
    },
    sectionTitle: {
      color: colors.text,
      ...typography.h3,
    },
    badge: {
      borderWidth: 1,
      borderRadius: 999,
      paddingHorizontal: 10,
      paddingVertical: 4,
      fontSize: 11,
      fontWeight: '700',
    },
    summary: {
      marginTop: 8,
      color: colors.subtext,
      ...typography.body,
    },
    stepTitle: {
      color: colors.text,
      ...typography.button,
      marginBottom: 4,
    },
    listText: {
      marginTop: 4,
      color: colors.subtext,
      ...typography.caption,
    },
    doctorCard: {
      marginTop: 10,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 10,
      backgroundColor: colors.surfaceAlt,
      padding: 10,
    },
    doctorName: {
      color: colors.text,
      ...typography.button,
    },
    doctorMeta: {
      marginTop: 2,
      color: colors.subtext,
      ...typography.caption,
    },
  });

