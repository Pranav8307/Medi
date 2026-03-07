import React from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import AmbientParticles from './AmbientParticles';
import { typography } from '../theme/typography';
import HolographicBackdrop from './HolographicBackdrop';
import { useTheme } from '../context/ThemeContext';

export default function ScreenLayout({ title, subtitle, children, scroll = true, right, keyboardAware = true }) {
  const { colors, isDark, toggleTheme } = useTheme();
  const insets = useSafeAreaInsets();
  const styles = createStyles(colors, insets.top);
  const dateLabel = new Date().toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
  const modeLabel = isDark ? 'Dark' : 'Light';

  return (
    <SafeAreaView style={styles.safe} edges={['left', 'right', 'bottom']}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        translucent
        backgroundColor="transparent"
      />
      <LinearGradient colors={[colors.bg, colors.bg2, colors.bg3]} style={styles.container}>
        <View style={styles.bgOrbTop} />
        <View style={styles.bgOrbBottom} />
        <HolographicBackdrop />
        <AmbientParticles />

        <KeyboardAvoidingView
          style={styles.flex}
          behavior={keyboardAware ? 'padding' : undefined}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 14 : 22}
        >
          {scroll ? (
            <ScrollView style={styles.inner} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
              <View style={styles.headerShell}>
                <View style={styles.metaRow}>
                  <View style={styles.metaChip}>
                    <Text style={styles.metaChipText}>{dateLabel}</Text>
                  </View>
                  <TouchableOpacity
                    style={[styles.metaChip, styles.modeChip]}
                    activeOpacity={0.85}
                    onPress={toggleTheme}
                    accessibilityRole="button"
                    accessibilityLabel={`Switch to ${isDark ? 'light' : 'dark'} mode`}
                  >
                    <Text style={styles.metaChipText}>{modeLabel} Mode</Text>
                  </TouchableOpacity>
                </View>
                <View style={styles.header}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.title}>{title}</Text>
                    {!!subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
                  </View>
                  {right}
                </View>
              </View>
              {children}
            </ScrollView>
          ) : (
            <View style={styles.inner}>
              <View style={styles.nonScrollContent}>
                <View style={styles.headerShell}>
                  <View style={styles.metaRow}>
                    <View style={styles.metaChip}>
                      <Text style={styles.metaChipText}>{dateLabel}</Text>
                    </View>
                    <TouchableOpacity
                      style={[styles.metaChip, styles.modeChip]}
                      activeOpacity={0.85}
                      onPress={toggleTheme}
                      accessibilityRole="button"
                      accessibilityLabel={`Switch to ${isDark ? 'light' : 'dark'} mode`}
                    >
                      <Text style={styles.metaChipText}>{modeLabel} Mode</Text>
                    </TouchableOpacity>
                  </View>
                  <View style={styles.header}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.title}>{title}</Text>
                      {!!subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
                    </View>
                    {right}
                  </View>
                </View>
                {children}
              </View>
            </View>
          )}
        </KeyboardAvoidingView>
      </LinearGradient>
    </SafeAreaView>
  );
}

const createStyles = (colors, topInset) =>
  StyleSheet.create({
    safe: {
      flex: 1,
      backgroundColor: colors.bg,
    },
    container: {
      flex: 1,
      position: 'relative',
    },
    flex: {
      flex: 1,
    },
    inner: {
      flex: 1,
    },
    content: {
      flexGrow: 1,
      padding: 16,
      paddingTop: topInset + 10,
      paddingBottom: 36,
    },
    nonScrollContent: {
      flex: 1,
      paddingHorizontal: 16,
      paddingTop: topInset + 10,
      paddingBottom: 20,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    headerShell: {
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surfaceStrong,
      padding: 12,
      marginBottom: 14,
      shadowColor: colors.shadow,
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.16,
      shadowRadius: 12,
      elevation: 6,
    },
    metaRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: 10,
      gap: 8,
    },
    metaChip: {
      borderRadius: 999,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surfaceAlt,
      paddingHorizontal: 10,
      paddingVertical: 5,
    },
    modeChip: {
      borderColor: colors.primary,
    },
    metaChipText: {
      color: colors.subtext,
      ...typography.caption,
    },
    title: {
      color: colors.text,
      ...typography.h2,
    },
    subtitle: {
      marginTop: 4,
      color: colors.subtext,
      ...typography.body,
    },
    bgOrbTop: {
      position: 'absolute',
      top: -90,
      right: -60,
      width: 220,
      height: 220,
      borderRadius: 999,
      backgroundColor: colors.glowBlue,
    },
    bgOrbBottom: {
      position: 'absolute',
      bottom: -120,
      left: -80,
      width: 260,
      height: 260,
      borderRadius: 999,
      backgroundColor: colors.glowPurple,
    },
  });
