import React, { useRef } from 'react';
import { Animated, Pressable, StyleSheet } from 'react-native';
import { impactLight } from '../utils/haptics';

export default function MotionPressable({ children, onPress, style, disabled, haptic = true }) {
  const scale = useRef(new Animated.Value(1)).current;

  const animateIn = () => {
    Animated.spring(scale, {
      toValue: 0.97,
      speed: 30,
      bounciness: 6,
      useNativeDriver: true,
    }).start();
  };

  const animateOut = () => {
    Animated.spring(scale, {
      toValue: 1,
      speed: 20,
      bounciness: 8,
      useNativeDriver: true,
    }).start();
  };

  const handlePress = async () => {
    if (haptic) {
      await impactLight();
    }
    onPress?.();
  };

  return (
    <Pressable
      disabled={disabled}
      onPressIn={animateIn}
      onPressOut={animateOut}
      onPress={handlePress}
      style={({ pressed }) => [styles.root, pressed && styles.pressed]}
    >
      <Animated.View style={[{ transform: [{ scale }] }, style]}>{children}</Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: {
    borderRadius: 14,
  },
  pressed: {
    opacity: 0.98,
  },
});
