import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Image,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Storage } from '../utils/storage';
import { formatTimestamp } from '../utils/dateUtils';
import { ChatService } from '../services/chatService';
import { AuthService } from '../services/authService';
import { UserService } from '../services/userService';
import { MessagingService } from '../services/messagingService';
import StarField from '../components/StarField';
import Nebula from '../components/Nebula';
import { getAvatarById } from '../constants/avatars';

// Helper function to get chat display name
const getChatDisplayName = (chat, currentUserId) => {
  if (chat.type === 'group' && chat.name) {
    return chat.name;
  }
  
  // For direct chats, get the other participant's name
  if (chat.type === 'direct' && chat.participants) {
    const otherUserId = chat.participants.find(id => id !== currentUserId);
    // If we have participant info, use it
    if (chat.participantInfo && chat.participantInfo[otherUserId]) {
      return chat.participantInfo[otherUserId].displayName || 
             chat.participantInfo[otherUserId].username || 
             'Unknown User';
    }
    return 'Chat';
  }
  
  return chat.name || 'Chat';
};

export default function ChatListScreen({ navigation, onLogout }) {
  const [chats, setChats] = useState([]);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
    const cleanup = setupRealtimeListeners();
    
    return () => {
      if (cleanup) {
        cleanup();
      }
    };
  }, []);

  const setupRealtimeListeners = () => {
    const currentUser = AuthService.getCurrentUser();
    if (!currentUser) {
      console.log('⚠️ No current user, skipping listeners');
      return;
    }

    const { db } = require('../config/firebase');
    if (!db) {
      console.log('⚠️ No Firestore, skipping listeners');
      return;
    }

    try {
      console.log(`✅ Setting up chat listener for user: ${currentUser.uid}`);
      
      // Listen to chats where user is a participant
      const unsubscribe = db.collection('chats')
        .where('participants', 'array-contains', currentUser.uid)
        .onSnapshot(
          (snapshot) => {
            console.log(`📡 Chat snapshot received with ${snapshot.size} chats`);
            let shouldReload = false;
            
            snapshot.docChanges().forEach((change) => {
              const chatData = change.doc.data();
              console.log(`📝 Chat ${change.type}:`, change.doc.id, chatData.lastMessage);
              
              if (change.type === 'modified' || change.type === 'added') {
                console.log('🔄 Chat updated, will reload chat list');
                shouldReload = true;
              }
            });
            
            if (shouldReload) {
              console.log('🚀 Reloading chat list now...');
              loadChats();
            }
          },
          (error) => {
            if (!error.message?.includes('permission')) {
              console.error('❌ Chat listener error:', error.message);
            }
          }
        );

      // Store the unsubscribe function
      return () => {
        console.log('🛑 Cleaning up chat listener');
        if (unsubscribe) {
          unsubscribe();
        }
      };
    } catch (error) {
      console.error('❌ Failed to setup real-time listeners:', error);
    }
  };

  useFocusEffect(
    React.useCallback(() => {
      loadChats();
    }, [])
  );

  const loadData = async () => {
    await Promise.all([loadUser(), loadChats()]);
    setLoading(false);
  };

  const loadChats = async () => {
    try {
      const currentUser = AuthService.getCurrentUser();
      const userId = currentUser?.uid || user?.id;
      
      if (!userId) {
        setChats([]);
        return;
      }

      // Load chats from Firestore or local storage
      const result = await ChatService.getUserChats(userId);
      let chats = result.chats || [];
      
      // Enrich chats with participant info and messages
      chats = await Promise.all(
        chats.map(async (chat) => {
          // Get participant info for direct chats
          if (chat.type === 'direct' && chat.participants) {
            const otherUserId = chat.participants.find(id => id !== userId);
            if (otherUserId) {
              try {
                const userResult = await UserService.getUserById(otherUserId);
                if (userResult.success) {
                  chat.participantInfo = {
                    [otherUserId]: userResult.user,
                  };
                  chat.name = userResult.user.displayName || userResult.user.username || 'Chat';
                }
              } catch (error) {
                console.warn('Failed to load participant info:', error);
              }
            }
          }

          // Get last message and unread count
          const messagesResult = await MessagingService.getMessages(chat.id);
          if (messagesResult.success && messagesResult.messages.length > 0) {
            const lastMessage = messagesResult.messages[messagesResult.messages.length - 1];
            chat.lastMessage = lastMessage.text;
            chat.timestamp = lastMessage.timestamp;
            chat.lastMessageTime = lastMessage.timestamp;
            
            // Count unread messages
            chat.unreadCount = messagesResult.messages.filter(
              (msg) => msg.senderId !== userId && msg.status !== 'read'
            ).length;
          }

          return chat;
        })
      );
      
      setChats(chats);
    } catch (error) {
      console.error('Error loading chats:', error);
      const savedChats = await Storage.getChats();
      setChats(savedChats || []);
    }
  };

  const loadUser = async () => {
    const userData = await Storage.getUser();
    setUser(userData);
  };

  const handleLogout = () => {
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
            }
            
            // Clear local storage
            await Storage.removeUser();
            onLogout();
          },
        },
      ]
    );
  };

  React.useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <View style={styles.headerButtons}>
          <TouchableOpacity
            onPress={() => navigation.navigate('CreateGroup')}
            style={styles.headerButton}
          >
            <Ionicons name="people-outline" size={24} color="#9BB5FF" />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => navigation.navigate('UserSearch')}
            style={styles.headerButton}
          >
            <Ionicons name="search-outline" size={24} color="#9BB5FF" />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => navigation.navigate('Profile')}
            style={styles.headerButton}
          >
            <Ionicons name="person-outline" size={24} color="#9BB5FF" />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={handleLogout}
            style={styles.headerButton}
          >
            <Ionicons name="log-out-outline" size={24} color="#FF6B6B" />
          </TouchableOpacity>
        </View>
      ),
    });
  }, [navigation]);

  const renderChatItem = ({ item }) => {
    const currentUser = AuthService.getCurrentUser();
    const userId = currentUser?.uid || user?.id;
    const chatName = getChatDisplayName(item, userId);
    
    // Get avatar for direct chats
    let avatarId = 'pikachu'; // default
    let avatarData = getAvatarById(avatarId);
    
    if (item.type === 'direct' && item.participantInfo) {
      const otherUserId = item.participants?.find(id => id !== userId);
      if (otherUserId && item.participantInfo[otherUserId]) {
        avatarId = item.participantInfo[otherUserId].avatar || 'pikachu';
        avatarData = getAvatarById(avatarId);
      }
    }
    
    return (
    <TouchableOpacity
      style={styles.chatItem}
      onPress={() => navigation.navigate('Chat', { 
        chatId: item.id, 
        name: chatName,
        chatType: item.type || 'direct',
      })}
      activeOpacity={0.7}
    >
      <View style={styles.avatarContainer}>
        <LinearGradient
          colors={item.type === 'group' ? ['#FFD700', '#FFA500', '#FF6B00'] : avatarData.color}
          style={styles.avatarPlaceholder}
        >
          {item.type === 'group' ? (
            <Ionicons 
              name="people" 
              size={24} 
              color="#fff" 
            />
          ) : (
            <Image 
              source={{ uri: avatarData.uri }} 
              style={styles.avatarImage}
              resizeMode="contain"
            />
          )}
        </LinearGradient>
      </View>
      <View style={styles.chatContent}>
        <View style={styles.chatHeader}>
          <Text style={styles.chatName} numberOfLines={1}>{item.name}</Text>
          <Text style={styles.timestamp}>{formatTimestamp(item.timestamp)}</Text>
        </View>
        <View style={styles.chatFooter}>
          <View style={styles.messageContainer}>
            {item.unreadCount > 0 ? (
              <Text style={styles.lastMessageUnread} numberOfLines={1}>
                {item.lastMessage}
              </Text>
            ) : (
              <Text style={styles.lastMessage} numberOfLines={1}>
                {item.lastMessage}
              </Text>
            )}
          </View>
          {item.unreadCount > 0 && (
            <View style={styles.unreadBadge}>
              <Text style={styles.unreadText}>{item.unreadCount > 99 ? '99+' : item.unreadCount}</Text>
            </View>
          )}
        </View>
      </View>
    </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <LinearGradient
          colors={['#0A0E27', '#1A1F3A', '#2D1B4E']}
          style={StyleSheet.absoluteFill}
        />
        <StarField starCount={80} />
        <ActivityIndicator size="large" color="#9BB5FF" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#0A0E27', '#1A1F3A', '#2D1B4E']}
        style={StyleSheet.absoluteFill}
      />
      <StarField starCount={80} />
      <Nebula />
      
      {chats.length === 0 ? (
        <View style={[styles.container, styles.centerContent]}>
          <Ionicons name="rocket-outline" size={64} color="#9BB5FF" />
          <Text style={styles.emptyText}>No conversations yet</Text>
          <Text style={styles.emptySubtext}>Start exploring the cosmos!</Text>
        </View>
      ) : (
        <FlatList
          data={chats}
          renderItem={renderChatItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  listContent: {
    paddingVertical: 0,
  },
  chatItem: {
    flexDirection: 'row',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderBottomWidth: 0.5,
    borderBottomColor: 'rgba(155, 181, 255, 0.2)',
    backgroundColor: 'transparent',
  },
  avatarContainer: {
    marginRight: 12,
    justifyContent: 'center',
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 2,
    borderColor: '#9BB5FF',
  },
  avatarPlaceholder: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#9BB5FF',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.5,
    shadowRadius: 4,
    elevation: 4,
    overflow: 'hidden',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  chatContent: {
    flex: 1,
    justifyContent: 'center',
    paddingRight: 8,
  },
  chatHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  chatName: {
    fontSize: 17,
    fontWeight: '600',
    color: '#9BB5FF',
    flex: 1,
    marginRight: 8,
  },
  timestamp: {
    fontSize: 13,
    color: '#6B7A99',
    fontWeight: '400',
  },
  chatFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 2,
  },
  messageContainer: {
    flex: 1,
    marginRight: 8,
  },
  lastMessage: {
    fontSize: 14,
    color: '#6B7A99',
    lineHeight: 20,
  },
  lastMessageUnread: {
    fontSize: 15,
    color: '#9BB5FF',
    fontWeight: '500',
    lineHeight: 20,
  },
  unreadBadge: {
    backgroundColor: '#9BB5FF',
    borderRadius: 12,
    minWidth: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
    shadowColor: '#9BB5FF',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.5,
    shadowRadius: 4,
    elevation: 4,
  },
  unreadText: {
    color: '#0A0E27',
    fontSize: 12,
    fontWeight: '700',
  },
  headerButtons: {
    flexDirection: 'row',
    marginRight: 10,
  },
  headerButton: {
    marginLeft: 15,
    padding: 4,
  },
  logoutButton: {
    marginRight: 15,
    padding: 5,
  },
  centerContent: {
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
  emptyText: {
    fontSize: 18,
    color: '#9BB5FF',
    marginTop: 20,
    fontWeight: '500',
  },
  emptySubtext: {
    fontSize: 14,
    color: '#6B7A99',
    marginTop: 8,
  },
});

