import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Image,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { UserService } from '../services/userService';
import { ChatService } from '../services/chatService';
import { AuthService } from '../services/authService';
import StarField from '../components/StarField';
import Nebula from '../components/Nebula';

export default function UserSearchScreen({ navigation }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [currentUserId, setCurrentUserId] = useState(null);

  useEffect(() => {
    const currentUser = AuthService.getCurrentUser();
    if (currentUser) {
      setCurrentUserId(currentUser.uid);
    }
  }, []);

  useEffect(() => {
    if (searchQuery.trim().length >= 2) {
      searchUsers();
    } else {
      setUsers([]);
    }
  }, [searchQuery]);

  const searchUsers = async () => {
    setLoading(true);
    try {
      const result = await UserService.searchUsers(searchQuery, currentUserId);
      if (result.success) {
        setUsers(result.users);
      } else {
        Alert.alert('Error', result.error || 'Failed to search users');
      }
    } catch (error) {
      console.error('Search error:', error);
      Alert.alert('Error', 'Failed to search users');
    } finally {
      setLoading(false);
    }
  };

  const handleStartChat = async (user) => {
    try {
      const currentUser = AuthService.getCurrentUser();
      if (!currentUser) {
        Alert.alert('Error', 'Not logged in');
        return;
      }

      Alert.alert(
        'Start Chat',
        `Start a conversation with ${user.displayName || user.username}?`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Start Chat',
            onPress: async () => {
              const result = await ChatService.createDirectChat(
                currentUser.uid,
                user.uid
              );

              if (result.success) {
                navigation.navigate('Chat', {
                  chatId: result.chat.id,
                  chatName: user.displayName || user.username,
                  chatType: 'direct',
                });
              } else {
                Alert.alert('Error', result.error || 'Failed to create chat');
              }
            },
          },
        ]
      );
    } catch (error) {
      console.error('Start chat error:', error);
      Alert.alert('Error', 'Failed to start chat');
    }
  };

  const renderUser = ({ item }) => (
    <TouchableOpacity
      style={styles.userItem}
      onPress={() => handleStartChat(item)}
    >
      <View style={styles.avatarContainer}>
        {item.avatar ? (
          <Image source={{ uri: item.avatar }} style={styles.avatar} />
        ) : (
          <LinearGradient
            colors={['#9BB5FF', '#6B8EFF']}
            style={styles.avatarGradient}
          >
            <Ionicons name="person" size={24} color="#fff" />
          </LinearGradient>
        )}
        {item.status === 'online' && <View style={styles.onlineIndicator} />}
      </View>
      <View style={styles.userInfo}>
        <Text style={styles.userName}>
          {item.displayName || item.username || 'Unknown User'}
        </Text>
        <Text style={styles.userUsername}>@{item.username || 'user'}</Text>
      </View>
      <Ionicons name="chatbubble-outline" size={24} color="#9BB5FF" />
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#0A0E27', '#1A1F3A', '#2D1B4E']}
        style={styles.gradient}
      >
        <StarField starCount={100} />
        <Nebula />

        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.backButton}
          >
            <Ionicons name="arrow-back" size={24} color="#9BB5FF" />
          </TouchableOpacity>
          <Text style={styles.title}>Search Users</Text>
          <View style={styles.placeholder} />
        </View>

        <View style={styles.searchContainer}>
          <Ionicons name="search" size={20} color="#9BB5FF" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by username..."
            placeholderTextColor="#6B7A99"
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoCapitalize="none"
            autoFocus
          />
          {loading && (
            <ActivityIndicator size="small" color="#9BB5FF" style={styles.loading} />
          )}
        </View>

        {searchQuery.trim().length < 2 && (
          <View style={styles.emptyContainer}>
            <Ionicons name="search-outline" size={64} color="#6B7A99" />
            <Text style={styles.emptyText}>Start typing to search users</Text>
            <Text style={styles.emptySubtext}>Minimum 2 characters</Text>
          </View>
        )}

        {searchQuery.trim().length >= 2 && users.length === 0 && !loading && (
          <View style={styles.emptyContainer}>
            <Ionicons name="person-outline" size={64} color="#6B7A99" />
            <Text style={styles.emptyText}>No users found</Text>
            <Text style={styles.emptySubtext}>Try a different search term</Text>
          </View>
        )}

        <FlatList
          data={users}
          renderItem={renderUser}
          keyExtractor={(item) => item.uid || item.id}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            loading ? (
              <View style={styles.emptyContainer}>
                <ActivityIndicator size="large" color="#9BB5FF" />
              </View>
            ) : null
          }
        />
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    paddingTop: 60,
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
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(155, 181, 255, 0.1)',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(155, 181, 255, 0.3)',
    paddingHorizontal: 15,
    marginHorizontal: 20,
    marginBottom: 20,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 15,
    fontSize: 16,
    color: '#fff',
  },
  loading: {
    marginLeft: 10,
  },
  list: {
    paddingHorizontal: 20,
  },
  userItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(155, 181, 255, 0.1)',
    borderRadius: 15,
    padding: 15,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: 'rgba(155, 181, 255, 0.3)',
  },
  avatarContainer: {
    position: 'relative',
    marginRight: 15,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
  },
  avatarGradient: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
  },
  onlineIndicator: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#4CAF50',
    borderWidth: 2,
    borderColor: '#0A0E27',
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 4,
  },
  userUsername: {
    fontSize: 14,
    color: '#9BB5FF',
    opacity: 0.7,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 100,
  },
  emptyText: {
    fontSize: 18,
    color: '#9BB5FF',
    marginTop: 20,
    opacity: 0.8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#6B7A99',
    marginTop: 8,
  },
});

