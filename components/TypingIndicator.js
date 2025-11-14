import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const TypingIndicator = () => {
  const dot1 = useRef(new Animated.Value(0)).current;
  const dot2 = useRef(new Animated.Value(0)).current;
  const dot3 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animateDot = (dot, delay) => {
      return Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(dot, {
            toValue: 1,
            duration: 400,
            useNativeDriver: true,
          }),
          Animated.timing(dot, {
            toValue: 0,
            duration: 400,
            useNativeDriver: true,
          }),
        ])
      );
    };

    animateDot(dot1, 0).start();
    animateDot(dot2, 200).start();
    animateDot(dot3, 400).start();
  }, []);

  const scale1 = dot1.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.3],
  });
  const scale2 = dot2.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.3],
  });
  const scale3 = dot3.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.3],
  });

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.dot, { transform: [{ scale: scale1 }] }]}>
        <Ionicons name="star" size={8} color="#9BB5FF" />
      </Animated.View>
      <Animated.View style={[styles.dot, { transform: [{ scale: scale2 }] }]}>
        <Ionicons name="star" size={8} color="#9BB5FF" />
      </Animated.View>
      <Animated.View style={[styles.dot, { transform: [{ scale: scale3 }] }]}>
        <Ionicons name="star" size={8} color="#9BB5FF" />
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  dot: {
    marginHorizontal: 3,
  },
});

export default TypingIndicator;

