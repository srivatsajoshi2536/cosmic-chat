import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const Constellation = ({ points = [], lines = [] }) => {
  const glowAnim = useRef(new Animated.Value(0.5)).current;
  const pulseAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const glowAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: true,
        }),
        Animated.timing(glowAnim, {
          toValue: 0.5,
          duration: 2000,
          useNativeDriver: true,
        }),
      ])
    );
    glowAnimation.start();

    const pulseAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 3000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0,
          duration: 3000,
          useNativeDriver: true,
        }),
      ])
    );
    pulseAnimation.start();
  }, []);

  if (points.length === 0) {
    // Default constellation pattern (Orion)
    points = [
      { x: '15%', y: '20%', size: 14 },
      { x: '20%', y: '25%', size: 10 },
      { x: '25%', y: '22%', size: 12 },
      { x: '30%', y: '28%', size: 16 },
      { x: '35%', y: '25%', size: 10 },
      { x: '40%', y: '30%', size: 12 },
      { x: '45%', y: '28%', size: 14 },
    ];
    lines = [
      { from: 0, to: 1 },
      { from: 1, to: 2 },
      { from: 2, to: 3 },
      { from: 3, to: 4 },
      { from: 4, to: 5 },
      { from: 5, to: 6 },
    ];
  }

  const getPointPosition = (point) => {
    const x = parseFloat(point.x);
    const y = parseFloat(point.y);
    return { x, y };
  };

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {/* Constellation lines */}
      {lines.map((line, index) => {
        const fromPoint = points[line.from];
        const toPoint = points[line.to];
        if (!fromPoint || !toPoint) return null;
        
        const from = getPointPosition(fromPoint);
        const to = getPointPosition(toPoint);
        const length = Math.sqrt(Math.pow(to.x - from.x, 2) + Math.pow(to.y - from.y, 2));
        const angle = Math.atan2(to.y - from.y, to.x - from.x) * (180 / Math.PI);

        const lineOpacity = pulseAnim.interpolate({
          inputRange: [0, 1],
          outputRange: [0.2, 0.4],
        });

        return (
          <Animated.View
            key={`line-${index}`}
            style={[
              styles.constellationLine,
              {
                left: `${from.x}%`,
                top: `${from.y}%`,
                width: length,
                transform: [{ rotate: `${angle}deg` }],
                opacity: lineOpacity,
              },
            ]}
          />
        );
      })}
      
      {/* Constellation points */}
      {points.map((point, index) => (
        <Animated.View
          key={index}
          style={[
            styles.constellationPoint,
            {
              left: point.x,
              top: point.y,
              opacity: glowAnim,
            },
          ]}
        >
          <Ionicons 
            name="star" 
            size={point.size || 12} 
            color="#9BB5FF" 
            style={styles.starIcon}
          />
        </Animated.View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  constellationPoint: {
    position: 'absolute',
  },
  starIcon: {
    textShadowColor: '#9BB5FF',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 5,
  },
  constellationLine: {
    position: 'absolute',
    height: 1,
    backgroundColor: 'rgba(155, 181, 255, 0.3)',
    transformOrigin: 'left center',
  },
});

export default Constellation;

