import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
  Image,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { AuthService } from '../services/authService';
import { UserService } from '../services/userService';
import { Storage } from '../utils/storage';
import StarField from '../components/StarField';
import Nebula from '../components/Nebula';
import { getAvatarById } from '../constants/avatars';

export default function ProfileScreen({ navigation }) {
  const [user, setUser] = useState(null);
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [avatar, setAvatar] = useState('pikachu');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadUserProfile();
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      loadUserProfile();
    }, [])
  );

  const loadUserProfile = async () => {
    try {
      // Try Firebase auth first
      const currentUser = AuthService.getCurrentUser();
      if (currentUser) {
        setEmail(currentUser.email || '');
        setDisplayName(currentUser.displayName || '');

        // Get user data from Firestore
        const result = await AuthService.getUserData(currentUser.uid);
        if (result.success) {
          setUser(result.data);
          setUsername(result.data.username || '');
          setDisplayName(result.data.displayName || currentUser.displayName || '');
          setAvatar(result.data.avatar || 'pikachu');
        } else {
          setUser({ uid: currentUser.uid, email: currentUser.email });
        }
        setLoading(false);
        return;
      }

      // Fallback to local storage
      const localUser = await Storage.getUser();
      if (localUser) {
        setUser(localUser);
        setUsername(localUser.username || '');
        setDisplayName(localUser.username || 'User');
        setEmail(localUser.phoneNumber || '');
        setLoading(false);
        return;
      }

      // No user found
      Alert.alert('Error', 'Not logged in');
      navigation.goBack();
    } catch (error) {
      console.error('Load profile error:', error);
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!displayName.trim()) {
      Alert.alert('Error', 'Display name is required');
      return;
    }

    setSaving(true);
    try {
      // Try Firebase first
      const currentUser = AuthService.getCurrentUser();
      if (currentUser) {
        const result = await UserService.updateProfile(currentUser.uid, {
          displayName: displayName.trim(),
          username: username.trim() || displayName.trim().toLowerCase(),
          updatedAt: new Date().toISOString(),
        });

        if (result.success) {
          Alert.alert('Success', 'Profile updated!');
          loadUserProfile();
        } else {
          Alert.alert('Error', result.error || 'Failed to update profile');
        }
      } else {
        // Update local storage
        const localUser = await Storage.getUser();
        if (localUser) {
          const updatedUser = {
            ...localUser,
            username: username.trim() || displayName.trim().toLowerCase(),
            displayName: displayName.trim(),
          };
          await Storage.saveUser(updatedUser);
          Alert.alert('Success', 'Profile updated!');
          loadUserProfile();
        } else {
          Alert.alert('Error', 'Not logged in');
        }
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to update profile');
      console.error('Save profile error:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = () => {
    Alert.prompt(
      'Change Password',
      'Enter your new password (min 6 characters)',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Change',
          onPress: async (newPassword) => {
            if (!newPassword || newPassword.length < 6) {
              Alert.alert('Error', 'Password must be at least 6 characters');
              return;
            }

            setSaving(true);
            const result = await AuthService.updatePassword(newPassword);
            setSaving(false);

            if (result.success) {
              Alert.alert('Success', 'Password updated!');
            } else {
              Alert.alert('Error', result.error || 'Failed to update password');
            }
          },
        },
      ],
      'secure-text'
    );
  };

  const handleLogout = async () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            // Try Firebase logout
            const currentUser = AuthService.getCurrentUser();
            if (currentUser) {
              await AuthService.signOut();
            } else {
              // Clear local storage
              await Storage.removeUser();
            }
            
            // Navigate to login
            navigation.reset({
              index: 0,
              routes: [{ name: 'Login' }],
            });
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#9BB5FF" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#0A0E27', '#1A1F3A', '#2D1B4E']}
        style={styles.gradient}
      >
        <StarField starCount={100} />
        <Nebula />
        
        <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
          <View style={styles.header}>
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              style={styles.backButton}
            >
              <Ionicons name="arrow-back" size={24} color="#9BB5FF" />
            </TouchableOpacity>
            <Text style={styles.title}>Profile</Text>
            <View style={styles.placeholder} />
          </View>

          <View style={styles.avatarContainer}>
            <TouchableOpacity 
              style={styles.avatar}
              onPress={() => navigation.navigate('AvatarSelector', { currentAvatar: avatar })}
            >
              <LinearGradient
                colors={getAvatarById(avatar).color}
                style={styles.avatarGradient}
              >
                <Image 
                  source={{ uri: getAvatarById(avatar).uri }} 
                  style={styles.avatarImage} 
                  resizeMode="contain"
                />
              </LinearGradient>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.editAvatarButton}
              onPress={() => navigation.navigate('AvatarSelector', { currentAvatar: avatar })}
            >
              <LinearGradient
                colors={['#4A5FFF', '#7B2BFF']}
                style={styles.editAvatarGradient}
              >
                <Ionicons name="pokemon" size={16} color="#FFF" />
                <Text style={styles.editAvatarText}>Change</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>

          <View style={styles.form}>
            <View style={styles.inputContainer}>
              <Ionicons name="person-outline" size={20} color="#9BB5FF" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Display Name"
                placeholderTextColor="#6B7A99"
                value={displayName}
                onChangeText={setDisplayName}
              />
            </View>

            <View style={styles.inputContainer}>
              <Ionicons name="at-outline" size={20} color="#9BB5FF" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Username"
                placeholderTextColor="#6B7A99"
                value={username}
                onChangeText={setUsername}
                autoCapitalize="none"
              />
            </View>

            <View style={styles.inputContainer}>
              <Ionicons name="mail-outline" size={20} color="#9BB5FF" style={styles.inputIcon} />
              <TextInput
                style={[styles.input, styles.disabledInput]}
                placeholder="Email"
                placeholderTextColor="#6B7A99"
                value={email}
                editable={false}
              />
            </View>

            <TouchableOpacity
              style={styles.saveButton}
              onPress={handleSave}
              disabled={saving}
            >
              <LinearGradient
                colors={['#9BB5FF', '#6B8EFF']}
                style={styles.saveButtonGradient}
              >
                {saving ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text style={styles.saveButtonText}>Save Changes</Text>
                )}
              </LinearGradient>
            </TouchableOpacity>

            {AuthService.getCurrentUser() && (
              <TouchableOpacity
                style={styles.actionButton}
                onPress={handleChangePassword}
              >
                <Ionicons name="lock-closed-outline" size={20} color="#9BB5FF" />
                <Text style={styles.actionButtonText}>Change Password</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={[styles.actionButton, styles.logoutButton]}
              onPress={handleLogout}
            >
              <Ionicons name="log-out-outline" size={20} color="#FF6B6B" />
              <Text style={[styles.actionButtonText, styles.logoutText]}>Logout</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradient: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0A0E27',
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingTop: 60,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 30,
  },
  backButton: {
    padding: 8,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#9BB5FF',
  },
  placeholder: {
    width: 40,
  },
  avatarContainer: {
    alignItems: 'center',
    marginBottom: 30,
  },
  avatar: {
    width: 120,
    height: 120,
    borderRadius: 60,
    overflow: 'hidden',
    borderWidth: 3,
    borderColor: '#9BB5FF',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  avatarGradient: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  editAvatarButton: {
    position: 'absolute',
    bottom: -10,
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#4A5FFF',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.5,
    shadowRadius: 4,
    elevation: 5,
  },
  editAvatarGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 4,
  },
  editAvatarText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '600',
  },
  form: {
    width: '100%',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(155, 181, 255, 0.1)',
    borderRadius: 15,
    borderWidth: 1,
    borderColor: 'rgba(155, 181, 255, 0.3)',
    paddingHorizontal: 15,
    marginBottom: 15,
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
  disabledInput: {
    opacity: 0.5,
  },
  saveButton: {
    borderRadius: 15,
    marginTop: 10,
    marginBottom: 15,
    overflow: 'hidden',
  },
  saveButtonGradient: {
    paddingVertical: 15,
    alignItems: 'center',
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(155, 181, 255, 0.1)',
    borderRadius: 15,
    padding: 15,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: 'rgba(155, 181, 255, 0.3)',
  },
  actionButtonText: {
    color: '#9BB5FF',
    fontSize: 16,
    marginLeft: 10,
  },
  logoutButton: {
    borderColor: 'rgba(255, 107, 107, 0.3)',
    backgroundColor: 'rgba(255, 107, 107, 0.1)',
  },
  logoutText: {
    color: '#FF6B6B',
  },
});

