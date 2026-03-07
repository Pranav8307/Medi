import React, { useMemo, useRef } from 'react';
import { Animated, PanResponder } from 'react-native';

export default function TiltCard({ children, style, maxTilt = 9 }) {
  const tilt = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;

  const rotateX = tilt.y.interpolate({
    inputRange: [-45, 45],
    outputRange: [`${maxTilt}deg`, `-${maxTilt}deg`],
    extrapolate: 'clamp',
  });

  const rotateY = tilt.x.interpolate({
    inputRange: [-45, 45],
    outputRange: [`-${maxTilt}deg`, `${maxTilt}deg`],
    extrapolate: 'clamp',
  });

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderMove: (_, gestureState) => {
          tilt.setValue({
            x: Math.max(-45, Math.min(45, gestureState.dx)),
            y: Math.max(-45, Math.min(45, gestureState.dy)),
          });
        },
        onPanResponderRelease: () => {
          Animated.spring(tilt, {
            toValue: { x: 0, y: 0 },
            speed: 18,
            bounciness: 10,
            useNativeDriver: true,
          }).start();
        },
        onPanResponderTerminate: () => {
          Animated.spring(tilt, {
            toValue: { x: 0, y: 0 },
            speed: 18,
            bounciness: 10,
            useNativeDriver: true,
          }).start();
        },
      }),
    [tilt, maxTilt]
  );

  return (
    <Animated.View
      {...panResponder.panHandlers}
      style={[
        {
          transform: [{ perspective: 1000 }, { rotateX }, { rotateY }],
        },
        style,
      ]}
    >
      {children}
    </Animated.View>
  );
}
