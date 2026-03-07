import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Accelerometer } from 'expo-sensors';
import { useTheme } from '../context/ThemeContext';

export default function NeuralHeroPanel() {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const rotate = useRef(new Animated.Value(0)).current;
  const tiltX = useRef(new Animated.Value(0)).current;
  const tiltY = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(rotate, {
        toValue: 1,
        duration: 12000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );

    loop.start();

    Accelerometer.setUpdateInterval(180);
    const sub = Accelerometer.addListener(({ x, y }) => {
      Animated.spring(tiltX, {
        toValue: Math.max(-1, Math.min(1, y)) * 8,
        stiffness: 120,
        damping: 16,
        mass: 0.8,
        useNativeDriver: true,
      }).start();
      Animated.spring(tiltY, {
        toValue: Math.max(-1, Math.min(1, x)) * 8,
        stiffness: 120,
        damping: 16,
        mass: 0.8,
        useNativeDriver: true,
      }).start();
    });

    return () => {
      loop.stop();
      sub?.remove();
    };
  }, [rotate, tiltX, tiltY]);

  const spin = rotate.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <View style={styles.wrap}>
      <LinearGradient
        colors={['rgba(37,99,235,0.25)', 'rgba(139,92,246,0.22)', 'rgba(34,211,238,0.20)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.panel}
      >
        <Animated.View
          style={[
            styles.orb,
            {
              transform: [{ rotate: spin }, { translateX: tiltY }, { translateY: tiltX }],
            },
          ]}
        />
        <Animated.View
          style={[
            styles.orbInner,
            {
              transform: [{ rotate: spin }, { translateX: tiltX }, { translateY: tiltY }],
            },
          ]}
        />

        <View style={styles.content}>
          <Text style={styles.title}>Neural Care Engine</Text>
          <Text style={styles.subtitle}>Sensor-reactive 3D panel • Live AI + Diagnostics fusion</Text>
        </View>
      </LinearGradient>
    </View>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    wrap: {
      marginBottom: 12,
      borderRadius: 18,
      overflow: 'hidden',
      borderWidth: 1,
      borderColor: colors.border,
      shadowColor: colors.shadow,
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.34,
      shadowRadius: 16,
      elevation: 10,
    },
    panel: {
      minHeight: 140,
      justifyContent: 'center',
      padding: 16,
      position: 'relative',
    },
    orb: {
      position: 'absolute',
      top: -28,
      right: -18,
      width: 120,
      height: 120,
      borderRadius: 999,
      borderWidth: 2,
      borderColor: 'rgba(147,197,253,0.65)',
      backgroundColor: 'rgba(37,99,235,0.22)',
    },
    orbInner: {
      position: 'absolute',
      bottom: -18,
      left: -14,
      width: 90,
      height: 90,
      borderRadius: 999,
      borderWidth: 2,
      borderColor: 'rgba(34,211,238,0.55)',
      backgroundColor: 'rgba(139,92,246,0.22)',
    },
    content: {
      zIndex: 2,
    },
    title: {
      color: colors.text,
      fontSize: 18,
      fontWeight: '700',
    },
    subtitle: {
      marginTop: 6,
      color: colors.primaryLight,
      lineHeight: 18,
    },
  });
