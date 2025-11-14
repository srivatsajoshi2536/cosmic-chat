import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Dimensions } from 'react-native';

const { width, height } = Dimensions.get('window');

const StarField = ({ starCount = 100 }) => {
  const stars = useRef(
    Array.from({ length: starCount }, () => {
      const size = Math.random() * 3 + 0.5;
      const isBright = Math.random() > 0.7;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        size,
        isBright,
        opacity: new Animated.Value(Math.random() * 0.5 + 0.3),
        twinkle: new Animated.Value(Math.random()),
        glow: new Animated.Value(0),
      };
    })
  ).current;

  useEffect(() => {
    stars.forEach((star) => {
      // Twinkle animation
      const twinkleAnimation = Animated.loop(
        Animated.sequence([
          Animated.timing(star.twinkle, {
            toValue: 1,
            duration: Math.random() * 2000 + 1000,
            useNativeDriver: true,
          }),
          Animated.timing(star.twinkle, {
            toValue: 0.3,
            duration: Math.random() * 2000 + 1000,
            useNativeDriver: true,
          }),
        ])
      );
      twinkleAnimation.start();

      // Glow animation for bright stars
      if (star.isBright) {
        const glowAnimation = Animated.loop(
          Animated.sequence([
            Animated.timing(star.glow, {
              toValue: 1,
              duration: 2000,
              useNativeDriver: true,
            }),
            Animated.timing(star.glow, {
              toValue: 0,
              duration: 2000,
              useNativeDriver: true,
            }),
          ])
        );
        glowAnimation.start();
      }
    });
  }, []);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {stars.map((star, index) => {
        const glowScale = star.glow.interpolate({
          inputRange: [0, 1],
          outputRange: [1, 2.5],
        });

        const glowOpacity = star.glow.interpolate({
          inputRange: [0, 1],
          outputRange: [0, 0.3],
        });

        return (
          <View 
            key={index} 
            style={[
              styles.starContainer,
              {
                left: star.x,
                top: star.y,
              }
            ]}
            pointerEvents="none"
          >
            {star.isBright && (
              <Animated.View
                style={[
                  styles.starGlow,
                  {
                    width: star.size * 2.5,
                    height: star.size * 2.5,
                    borderRadius: (star.size * 2.5) / 2,
                    opacity: glowOpacity,
                    transform: [{ scale: glowScale }],
                  },
                ]}
              />
            )}
            <Animated.View
              style={[
                styles.star,
                {
                  width: star.size,
                  height: star.size,
                  borderRadius: star.size / 2,
                  opacity: star.twinkle,
                  shadowRadius: star.isBright ? 5 : 2,
                },
              ]}
            />
          </View>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  starContainer: {
    position: 'absolute',
  },
  star: {
    position: 'absolute',
    backgroundColor: '#fff',
    shadowColor: '#9BB5FF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
  },
  starGlow: {
    position: 'absolute',
    backgroundColor: '#9BB5FF',
    top: '50%',
    left: '50%',
    transform: [{ translateX: -1 }, { translateY: -1 }],
  },
});

export default StarField;

