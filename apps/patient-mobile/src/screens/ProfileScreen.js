import React, { useState } from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useAuth } from '../context/AuthContext';
import ScreenLayout from '../components/ScreenLayout';
import { typography } from '../theme/typography';
import StaggerFadeIn from '../components/StaggerFadeIn';
import { useTheme } from '../context/ThemeContext';

export default function ProfileScreen() {
  const { user, logout, refreshProfile } = useAuth();
  const { mode, setMode, colors } = useTheme();
  const styles = createStyles(colors);
  const [loading, setLoading] = useState(false);

  const handleRefresh = async () => {
    try {
      setLoading(true);
      await refreshProfile();
    } catch (error) {
      Alert.alert('Refresh failed', error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await logout();
  };

  return (
    <ScreenLayout title="My Profile" subtitle="Account, session and app access" scroll>
      <StaggerFadeIn index={0}>
      <View style={styles.card}>
        <Text style={styles.label}>Name</Text>
        <Text style={styles.value}>{user?.name || '-'}</Text>

        <Text style={styles.label}>Email</Text>
        <Text style={styles.value}>{user?.email || '-'}</Text>

        <Text style={styles.label}>Role</Text>
        <Text style={styles.value}>{user?.role || 'patient'}</Text>
      </View>
      </StaggerFadeIn>

      <StaggerFadeIn index={1}>
      <View style={styles.themeRow}>
        <TouchableOpacity
          style={[styles.themeBtn, mode === 'light' && styles.themeBtnActive]}
          onPress={() => setMode('light')}
        >
          <Text style={[styles.themeText, mode === 'light' && styles.themeTextActive]}>Light</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.themeBtn, mode === 'dark' && styles.themeBtnActive]}
          onPress={() => setMode('dark')}
        >
          <Text style={[styles.themeText, mode === 'dark' && styles.themeTextActive]}>Dark</Text>
        </TouchableOpacity>
      </View>
      </StaggerFadeIn>

      <StaggerFadeIn index={2}>
      <TouchableOpacity style={styles.secondaryBtn} onPress={handleRefresh} disabled={loading}>
        <Text style={styles.secondaryText}>{loading ? 'Refreshing...' : 'Refresh Profile'}</Text>
      </TouchableOpacity>
      </StaggerFadeIn>

      <StaggerFadeIn index={3}>
      <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
        <Text style={styles.logoutText}>Logout</Text>
      </TouchableOpacity>
      </StaggerFadeIn>
    </ScreenLayout>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    card: {
      backgroundColor: colors.surface,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 14,
    },
    label: {
      color: colors.subtext,
      textTransform: 'uppercase',
      marginTop: 8,
      ...typography.caption,
    },
    value: {
      color: colors.text,
      marginTop: 3,
      ...typography.body,
    },
    themeRow: {
      marginTop: 14,
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 10,
    },
    themeBtn: {
      flexGrow: 1,
      minWidth: 120,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      borderRadius: 10,
      alignItems: 'center',
      paddingVertical: 10,
    },
    themeBtnActive: {
      borderColor: colors.primary,
      backgroundColor: colors.surfaceAlt,
    },
    themeText: {
      color: colors.subtext,
      ...typography.button,
    },
    themeTextActive: {
      color: colors.primaryLight,
    },
    secondaryBtn: {
      marginTop: 16,
      borderWidth: 1,
      borderColor: colors.primary,
      borderRadius: 10,
      paddingVertical: 11,
      alignItems: 'center',
      backgroundColor: colors.surface,
    },
    secondaryText: {
      color: colors.primaryLight,
      ...typography.button,
    },
    logoutBtn: {
      marginTop: 10,
      backgroundColor: colors.danger,
      borderRadius: 10,
      paddingVertical: 11,
      alignItems: 'center',
    },
    logoutText: {
      color: '#fff',
      ...typography.button,
    },
  });
