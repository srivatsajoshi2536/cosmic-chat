import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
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

export default function CreateGroupScreen({ navigation }) {
  const [groupName, setGroupName] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    if (searchQuery.trim().length > 0) {
      handleSearch();
    } else {
      setSearchResults([]);
    }
  }, [searchQuery]);

  const handleSearch = async () => {
    setIsSearching(true);
    try {
      const result = await UserService.searchUsers(searchQuery);
      if (result.success) {
        // Filter out current user and already selected users
        const currentUser = AuthService.getCurrentUser();
        const filtered = result.users.filter(
          (user) =>
            user.id !== currentUser?.uid &&
            !selectedUsers.find((u) => u.id === user.id)
        );
        setSearchResults(filtered);
      }
    } catch (error) {
      console.error('Search error:', error);
    } finally {
      setIsSearching(false);
    }
  };

  const toggleUserSelection = (user) => {
    const isSelected = selectedUsers.find((u) => u.id === user.id);
    if (isSelected) {
      setSelectedUsers(selectedUsers.filter((u) => u.id !== user.id));
    } else {
      setSelectedUsers([...selectedUsers, user]);
    }
  };

  const handleCreateGroup = async () => {
    if (!groupName.trim()) {
      Alert.alert('Error', 'Please enter a group name');
      return;
    }

    if (selectedUsers.length < 2) {
      Alert.alert('Error', 'Please select at least 2 members for the group');
      return;
    }

    setIsCreating(true);
    try {
      const currentUser = AuthService.getCurrentUser();
      if (!currentUser) {
        Alert.alert('Error', 'You must be logged in to create a group');
        return;
      }

      const participantIds = selectedUsers.map((u) => u.id);
      const result = await ChatService.createGroupChat(
        currentUser.uid,
        groupName.trim(),
        participantIds
      );

      if (result.success) {
        Alert.alert('Success', 'Group created successfully!', [
          {
            text: 'OK',
            onPress: () => {
              navigation.goBack();
              // Navigate to the new group chat
              navigation.navigate('Chat', {
                chatId: result.chat.id,
                name: result.chat.name,
                type: 'group',
              });
            },
          },
        ]);
      } else {
        Alert.alert('Error', result.error || 'Failed to create group');
      }
    } catch (error) {
      console.error('Create group error:', error);
      Alert.alert('Error', 'Failed to create group');
    } finally {
      setIsCreating(false);
    }
  };

  const renderUserItem = ({ item }) => {
    const isSelected = selectedUsers.find((u) => u.id === item.id);
    return (
      <TouchableOpacity
        style={[styles.userItem, isSelected && styles.userItemSelected]}
        onPress={() => toggleUserSelection(item)}
      >
        <LinearGradient
          colors={['#4A5FFF', '#7B2BFF']}
          style={styles.avatar}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <Text style={styles.avatarText}>
            {(item.displayName || item.username || 'U')[0].toUpperCase()}
          </Text>
        </LinearGradient>
        <View style={styles.userInfo}>
          <Text style={styles.userName}>{item.displayName || item.username}</Text>
          <Text style={styles.userUsername}>@{item.username}</Text>
        </View>
        {isSelected && (
          <Ionicons name="checkmark-circle" size={24} color="#00D9FF" />
        )}
      </TouchableOpacity>
    );
  };

  const renderSelectedUser = (user) => (
    <View key={user.id} style={styles.selectedChip}>
      <Text style={styles.selectedChipText}>
        {user.displayName || user.username}
      </Text>
      <TouchableOpacity onPress={() => toggleUserSelection(user)}>
        <Ionicons name="close-circle" size={20} color="#9BB5FF" />
      </TouchableOpacity>
    </View>
  );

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
          <Text style={styles.headerTitle}>Create Group</Text>
          <View style={styles.placeholder} />
        </View>

        {/* Group Name Input */}
        <View style={styles.section}>
          <Text style={styles.label}>Group Name</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter group name"
            placeholderTextColor="#666"
            value={groupName}
            onChangeText={setGroupName}
            maxLength={50}
          />
        </View>

        {/* Selected Users */}
        {selectedUsers.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.label}>
              Selected Members ({selectedUsers.length})
            </Text>
            <View style={styles.selectedContainer}>
              {selectedUsers.map(renderSelectedUser)}
            </View>
          </View>
        )}

        {/* Search Input */}
        <View style={styles.section}>
          <Text style={styles.label}>Add Members</Text>
          <View style={styles.searchContainer}>
            <Ionicons
              name="search"
              size={20}
              color="#666"
              style={styles.searchIcon}
            />
            <TextInput
              style={styles.searchInput}
              placeholder="Search users by username"
              placeholderTextColor="#666"
              value={searchQuery}
              onChangeText={setSearchQuery}
              autoCapitalize="none"
            />
            {isSearching && <ActivityIndicator size="small" color="#00D9FF" />}
          </View>
        </View>

        {/* Search Results */}
        <FlatList
          data={searchResults}
          renderItem={renderUserItem}
          keyExtractor={(item) => item.id}
          style={styles.list}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            searchQuery.trim().length > 0 && !isSearching ? (
              <View style={styles.emptyContainer}>
                <Ionicons name="search-outline" size={48} color="#666" />
                <Text style={styles.emptyText}>No users found</Text>
              </View>
            ) : null
          }
        />

        {/* Create Button */}
        <TouchableOpacity
          style={[
            styles.createButton,
            (!groupName.trim() || selectedUsers.length < 2 || isCreating) &&
              styles.createButtonDisabled,
          ]}
          onPress={handleCreateGroup}
          disabled={!groupName.trim() || selectedUsers.length < 2 || isCreating}
        >
          <LinearGradient
            colors={
              !groupName.trim() || selectedUsers.length < 2 || isCreating
                ? ['#333', '#444']
                : ['#4A5FFF', '#7B2BFF']
            }
            style={styles.createButtonGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            {isCreating ? (
              <ActivityIndicator size="small" color="#FFF" />
            ) : (
              <>
                <Ionicons name="people" size={20} color="#FFF" />
                <Text style={styles.createButtonText}>Create Group</Text>
              </>
            )}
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
  section: {
    padding: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#9BB5FF',
    marginBottom: 8,
  },
  input: {
    backgroundColor: 'rgba(26, 31, 58, 0.8)',
    borderRadius: 12,
    padding: 12,
    fontSize: 16,
    color: '#FFF',
    borderWidth: 1,
    borderColor: 'rgba(155, 181, 255, 0.2)',
  },
  selectedContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  selectedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(74, 95, 255, 0.2)',
    borderRadius: 20,
    paddingVertical: 6,
    paddingLeft: 12,
    paddingRight: 8,
    gap: 6,
  },
  selectedChipText: {
    color: '#9BB5FF',
    fontSize: 14,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(26, 31, 58, 0.8)',
    borderRadius: 12,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: 'rgba(155, 181, 255, 0.2)',
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    padding: 12,
    fontSize: 16,
    color: '#FFF',
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: 16,
  },
  userItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: 'rgba(26, 31, 58, 0.5)',
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: 'rgba(155, 181, 255, 0.1)',
  },
  userItemSelected: {
    backgroundColor: 'rgba(74, 95, 255, 0.2)',
    borderColor: '#00D9FF',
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
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFF',
    marginBottom: 2,
  },
  userUsername: {
    fontSize: 14,
    color: '#9BB5FF',
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    color: '#666',
    fontSize: 16,
    marginTop: 12,
  },
  createButton: {
    margin: 16,
    marginTop: 0,
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#4A5FFF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  createButtonDisabled: {
    shadowOpacity: 0,
    elevation: 0,
  },
  createButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 8,
  },
  createButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
});

