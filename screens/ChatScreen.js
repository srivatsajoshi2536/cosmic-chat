import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Storage } from '../utils/storage';
import { formatMessageTime } from '../utils/dateUtils';
import { MessagingService } from '../services/messagingService';
import { AuthService } from '../services/authService';
import { UserService } from '../services/userService';
import { getSocket, socketEvents } from '../config/socket';
import StarField from '../components/StarField';
import Nebula from '../components/Nebula';
import TypingIndicator from '../components/TypingIndicator';
import EmojiPicker from '../components/EmojiPicker';
import { getAvatarById } from '../constants/avatars';

export default function ChatScreen({ route, navigation }) {
  const { chatId, name, chatType = 'direct' } = route.params;
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isTyping, setIsTyping] = useState(false);
  const [chatData, setChatData] = useState(null);
  const [otherUserData, setOtherUserData] = useState(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const flatListRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const initialLoadCompleteRef = useRef(false);
  const processedMessageIdsRef = useRef(new Set());

  // Custom header with avatar
  React.useLayoutEffect(() => {
    const avatar = otherUserData?.avatar || 'pikachu';
    const avatarData = getAvatarById(avatar);
    
    navigation.setOptions({
      headerTitle: () => (
        <TouchableOpacity
          style={styles.headerTitleContainer}
          onPress={() => {
            if (chatType === 'group') {
              navigation.navigate('GroupDetails', { chatId, chatData });
            }
          }}
        >
          <LinearGradient
            colors={chatType === 'group' ? ['#FFD700', '#FFA500'] : avatarData.color}
            style={styles.headerAvatar}
          >
            {chatType === 'group' ? (
              <Ionicons name="people" size={20} color="#FFF" />
            ) : (
              <Image
                source={{ uri: avatarData.uri }}
                style={styles.headerAvatarImage}
                resizeMode="contain"
              />
            )}
          </LinearGradient>
          <View style={styles.headerTextContainer}>
            <Text style={styles.headerName}>{name}</Text>
            {otherUserData?.username && chatType === 'direct' && (
              <Text style={styles.headerUsername}>@{otherUserData.username}</Text>
            )}
          </View>
        </TouchableOpacity>
      ),
      headerRight: () => (
        chatType === 'group' ? (
          <TouchableOpacity
            onPress={() => navigation.navigate('GroupDetails', { chatId, chatData })}
            style={{ marginRight: 16 }}
          >
            <Ionicons name="information-circle-outline" size={28} color="#9BB5FF" />
          </TouchableOpacity>
        ) : null
      ),
    });
  }, [navigation, chatType, chatData, otherUserData, name]);

  useEffect(() => {
    // Reset flags when chatId changes
    initialLoadCompleteRef.current = false;
    processedMessageIdsRef.current.clear();
    
    loadData().then(() => {
      // Mark initial load as complete after messages are loaded
      setTimeout(() => {
        initialLoadCompleteRef.current = true;
        console.log('✅ Initial load complete, Firestore listener will now process new messages');
      }, 1000); // Give time for initial snapshot to be processed
    });
    
    const unsubscribeFirestore = setupRealtimeListeners();
    
    return () => {
      // Cleanup Socket.IO listeners
      const socket = getSocket();
      if (socket) {
        socketEvents.removeListener('receive_message', handleNewMessage);
        socketEvents.removeListener('user_typing', handleTyping);
      }
      
      // Cleanup Firestore listener
      if (unsubscribeFirestore) {
        console.log('🛑 Cleaning up Firestore message listener');
        unsubscribeFirestore();
      }
    };
  }, [chatId]);

  const loadData = async () => {
    await Promise.all([loadUser(), loadMessages(), loadChatData(), loadOtherUser()]);
    setLoading(false);
  };

  const loadChatData = async () => {
    if (chatType === 'group') {
      const { ChatService } = require('../services/chatService');
      const result = await ChatService.getChatById(chatId);
      if (result.success) {
        setChatData(result.chat);
      }
    }
  };

  const loadOtherUser = async () => {
    if (chatType === 'direct') {
      try {
        const currentUser = AuthService.getCurrentUser();
        const userId = currentUser?.uid || user?.id;
        
        // Get the chat to find the other participant
        const { ChatService } = require('../services/chatService');
        const chatResult = await ChatService.getChatById(chatId);
        
        if (chatResult.success && chatResult.chat.participants) {
          const otherUserId = chatResult.chat.participants.find(id => id !== userId);
          
          if (otherUserId) {
            const userResult = await UserService.getUserById(otherUserId);
            if (userResult.success) {
              setOtherUserData(userResult.user);
            }
          }
        }
      } catch (error) {
        console.log('Failed to load other user:', error);
      }
    }
  };

  const loadMessages = async () => {
    try {
      const result = await MessagingService.getMessages(chatId);
      if (result.success) {
        // Transform messages to match UI format
        const currentUser = AuthService.getCurrentUser();
        const userId = currentUser?.uid || user?.id;
        
        const formattedMessages = result.messages.map(msg => ({
          ...msg,
          sender: msg.senderId === userId ? 'me' : 'other',
        }));
        
        // Track all loaded message IDs
        formattedMessages.forEach(msg => {
          processedMessageIdsRef.current.add(msg.id);
        });
        
        setMessages(formattedMessages);
        
        // Mark all unread messages from others as read
        const unreadMessages = result.messages.filter(
          msg => msg.senderId !== userId && msg.status !== 'read'
        );
        
        if (unreadMessages.length > 0) {
          // Mark messages as read
          for (const msg of unreadMessages) {
            await MessagingService.markAsRead(msg.id, userId, chatId);
          }
          
          // Update local state to reflect read status
          setMessages(prev => prev.map(msg => 
            unreadMessages.find(um => um.id === msg.id) 
              ? { ...msg, status: 'read' } 
              : msg
          ));
          
          // Clear unread count in local storage
          await Storage.updateChat(chatId, { unreadCount: 0 });
        }
      }
    } catch (error) {
      console.error('Error loading messages:', error);
      setMessages([]);
    }
  };

  const loadUser = async () => {
    const currentUser = AuthService.getCurrentUser();
    if (currentUser) {
      setUser({ id: currentUser.uid, email: currentUser.email });
    } else {
      const userData = await Storage.getUser();
      setUser(userData);
    }
  };

  const setupRealtimeListeners = () => {
    // Socket.IO listeners (optional - may not be running)
    const socket = getSocket();
    if (socket) {
      // Listen for new messages
      socketEvents.onMessage(handleNewMessage);
      
      // Listen for typing indicators
      socketEvents.onTyping(handleTyping);
      
      // Join chat room
      socketEvents.joinChat(chatId);
    }

    // Firestore real-time listener (primary - always works)
    const { db } = require('../config/firebase');
    if (db) {
      console.log('🎧 Setting up Firestore listener for chat:', chatId);
      
      // Listen for new messages in this chat (no orderBy to avoid index requirement)
      const unsubscribe = db.collection('messages')
        .where('chatId', '==', chatId)
        .onSnapshot(
          (snapshot) => {
            console.log(`📨 Message snapshot received: ${snapshot.size} total messages`);
            
            snapshot.docChanges().forEach((change) => {
              if (change.type === 'added') {
                const messageId = change.doc.id;
                
                // Skip initial snapshot - we already loaded messages via loadMessages()
                if (!initialLoadCompleteRef.current) {
                  console.log('⏭️ Skipping initial snapshot message:', messageId);
                  processedMessageIdsRef.current.add(messageId);
                  return;
                }
                
                // Skip if we've already processed this message
                if (processedMessageIdsRef.current.has(messageId)) {
                  console.log('⏭️ Message already processed, skipping:', messageId);
                  return;
                }
                
                const newMessage = {
                  id: messageId,
                  ...change.doc.data(),
                };
                
                console.log('📩 New message detected:', messageId);
                
                // Mark as processed immediately to prevent duplicates
                processedMessageIdsRef.current.add(messageId);
                
                // Check if message already exists in state (double-check for safety)
                setMessages((prevMessages) => {
                  const exists = prevMessages.find(msg => msg.id === messageId);
                  if (!exists) {
                    const currentUser = AuthService.getCurrentUser();
                    const userId = currentUser?.uid || user?.id;
                    
                    const formattedMessage = {
                      ...newMessage,
                      sender: newMessage.senderId === userId ? 'me' : 'other',
                    };
                    
                    console.log('✅ Adding new message to state');
                    // Add and sort by timestamp
                    const newMessages = [...prevMessages, formattedMessage];
                    return newMessages.sort((a, b) => 
                      new Date(a.timestamp) - new Date(b.timestamp)
                    );
                  } else {
                    console.log('⏭️ Message already in state, skipping:', messageId);
                  }
                  return prevMessages;
                });
              }
              
              if (change.type === 'modified') {
                const updatedMessage = {
                  id: change.doc.id,
                  ...change.doc.data(),
                };
                
                console.log('🔄 Message modified:', updatedMessage.id);
                
                // Update message in state (for read receipts, etc.)
                setMessages((prevMessages) => {
                  const currentUser = AuthService.getCurrentUser();
                  const userId = currentUser?.uid || user?.id;
                  
                  return prevMessages.map(msg => 
                    msg.id === updatedMessage.id 
                      ? { 
                          ...msg, 
                          ...updatedMessage,
                          sender: updatedMessage.senderId === userId ? 'me' : 'other',
                        } 
                      : msg
                  );
                });
              }
            });
          },
          (error) => {
            if (!error.message?.includes('index')) {
              console.error('❌ Firestore message listener error:', error);
            }
          }
        );

      // Return cleanup function
      return unsubscribe;
    }
  };

  const handleNewMessage = (message) => {
    if (message.chatId === chatId) {
      const messageId = message.id;
      
      // Skip if we've already processed this message (from Firestore)
      if (processedMessageIdsRef.current.has(messageId)) {
        console.log('⏭️ Socket.IO message already processed, skipping:', messageId);
        return;
      }
      
      // Mark as processed
      processedMessageIdsRef.current.add(messageId);
      
      const currentUser = AuthService.getCurrentUser();
      const userId = currentUser?.uid || user?.id;
      
      const formattedMessage = {
        ...message,
        sender: message.senderId === userId ? 'me' : 'other',
      };
      
      // Check if message already exists in state
      setMessages(prev => {
        const exists = prev.find(msg => msg.id === messageId);
        if (!exists) {
          console.log('✅ Adding Socket.IO message to state');
          return [...prev, formattedMessage];
        } else {
          console.log('⏭️ Socket.IO message already in state, skipping');
          return prev;
        }
      });
      
      // Mark as read if it's not from current user
      if (message.senderId !== userId) {
        MessagingService.markAsRead(message.id, userId, chatId);
      }
    }
  };

  const handleTyping = (data) => {
    if (data.chatId === chatId) {
      const currentUser = AuthService.getCurrentUser();
      const userId = currentUser?.uid || user?.id;
      
      if (data.userId !== userId) {
        setIsTyping(data.isTyping);
      }
    }
  };

  useEffect(() => {
    if (messages.length > 0) {
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [messages]);

  const sendMessage = async () => {
    if (!inputText.trim()) return;

    const currentUser = AuthService.getCurrentUser();
    const userId = currentUser?.uid || user?.id;
    
    if (!userId) {
      console.error('No user ID available');
      return;
    }

    const text = inputText.trim();
    setInputText('');

    // Send message via MessagingService
    const result = await MessagingService.sendMessage(chatId, userId, text, chatType);
    
    if (result.success) {
      const messageId = result.message.id;
      
      // Mark as processed immediately to prevent duplicates from listener
      processedMessageIdsRef.current.add(messageId);
      
      // Message will be added via real-time listener, but add optimistically for instant feedback
      const optimisticMessage = {
        ...result.message,
        sender: 'me',
        status: 'sending',
      };
      
      // Check if already exists (shouldn't, but safety check)
      setMessages(prev => {
        const exists = prev.find(msg => msg.id === messageId);
        if (!exists) {
          console.log('✅ Adding optimistic message to state');
          return [...prev, optimisticMessage];
        } else {
          console.log('⏭️ Optimistic message already exists, updating status');
          return prev.map(msg => 
            msg.id === messageId 
              ? { ...msg, status: 'sending' }
              : msg
          );
        }
      });
      
      // Update status when confirmed (Firestore listener will handle this, but this is backup)
      setTimeout(() => {
        setMessages(prev => prev.map(msg => 
          msg.id === messageId 
            ? { ...msg, status: 'delivered' }
            : msg
        ));
      }, 500);
    } else {
      Alert.alert('Error', result.error || 'Failed to send message');
    }
  };

  const handleInputChange = (text) => {
    setInputText(text);
    
    // Send typing indicator
    const socket = getSocket();
    if (socket && socket.connected) {
      socketEvents.sendTyping(chatId, true);
      
      // Clear previous timeout
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      
      // Stop typing after 3 seconds of no input
      typingTimeoutRef.current = setTimeout(() => {
        socketEvents.sendTyping(chatId, false);
      }, 3000);
    }
  };

  const renderMessage = ({ item }) => {
    const isMe = item.sender === 'me';
    return (
      <View
        style={[
          styles.messageContainer,
          isMe ? styles.myMessageContainer : styles.otherMessageContainer,
        ]}
      >
        {isMe ? (
          <LinearGradient
            colors={['#9BB5FF', '#6B8EFF', '#4A6FFF']}
            style={styles.messageBubble}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <Text style={styles.myMessageText}>
              {item.text}
            </Text>
            <View style={styles.messageFooter}>
              <Text style={styles.myTimestamp}>
                {formatMessageTime(item.timestamp)}
              </Text>
              {item.status === 'sending' && (
                <ActivityIndicator size={12} color="rgba(10, 14, 39, 0.6)" style={styles.statusIcon} />
              )}
              {item.status === 'delivered' && (
                <Ionicons
                  name="checkmark"
                  size={14}
                  color="rgba(10, 14, 39, 0.6)"
                  style={styles.statusIcon}
                />
              )}
              {item.status === 'read' && (
                <Ionicons
                  name="rocket"
                  size={14}
                  color="#0A0E27"
                  style={styles.statusIcon}
                />
              )}
            </View>
          </LinearGradient>
        ) : (
          <View style={styles.otherMessageBubble}>
            <Text style={styles.otherMessageText}>
              {item.text}
            </Text>
            <View style={styles.messageFooter}>
              <Text style={styles.otherTimestamp}>
                {formatMessageTime(item.timestamp)}
              </Text>
            </View>
          </View>
        )}
      </View>
    );
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <LinearGradient
          colors={['#0A0E27', '#1A1F3A', '#2D1B4E']}
          style={StyleSheet.absoluteFill}
        />
        <StarField starCount={100} />
        <ActivityIndicator size="large" color="#9BB5FF" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.container}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        <LinearGradient
          colors={['#0A0E27', '#1A1F3A', '#2D1B4E']}
          style={StyleSheet.absoluteFill}
        />
        <StarField starCount={100} />
        <Nebula />
        
        {messages.length === 0 ? (
          <View style={[styles.container, styles.centerContent]}>
            <Ionicons name="rocket-outline" size={64} color="#9BB5FF" />
            <Text style={styles.emptyText}>No messages yet</Text>
            <Text style={styles.emptySubtext}>Start exploring the cosmos!</Text>
          </View>
        ) : (
          <>
          <FlatList
            ref={flatListRef}
            data={messages}
            renderItem={renderMessage}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.messagesList}
            onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
            ListFooterComponent={
              isTyping ? (
                <View style={styles.typingMessageContainer}>
                  <LinearGradient
                    colors={otherUserData?.avatar ? getAvatarById(otherUserData.avatar).color : ['#4A5FFF', '#7B2BFF']}
                    style={styles.typingAvatar}
                  >
                    {otherUserData?.avatar ? (
                      <Image
                        source={{ uri: getAvatarById(otherUserData.avatar).uri }}
                        style={styles.typingAvatarImage}
                        resizeMode="contain"
                      />
                    ) : (
                      <Ionicons name="person" size={16} color="#FFF" />
                    )}
                  </LinearGradient>
                  <View style={styles.typingBubble}>
                    <Text style={styles.typingText}>{name} is typing</Text>
                    <TypingIndicator />
                  </View>
                </View>
              ) : null
            }
          />
          </>
        )}
        <View style={styles.inputContainer}>
          <View style={styles.inputWrapper}>
            <TouchableOpacity style={styles.attachButton}>
              <Ionicons name="planet-outline" size={24} color="#9BB5FF" />
            </TouchableOpacity>
            <TextInput
              style={styles.input}
              value={inputText}
              onChangeText={handleInputChange}
              placeholder="Message across the galaxy..."
              placeholderTextColor="#6B7A99"
              multiline
              maxLength={500}
            />
            {!inputText.trim() && (
              <TouchableOpacity 
                style={styles.emojiButton}
                onPress={() => setShowEmojiPicker(true)}
              >
                <Ionicons name="happy-outline" size={24} color="#9BB5FF" />
              </TouchableOpacity>
            )}
            {inputText.trim() && (
              <TouchableOpacity
                style={styles.sendButton}
                onPress={sendMessage}
              >
                <LinearGradient
                  colors={['#9BB5FF', '#6B8EFF']}
                  style={styles.sendButtonGradient}
                >
                  <Ionicons
                    name="rocket"
                    size={18}
                    color="#fff"
                  />
                </LinearGradient>
              </TouchableOpacity>
            )}
          </View>
        </View>
        
        {/* Emoji Picker */}
        <EmojiPicker
          visible={showEmojiPicker}
          onClose={() => setShowEmojiPicker(false)}
          onSelectEmoji={(emoji) => {
            setInputText(inputText + emoji);
          }}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  headerAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
    overflow: 'hidden',
  },
  headerAvatarImage: {
    width: '100%',
    height: '100%',
  },
  headerTextContainer: {
    flex: 1,
  },
  headerName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#9BB5FF',
  },
  headerUsername: {
    fontSize: 12,
    color: '#6B8EFF',
  },
  messagesList: {
    paddingHorizontal: 12,
    paddingVertical: 16,
    paddingBottom: 12,
  },
  messageContainer: {
    marginBottom: 8,
    flexDirection: 'row',
    paddingHorizontal: 4,
  },
  myMessageContainer: {
    justifyContent: 'flex-end',
  },
  otherMessageContainer: {
    justifyContent: 'flex-start',
  },
  messageBubble: {
    maxWidth: '75%',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 18,
    shadowColor: '#9BB5FF',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 6,
    elevation: 4,
  },
  otherMessageBubble: {
    maxWidth: '75%',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 18,
    backgroundColor: 'rgba(155, 181, 255, 0.15)',
    borderTopLeftRadius: 4,
    borderWidth: 1,
    borderColor: 'rgba(155, 181, 255, 0.3)',
  },
  myMessageText: {
    color: '#fff',
    fontSize: 15,
    lineHeight: 20,
    marginBottom: 4,
    fontWeight: '400',
  },
  otherMessageText: {
    color: '#9BB5FF',
    fontSize: 15,
    lineHeight: 20,
    marginBottom: 4,
  },
  messageFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: 4,
  },
  myTimestamp: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 11,
    marginRight: 4,
  },
  otherTimestamp: {
    color: '#6B7A99',
    fontSize: 11,
  },
  readIcon: {
    marginLeft: 2,
  },
  statusIcon: {
    marginLeft: 4,
  },
  typingContainer: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  typingMessageContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 8,
  },
  typingAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
    overflow: 'hidden',
  },
  typingAvatarImage: {
    width: '100%',
    height: '100%',
  },
  typingBubble: {
    backgroundColor: 'rgba(155, 181, 255, 0.15)',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 10,
    maxWidth: '75%',
    borderWidth: 1,
    borderColor: 'rgba(155, 181, 255, 0.3)',
  },
  typingText: {
    color: '#9BB5FF',
    fontSize: 13,
    marginBottom: 4,
    fontStyle: 'italic',
  },
  inputContainer: {
    backgroundColor: 'rgba(10, 14, 39, 0.8)',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(155, 181, 255, 0.2)',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: 'rgba(155, 181, 255, 0.1)',
    borderRadius: 28,
    borderWidth: 1,
    borderColor: 'rgba(155, 181, 255, 0.3)',
    paddingHorizontal: 8,
    paddingVertical: 8,
    minHeight: 48,
    maxHeight: 100,
  },
  attachButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 4,
  },
  emojiButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 4,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: '#9BB5FF',
    paddingHorizontal: 12,
    paddingVertical: 10,
    maxHeight: 88,
    lineHeight: 20,
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    overflow: 'hidden',
    marginLeft: 6,
    shadowColor: '#9BB5FF',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.5,
    shadowRadius: 4,
    elevation: 5,
  },
  sendButtonGradient: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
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

