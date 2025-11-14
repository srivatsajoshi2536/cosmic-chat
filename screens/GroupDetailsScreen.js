import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import StarField from '../components/StarField';
import Nebula from '../components/Nebula';
import { ChatService } from '../services/chatService';
import { UserService } from '../services/userService';
import { AuthService } from '../services/authService';

export default function GroupDetailsScreen({ navigation, route }) {
  const { chatId, chatData } = route.params;
  const [chat, setChat] = useState(chatData);
  const [participants, setParticipants] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [currentUserId, setCurrentUserId] = useState(null);

  useEffect(() => {
    loadGroupDetails();
  }, []);

  const loadGroupDetails = async () => {
    try {
      const currentUser = AuthService.getCurrentUser();
      setCurrentUserId(currentUser?.uid);

      // Get chat details
      const chatResult = await ChatService.getChatById(chatId);
      if (chatResult.success) {
        setChat(chatResult.chat);

        // Load participant details
        const participantDetails = await Promise.all(
          chatResult.chat.participants.map(async (userId) => {
            const userResult = await UserService.getUserById(userId);
            return userResult.success ? userResult.user : null;
          })
        );

        setParticipants(participantDetails.filter(Boolean));
      }
    } catch (error) {
      console.error('Load group details error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLeaveGroup = () => {
    Alert.alert(
      'Leave Group',
      'Are you sure you want to leave this group?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Leave',
          style: 'destructive',
          onPress: async () => {
            try {
              const result = await ChatService.removeParticipant(
                chatId,
                currentUserId
              );
              if (result.success) {
                Alert.alert('Success', 'You have left the group', [
                  {
                    text: 'OK',
                    onPress: () => {
                      navigation.navigate('ChatList');
                    },
                  },
                ]);
              } else {
                Alert.alert('Error', result.error || 'Failed to leave group');
              }
            } catch (error) {
              console.error('Leave group error:', error);
              Alert.alert('Error', 'Failed to leave group');
            }
          },
        },
      ]
    );
  };

  const renderParticipant = ({ item }) => {
    const isCreator = item.id === chat?.creatorId;
    const isCurrentUser = item.id === currentUserId;

    return (
      <View style={styles.participantItem}>
        <LinearGradient
          colors={isCreator ? ['#FFD700', '#FFA500'] : ['#4A5FFF', '#7B2BFF']}
          style={styles.avatar}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <Text style={styles.avatarText}>
            {(item.displayName || item.username || 'U')[0].toUpperCase()}
          </Text>
        </LinearGradient>
        <View style={styles.participantInfo}>
          <View style={styles.participantNameRow}>
            <Text style={styles.participantName}>
              {item.displayName || item.username}
              {isCurrentUser && ' (You)'}
            </Text>
            {isCreator && (
              <View style={styles.creatorBadge}>
                <Ionicons name="star" size={12} color="#FFD700" />
                <Text style={styles.creatorText}>Creator</Text>
              </View>
            )}
          </View>
          <Text style={styles.participantUsername}>@{item.username}</Text>
        </View>
      </View>
    );
  };

  if (isLoading) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <StarField count={50} />
        <ActivityIndicator size="large" color="#00D9FF" />
      </View>
    );
  }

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
          <Text style={styles.headerTitle}>Group Details</Text>
          <View style={styles.placeholder} />
        </View>

        {/* Group Info */}
        <View style={styles.groupInfoContainer}>
          <LinearGradient
            colors={['#4A5FFF', '#7B2BFF']}
            style={styles.groupAvatar}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <Ionicons name="people" size={40} color="#FFF" />
          </LinearGradient>
          <Text style={styles.groupName}>{chat?.name}</Text>
          <Text style={styles.participantCount}>
            {participants.length} {participants.length === 1 ? 'member' : 'members'}
          </Text>
        </View>

        {/* Participants List */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Members</Text>
          <FlatList
            data={participants}
            renderItem={renderParticipant}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
          />
        </View>

        {/* Leave Group Button */}
        <TouchableOpacity style={styles.leaveButton} onPress={handleLeaveGroup}>
          <LinearGradient
            colors={['#FF4444', '#CC0000']}
            style={styles.leaveButtonGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <Ionicons name="exit-outline" size={20} color="#FFF" />
            <Text style={styles.leaveButtonText}>Leave Group</Text>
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
  centerContent: {
    justifyContent: 'center',
    alignItems: 'center',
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
  groupInfoContainer: {
    alignItems: 'center',
    paddingVertical: 32,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(155, 181, 255, 0.1)',
  },
  groupAvatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  groupName: {
    fontSize: 24,
    fontWeight: '600',
    color: '#FFF',
    marginBottom: 8,
  },
  participantCount: {
    fontSize: 16,
    color: '#9BB5FF',
  },
  section: {
    flex: 1,
    paddingTop: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#9BB5FF',
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  listContent: {
    paddingHorizontal: 16,
  },
  participantItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: 'rgba(26, 31, 58, 0.5)',
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: 'rgba(155, 181, 255, 0.1)',
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarText: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: '600',
  },
  participantInfo: {
    flex: 1,
  },
  participantNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
    gap: 8,
  },
  participantName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFF',
  },
  creatorBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 215, 0, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    gap: 4,
  },
  creatorText: {
    fontSize: 12,
    color: '#FFD700',
    fontWeight: '600',
  },
  participantUsername: {
    fontSize: 14,
    color: '#9BB5FF',
  },
  leaveButton: {
    margin: 16,
    marginTop: 0,
    borderRadius: 12,
    overflow: 'hidden',
  },
  leaveButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 8,
  },
  leaveButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
});

