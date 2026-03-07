import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { Accelerometer } from 'expo-sensors';
import { useTheme } from '../context/ThemeContext';

export default function HolographicBackdrop() {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const progress = useRef(new Animated.Value(0)).current;
  const parallaxX = useRef(new Animated.Value(0)).current;
  const parallaxY = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.timing(progress, {
        toValue: 1,
        duration: 9000,
        easing: Easing.inOut(Easing.sin),
        useNativeDriver: true,
      })
    );

    animation.start();

    Accelerometer.setUpdateInterval(140);
    const sub = Accelerometer.addListener(({ x, y }) => {
      Animated.spring(parallaxX, {
        toValue: Math.max(-1, Math.min(1, x)) * 10,
        useNativeDriver: true,
        stiffness: 110,
        damping: 16,
      }).start();
      Animated.spring(parallaxY, {
        toValue: Math.max(-1, Math.min(1, y)) * 10,
        useNativeDriver: true,
        stiffness: 110,
        damping: 16,
      }).start();
    });

    return () => {
      animation.stop();
      sub?.remove();
    };
  }, [parallaxX, parallaxY, progress]);

  const translateX = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [-140, 140],
  });

  const opacity = progress.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.16, 0.28, 0.16],
  });

  return (
    <View pointerEvents="none" style={styles.container}>
      <Animated.View
        style={[
          styles.lightSweep,
          {
            opacity,
            transform: [{ translateX }, { translateY: parallaxY }, { rotate: '-18deg' }],
          },
        ]}
      />
      <Animated.View
        style={[
          styles.depthOrb,
          {
            transform: [{ translateX: parallaxX }, { translateY: parallaxY }],
          },
        ]}
      />
      <View style={styles.gridOverlay} />
    </View>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    container: {
      ...StyleSheet.absoluteFillObject,
    },
    lightSweep: {
      position: 'absolute',
      top: '-10%',
      left: '-25%',
      width: '60%',
      height: '140%',
      backgroundColor: 'rgba(255,255,255,0.08)',
    },
    depthOrb: {
      position: 'absolute',
      top: '24%',
      right: '-12%',
      width: 190,
      height: 190,
      borderRadius: 999,
      backgroundColor: colors.glowPurple,
      opacity: 0.18,
    },
    gridOverlay: {
      ...StyleSheet.absoluteFillObject,
      borderColor: colors.border,
      borderWidth: 0.5,
      opacity: 0.14,
      backgroundColor: 'transparent',
    },
  });
