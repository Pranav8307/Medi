import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useAuth } from '../context/AuthContext';
import GlassCard from '../components/GlassCard';
import GlowButton from '../components/GlowButton';
import { LinearGradient } from 'expo-linear-gradient';
import { typography } from '../theme/typography';
import StaggerFadeIn from '../components/StaggerFadeIn';
import { useTheme } from '../context/ThemeContext';
import { APP_NAME } from '../config/branding';

export default function LoginScreen({ navigation }) {
  const { login } = useAuth();
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    try {
      if (!email || !password) {
        Alert.alert('Missing fields', 'Please enter email and password.');
        return;
      }

      setLoading(true);
      await login({ email, password });
    } catch (error) {
      Alert.alert('Login failed', error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <LinearGradient colors={[colors.bg, colors.bg2, colors.bg]} style={styles.container}>
      <View style={styles.orbA} />
      <View style={styles.orbB} />

      <KeyboardAvoidingView
        style={{ flex: 1, justifyContent: 'center' }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scrollContent}>
          <StaggerFadeIn index={0}>
          <GlassCard style={styles.card}>
            <Text style={styles.title}>Welcome Back</Text>
            <Text style={styles.subtitle}>Sign in to continue your healthcare journey</Text>

        <TextInput
          style={styles.input}
          value={email}
          onChangeText={setEmail}
          placeholder="Email"
          placeholderTextColor={colors.subtext}
          autoCapitalize="none"
          keyboardType="email-address"
        />
        <TextInput
          style={styles.input}
          value={password}
          onChangeText={setPassword}
          placeholder="Password"
          placeholderTextColor={colors.subtext}
          secureTextEntry
        />

            <GlowButton title={loading ? 'Signing in...' : 'Sign In'} onPress={handleSubmit} disabled={loading} />

            <TouchableOpacity onPress={() => navigation.navigate('Register')}>
              <Text style={styles.link}>Don’t have an account? Register</Text>
            </TouchableOpacity>
          </GlassCard>
          </StaggerFadeIn>
          <Text style={styles.footer}>{APP_NAME} • Secure patient access</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const createStyles = (colors) => StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    padding: 18,
  },
  orbA: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 999,
    backgroundColor: 'rgba(34,211,238,0.10)',
    top: -60,
    right: -60,
  },
  orbB: {
    position: 'absolute',
    width: 240,
    height: 240,
    borderRadius: 999,
    backgroundColor: 'rgba(139,92,246,0.14)',
    bottom: -90,
    left: -70,
  },
  title: {
    ...typography.h1,
    color: colors.text,
  },
  subtitle: {
    marginTop: 8,
    marginBottom: 24,
    color: colors.subtext,
    ...typography.body,
  },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 12,
    color: colors.text,
  },
  link: {
    textAlign: 'center',
    marginTop: 18,
    color: colors.primaryLight,
    ...typography.button,
  },
  footer: {
    marginTop: 16,
    color: colors.subtext,
    textAlign: 'center',
    ...typography.caption,
  },
});
