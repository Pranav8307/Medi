import React from 'react';
import { StyleSheet, Text, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import MotionPressable from './MotionPressable';
import { useTheme } from '../context/ThemeContext';

export default function GlowButton({ title, onPress, style, textStyle, disabled }) {
  const { colors, isDark } = useTheme();
  const styles = createStyles(colors, isDark);
  return (
    <MotionPressable disabled={disabled} onPress={onPress} style={[styles.wrap, style]}>
      <LinearGradient
        colors={disabled ? [colors.subtext, colors.subtext] : [colors.primary, colors.purple]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.btn}
      >
        <Text style={[styles.text, textStyle]}>{title}</Text>
      </LinearGradient>
    </MotionPressable>
  );
}

const createStyles = (colors, isDark) =>
  StyleSheet.create({
    wrap: {
      borderRadius: 12,
      shadowColor: colors.glowBlue,
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: isDark ? 0.48 : 0.3,
      shadowRadius: 14,
      elevation: 10,
    },
    btn: {
      borderRadius: 12,
      paddingVertical: 12,
      alignItems: 'center',
      justifyContent: 'center',
    },
    text: {
      color: '#fff',
      fontWeight: '700',
      letterSpacing: 0.2,
    },
  });
