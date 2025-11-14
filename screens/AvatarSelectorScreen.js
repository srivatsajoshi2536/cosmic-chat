import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Image,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import StarField from '../components/StarField';
import Nebula from '../components/Nebula';
import { POKEMON_AVATARS } from '../constants/avatars';
import { AuthService } from '../services/authService';
import { UserService } from '../services/userService';
import { Storage } from '../utils/storage';

export default function AvatarSelectorScreen({ navigation, route }) {
  const { currentAvatar } = route.params || {};
  const [selectedAvatar, setSelectedAvatar] = useState(currentAvatar || 'pikachu');
  const [isSaving, setIsSaving] = useState(false);

  const handleSelectAvatar = (avatarId) => {
    setSelectedAvatar(avatarId);
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const currentUser = AuthService.getCurrentUser();
      
      if (currentUser) {
        // Update Firebase user profile
        const result = await UserService.updateProfile(currentUser.uid, {
          avatar: selectedAvatar,
        });

        if (result.success) {
          Alert.alert('Success', 'Avatar updated successfully!', [
            {
              text: 'OK',
              onPress: () => navigation.goBack(),
            },
          ]);
        } else {
          Alert.alert('Error', result.error || 'Failed to update avatar');
        }
      } else {
        // Update local storage for demo users
        const localUser = await Storage.getUser();
        if (localUser) {
          localUser.avatar = selectedAvatar;
          await Storage.saveUser(localUser);
          Alert.alert('Success', 'Avatar updated successfully!', [
            {
              text: 'OK',
              onPress: () => navigation.goBack(),
            },
          ]);
        }
      }
    } catch (error) {
      console.error('Save avatar error:', error);
      Alert.alert('Error', 'Failed to save avatar');
    } finally {
      setIsSaving(false);
    }
  };

  const renderAvatarItem = ({ item }) => {
    const isSelected = item.id === selectedAvatar;
    
    return (
      <TouchableOpacity
        style={[styles.avatarItem, isSelected && styles.avatarItemSelected]}
        onPress={() => handleSelectAvatar(item.id)}
      >
        <LinearGradient
          colors={item.color}
          style={styles.avatarGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <Image
            source={{ uri: item.uri }}
            style={styles.avatarImage}
            resizeMode="contain"
          />
        </LinearGradient>
        <Text style={styles.avatarName}>{item.name}</Text>
        {isSelected && (
          <View style={styles.selectedBadge}>
            <Ionicons name="checkmark-circle" size={24} color="#00D9FF" />
          </View>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <StarField count={50} />
      <Nebula />

      <LinearGradient colors={['#0A0E27', '#1A1F3A']} style={styles.gradient}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.backButton}
          >
            <Ionicons name="arrow-back" size={24} color="#9BB5FF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Choose Your Pokémon</Text>
          <View style={styles.placeholder} />
        </View>

        {/* Avatar Grid */}
        <FlatList
          data={POKEMON_AVATARS}
          renderItem={renderAvatarItem}
          keyExtractor={(item) => item.id}
          numColumns={3}
          contentContainerStyle={styles.listContent}
          columnWrapperStyle={styles.row}
        />

        {/* Save Button */}
        <TouchableOpacity
          style={[styles.saveButton, isSaving && styles.saveButtonDisabled]}
          onPress={handleSave}
          disabled={isSaving}
        >
          <LinearGradient
            colors={isSaving ? ['#333', '#444'] : ['#4A5FFF', '#7B2BFF']}
            style={styles.saveButtonGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <Ionicons name="save-outline" size={20} color="#FFF" />
            <Text style={styles.saveButtonText}>
              {isSaving ? 'Saving...' : 'Save Avatar'}
            </Text>
          </LinearGradient>
        </TouchableOpacity>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0E27',
  },
  gradient: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
    paddingTop: 48,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(155, 181, 255, 0.1)',
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#9BB5FF',
  },
  placeholder: {
    width: 40,
  },
  listContent: {
    padding: 16,
    paddingBottom: 100,
  },
  row: {
    justifyContent: 'space-between',
  },
  avatarItem: {
    width: '31%',
    aspectRatio: 1,
    marginBottom: 16,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: 'rgba(26, 31, 58, 0.5)',
    borderWidth: 2,
    borderColor: 'rgba(155, 181, 255, 0.2)',
  },
  avatarItemSelected: {
    borderColor: '#00D9FF',
    borderWidth: 3,
    shadowColor: '#00D9FF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 8,
    elevation: 8,
  },
  avatarGradient: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 8,
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  avatarName: {
    position: 'absolute',
    bottom: 4,
    left: 0,
    right: 0,
    textAlign: 'center',
    fontSize: 10,
    fontWeight: '600',
    color: '#FFF',
    backgroundColor: 'rgba(10, 14, 39, 0.8)',
    paddingVertical: 2,
  },
  selectedBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
  },
  saveButton: {
    position: 'absolute',
    bottom: 16,
    left: 16,
    right: 16,
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#4A5FFF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  saveButtonDisabled: {
    shadowOpacity: 0,
    elevation: 0,
  },
  saveButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 8,
  },
  saveButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
});

