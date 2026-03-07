import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';

const PARTICLES = [
  { size: 8, left: '10%', top: '16%', color: 'rgba(34,211,238,0.35)', driftY: 12, driftX: 6, delay: 0 },
  { size: 12, left: '78%', top: '22%', color: 'rgba(147,197,253,0.30)', driftY: 18, driftX: -8, delay: 250 },
  { size: 10, left: '22%', top: '66%', color: 'rgba(139,92,246,0.28)', driftY: 14, driftX: 10, delay: 500 },
  { size: 14, left: '72%', top: '74%', color: 'rgba(59,130,246,0.26)', driftY: 20, driftX: -10, delay: 750 },
  { size: 16, left: '50%', top: '28%', color: 'rgba(59,130,246,0.18)', driftY: 16, driftX: 8, delay: 900 },
  { size: 7, left: '58%', top: '58%', color: 'rgba(34,211,238,0.25)', driftY: 11, driftX: -7, delay: 1200 },
];

function Particle({ spec, styles }) {
  const floatAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(0.35)).current;
  const driftXAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const floatLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: 1,
          duration: 4200 + spec.delay,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: 4200 + spec.delay,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );

    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 0.8,
          duration: 2200 + spec.delay,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.25,
          duration: 2200 + spec.delay,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );

    const driftXLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(driftXAnim, {
          toValue: 1,
          duration: 3800 + spec.delay,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(driftXAnim, {
          toValue: 0,
          duration: 3800 + spec.delay,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );

    floatLoop.start();
    pulseLoop.start();
    driftXLoop.start();

    return () => {
      floatLoop.stop();
      pulseLoop.stop();
      driftXLoop.stop();
    };
  }, [driftXAnim, floatAnim, pulseAnim, spec.delay]);

  const translateY = floatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -spec.driftY],
  });

  const translateX = driftXAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, spec.driftX],
  });

  return (
    <Animated.View
      style={[
        styles.particle,
        {
          left: spec.left,
          top: spec.top,
          width: spec.size,
          height: spec.size,
          borderRadius: spec.size,
          backgroundColor: spec.color,
          transform: [{ translateY }, { translateX }],
          opacity: pulseAnim,
        },
      ]}
    />
  );
}

export default function AmbientParticles() {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  return (
    <View pointerEvents="none" style={styles.container}>
      {PARTICLES.map((spec, index) => (
        <Particle key={`p-${index}`} spec={spec} styles={styles} />
      ))}
      <View style={styles.centerGlow} />
      <View style={styles.rightGlow} />
    </View>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    container: {
      ...StyleSheet.absoluteFillObject,
    },
    particle: {
      position: 'absolute',
    },
    centerGlow: {
      position: 'absolute',
      top: '36%',
      left: '30%',
      width: 140,
      height: 140,
      borderRadius: 999,
      backgroundColor: colors.primary,
      opacity: 0.06,
    },
    rightGlow: {
      position: 'absolute',
      top: '14%',
      right: '-14%',
      width: 220,
      height: 220,
      borderRadius: 999,
      backgroundColor: colors.purple,
      opacity: 0.08,
    },
  });
