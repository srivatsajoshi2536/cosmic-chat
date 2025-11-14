import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');

const MeteorShower = ({ meteorCount = 3 }) => {
  const { height: screenHeight } = Dimensions.get('window');
  const meteors = useRef(
    Array.from({ length: meteorCount }, (_, i) => {
      const startX = Math.random() * width;
      return {
        startX,
        translateY: new Animated.Value(-50),
        opacity: new Animated.Value(0),
        delay: i * 2000,
      };
    })
  ).current;

  useEffect(() => {
    meteors.forEach((meteor) => {
      const animation = Animated.loop(
        Animated.sequence([
          Animated.delay(meteor.delay),
          Animated.parallel([
            Animated.timing(meteor.translateY, {
              toValue: screenHeight + 100,
              duration: 3000,
              useNativeDriver: true,
            }),
            Animated.sequence([
              Animated.timing(meteor.opacity, {
                toValue: 1,
                duration: 300,
                useNativeDriver: true,
              }),
              Animated.timing(meteor.opacity, {
                toValue: 0,
                duration: 300,
                useNativeDriver: true,
                delay: 2400,
              }),
            ]),
          ]),
        ]),
        { iterations: -1 }
      );
      animation.start();
    });
  }, []);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {meteors.map((meteor, index) => (
        <View
          key={index}
          style={[
            styles.meteorContainer,
            {
              left: meteor.startX,
            },
          ]}
        >
          <Animated.View
            style={[
              styles.meteor,
              {
                opacity: meteor.opacity,
                transform: [{ translateY: meteor.translateY }],
              },
            ]}
          >
            <LinearGradient
              colors={['#9BB5FF', '#6B8EFF', 'transparent']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.meteorGradient}
            />
          </Animated.View>
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  meteorContainer: {
    position: 'absolute',
  },
  meteor: {
    width: 3,
    height: 60,
    transform: [{ rotate: '-45deg' }],
  },
  meteorGradient: {
    width: '100%',
    height: '100%',
  },
});

export default MeteorShower;

