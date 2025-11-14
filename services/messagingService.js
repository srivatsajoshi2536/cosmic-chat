// Messaging Service - Handles real-time messaging with Socket.IO and Firestore
import { db } from '../config/firebase';
import { getSocket, socketEvents } from '../config/socket';
import { Storage } from '../utils/storage';

export const MessagingService = {
  // Send a message (1:1 or group)
  sendMessage: async (chatId, senderId, text, chatType = 'direct') => {
    try {
      const message = {
        id: `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        chatId,
        senderId,
        text: text.trim(),
        timestamp: new Date().toISOString(),
        status: 'sending', // sending, delivered, read
        chatType, // 'direct' or 'group'
      };

      // Save to local storage immediately (optimistic update)
      await Storage.saveMessage(chatId, message);

      // Send via Socket.IO for real-time delivery
      const socket = getSocket();
      if (socket && socket.connected) {
        socketEvents.sendMessage({
          ...message,
          status: 'sending',
        });
      }

      // Save to Firestore
      if (db) {
        try {
          const messageRef = db.collection('messages').doc(message.id);
          await messageRef.set({
            ...message,
            status: 'delivered',
          });

          // Update chat last message
          await MessagingService.updateChatLastMessage(chatId, message);
        } catch (firestoreError) {
          console.warn('Firestore save error:', firestoreError);
        }
      }

      return { success: true, message };
    } catch (error) {
      console.error('Send message error:', error);
      return { success: false, error: error.message };
    }
  },

  // Update chat's last message
  updateChatLastMessage: async (chatId, message) => {
    try {
      if (!db) {
        console.log('DB not available, skipping chat update');
        return;
      }

      const chatRef = db.collection('chats').doc(chatId);
      
      // Check if chat exists, if not create it
      const chatDoc = await chatRef.get();
      if (!chatDoc.exists) {
        console.log(`Chat ${chatId} doesn't exist, creating it`);
        // Chat doesn't exist, create it with minimal data
        await chatRef.set({
          id: chatId,
          lastMessage: message.text,
          lastMessageTime: message.timestamp,
          lastMessageSender: message.senderId,
          updatedAt: new Date().toISOString(),
          createdAt: new Date().toISOString(),
        });
      } else {
        // Chat exists, update it
        await chatRef.update({
          lastMessage: message.text,
          lastMessageTime: message.timestamp,
          lastMessageSender: message.senderId,
          updatedAt: new Date().toISOString(),
        });
        console.log(`Chat ${chatId} updated with new message`);
      }
    } catch (error) {
      console.error('Update chat error:', error);
      // If update fails, try merge instead
      try {
        const chatRef = db.collection('chats').doc(chatId);
        await chatRef.set({
          lastMessage: message.text,
          lastMessageTime: message.timestamp,
          lastMessageSender: message.senderId,
          updatedAt: new Date().toISOString(),
        }, { merge: true });
        console.log('Chat updated using merge');
      } catch (mergeError) {
        console.error('Merge update also failed:', mergeError);
      }
    }
  },

  // Mark message as read
  markAsRead: async (messageId, userId, chatId) => {
    try {
      if (db) {
        try {
          const messageRef = db.collection('messages').doc(messageId);
          const messageDoc = await messageRef.get();
          
          if (messageDoc.exists) {
            const currentData = messageDoc.data();
            const readBy = currentData.readBy || [];
            if (!readBy.includes(userId)) {
              readBy.push(userId);
            }
            
            await messageRef.update({
              status: 'read',
              readBy,
              readAt: new Date().toISOString(),
            });
          }
        } catch (firestoreError) {
          // Silently handle Firestore errors, will update local storage
          if (!firestoreError.message?.includes('permission')) {
            console.warn('Firestore markAsRead error:', firestoreError.message);
          }
        }
      }

      // Update local storage (use provided chatId or extract from messageId)
      const chatIdToUse = chatId || messageId.split('_')[0];
      const messages = await Storage.getMessages(chatIdToUse);
      if (messages && messages.length > 0) {
        const updated = messages.map(msg => 
          msg.id === messageId ? { ...msg, status: 'read' } : msg
        );
        await Storage.saveMessages(chatIdToUse, updated);
      }

      return { success: true };
    } catch (error) {
      console.error('Mark as read error:', error);
      return { success: false, error: error.message };
    }
  },

  // Get messages for a chat
  getMessages: async (chatId, limit = 50) => {
    try {
      // Only try Firestore if we have a valid Firebase auth user
      const auth = require('../config/firebase').auth;
      if (db && auth && auth.currentUser) {
        try {
          // Remove orderBy to avoid index requirement - sort in memory instead
          const messagesRef = db.collection('messages')
            .where('chatId', '==', chatId)
            .limit(limit);

          const snapshot = await messagesRef.get();
          let messages = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
          }));

          // Sort by timestamp in memory (no index needed)
          messages.sort((a, b) => {
            const timeA = new Date(a.timestamp || 0);
            const timeB = new Date(b.timestamp || 0);
            return timeA - timeB; // Ascending order (oldest first)
          });

          if (messages.length > 0) {
            // Save to local storage
            await Storage.saveMessages(chatId, messages);
            return { success: true, messages };
          }
        } catch (firestoreError) {
          // Silently fall back to local storage (no console errors)
          // Only log if it's not a permission error and not an index error
          if (!firestoreError.message?.includes('permission') && 
              !firestoreError.message?.includes('index')) {
            console.warn('Firestore query failed:', firestoreError.message);
          }
        }
      }

      // Fallback to local storage
      const localMessages = await Storage.getMessages(chatId);
      return { success: true, messages: localMessages || [] };
    } catch (error) {
      // Fallback to local storage
      const localMessages = await Storage.getMessages(chatId);
      return { success: true, messages: localMessages || [] };
    }
  },

  // Listen to new messages (real-time)
  onNewMessage: (chatId, callback) => {
    const socket = getSocket();
    if (socket) {
      socketEvents.onMessage((message) => {
        if (message.chatId === chatId) {
          callback(message);
        }
      });
    }

    // Also listen to Firestore (without orderBy to avoid index requirement)
    if (db) {
      const unsubscribe = db.collection('messages')
        .where('chatId', '==', chatId)
        .limit(1)
        .onSnapshot((snapshot) => {
          snapshot.docChanges().forEach((change) => {
            if (change.type === 'added') {
              callback({
                id: change.doc.id,
                ...change.doc.data(),
              });
            }
          });
        });

      return unsubscribe;
    }

    return () => {};
  },

  // Sync offline messages
  syncOfflineMessages: async (userId) => {
    try {
      if (!db) return { success: false, error: 'Firestore not configured' };

      // Get all chats for user
      const chatsSnapshot = await db.collection('chats')
        .where('participants', 'array-contains', userId)
        .get();

      const chatIds = chatsSnapshot.docs.map(doc => doc.id);

      // Sync messages for each chat
      for (const chatId of chatIds) {
        const messagesSnapshot = await db.collection('messages')
          .where('chatId', '==', chatId)
          .limit(50)
          .get();

        let messages = messagesSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
        }));

        // Sort by timestamp in memory
        messages.sort((a, b) => {
          const timeA = new Date(a.timestamp || 0);
          const timeB = new Date(b.timestamp || 0);
          return timeA - timeB;
        });

        await Storage.saveMessages(chatId, messages);
      }

      return { success: true };
    } catch (error) {
      console.error('Sync offline messages error:', error);
      return { success: false, error: error.message };
    }
  },
};

