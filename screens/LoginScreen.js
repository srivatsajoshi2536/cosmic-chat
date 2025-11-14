import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Animated,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { AuthService } from '../services/authService';
import StarField from '../components/StarField';
import Constellation from '../components/Constellation';
import Nebula from '../components/Nebula';
import MeteorShower from '../components/MeteorShower';

export default function LoginScreen({ onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [loading, setLoading] = useState(false);
  const [glowAnim] = useState(new Animated.Value(0));

  React.useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: true,
        }),
        Animated.timing(glowAnim, {
          toValue: 0,
          duration: 2000,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  const handleLogin = async () => {
    if (isSignUp) {
      // Sign up flow
      if (!email.trim() || !password.trim()) {
        Alert.alert('Error', 'Please fill in all fields');
        return;
      }

      if (password.length < 6) {
        Alert.alert('Error', 'Password must be at least 6 characters');
        return;
      }

      setLoading(true);
      const result = await AuthService.signUp(
        email.trim(),
        password,
        '', // username
        '' // phoneNumber
      );

      setLoading(false);
      if (result.success) {
        // Verify user is actually authenticated before proceeding
        const currentUser = AuthService.getCurrentUser();
        if (currentUser) {
          Alert.alert('Success', 'Account created!', [
            { text: 'OK', onPress: () => onLogin() }
          ]);
        } else {
          Alert.alert('Error', 'Account created but authentication failed. Please sign in.');
        }
      } else {
        Alert.alert('Error', result.error || 'Failed to create account');
      }
    } else {
      // Sign in flow
      if (!email.trim() || !password.trim()) {
        Alert.alert('Error', 'Please enter email and password');
        return;
      }

      setLoading(true);
      const result = await AuthService.signIn(email.trim(), password);
      setLoading(false);
      
      if (result.success) {
        // Verify user is actually authenticated before proceeding
        const currentUser = AuthService.getCurrentUser();
        if (currentUser) {
          onLogin();
        } else {
          Alert.alert('Error', 'Authentication failed. Please try again.');
        }
      } else {
        Alert.alert('Error', result.error || 'Failed to sign in');
      }
    }
  };

  const handleForgotPassword = async () => {
    if (!email.trim()) {
      Alert.alert('Error', 'Please enter your email address first');
      return;
    }

    Alert.alert(
      'Reset Password',
      `Send password reset email to ${email.trim()}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Send',
          onPress: async () => {
            setLoading(true);
            const result = await AuthService.sendPasswordResetEmail(email.trim());
            setLoading(false);
            
            if (result.success) {
              Alert.alert(
                'Email Sent',
                'Check your email for password reset instructions'
              );
            } else {
              Alert.alert('Error', result.error || 'Failed to send reset email');
            }
          },
        },
      ]
    );
  };

  const glowOpacity = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.5, 1],
  });

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <LinearGradient
        colors={['#0A0E27', '#1A1F3A', '#2D1B4E']}
        style={styles.gradient}
      >
        <StarField starCount={150} />
        <Constellation />
        <Nebula />
        <MeteorShower meteorCount={2} />
        
        <View style={styles.content}>
          <Animated.View style={[styles.logoContainer, { opacity: glowOpacity }]}>
            <Ionicons name="rocket" size={60} color="#9BB5FF" />
            <Text style={styles.title}>Cosmic Chat</Text>
          </Animated.View>
          
          <Text style={styles.subtitle}>Connect across the galaxy</Text>

          <View style={styles.inputContainer}>
            <Ionicons name="mail-outline" size={20} color="#9BB5FF" style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="Email"
              placeholderTextColor="#6B7A99"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>

          <View style={styles.inputContainer}>
            <Ionicons name="lock-closed-outline" size={20} color="#9BB5FF" style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="Password"
              placeholderTextColor="#6B7A99"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />
          </View>

          <TouchableOpacity 
            onPress={() => setIsSignUp(!isSignUp)}
            style={styles.toggleButton}
          >
            <Text style={styles.toggleText}>
              {isSignUp ? 'Already have an account? Sign In' : "Don't have an account? Sign Up"}
            </Text>
          </TouchableOpacity>

          {!isSignUp && (
            <TouchableOpacity 
              onPress={handleForgotPassword}
              style={styles.forgotButton}
            >
              <Text style={styles.forgotText}>Forgot Password?</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity 
            style={[
              styles.button,
              (!email.trim() || !password.trim() || loading) && styles.buttonDisabled
            ]} 
            onPress={handleLogin}
            activeOpacity={0.8}
            disabled={!email.trim() || !password.trim() || loading}
          >
            <LinearGradient
              colors={['#9BB5FF', '#6B8EFF', '#4A6FFF']}
              style={styles.buttonGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              {loading ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <>
                  <Ionicons name="rocket" size={20} color="#fff" style={styles.buttonIcon} />
                  <Text style={styles.buttonText}>{isSignUp ? 'Sign Up' : 'Launch'}</Text>
                </>
              )}
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </LinearGradient>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradient: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    width: '85%',
    alignItems: 'center',
    zIndex: 1,
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 42,
    fontWeight: 'bold',
    color: '#9BB5FF',
    marginTop: 15,
    textShadowColor: '#9BB5FF',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
    letterSpacing: 2,
  },
  subtitle: {
    fontSize: 16,
    color: '#9BB5FF',
    opacity: 0.8,
    marginBottom: 40,
    letterSpacing: 1,
  },
  inputContainer: {
    width: '100%',
    marginBottom: 20,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(155, 181, 255, 0.1)',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(155, 181, 255, 0.3)',
    paddingHorizontal: 15,
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    paddingVertical: 15,
    fontSize: 16,
    color: '#fff',
  },
  button: {
    width: '100%',
    borderRadius: 25,
    marginTop: 10,
    overflow: 'hidden',
    shadowColor: '#9BB5FF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
    elevation: 8,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonGradient: {
    flexDirection: 'row',
    paddingVertical: 15,
    paddingHorizontal: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonIcon: {
    marginRight: 8,
  },
  buttonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  toggleButton: {
    marginTop: 15,
    marginBottom: 10,
  },
  toggleText: {
    color: '#9BB5FF',
    fontSize: 14,
    textAlign: 'center',
    opacity: 0.8,
  },
  forgotButton: {
    marginTop: 10,
    marginBottom: 5,
  },
  forgotText: {
    color: '#9BB5FF',
    fontSize: 14,
    textAlign: 'center',
    opacity: 0.7,
    textDecorationLine: 'underline',
  },
});

