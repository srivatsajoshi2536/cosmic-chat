// Chat Service - Handles chat creation, group chats, and chat management
import { db } from '../config/firebase';
import { Storage } from '../utils/storage';
import { getSocket, socketEvents } from '../config/socket';

export const ChatService = {
  // Create or get 1:1 chat
  createDirectChat: async (userId1, userId2) => {
    try {
      if (!db) {
        return { success: false, error: 'Firestore not configured' };
      }

      // Check if chat already exists
      const existingChats = await db.collection('chats')
        .where('type', '==', 'direct')
        .where('participants', 'array-contains', userId1)
        .get();

      for (const doc of existingChats.docs) {
        const chat = doc.data();
        if (chat.participants.includes(userId2)) {
          return { success: true, chat: { id: doc.id, ...chat } };
        }
      }

      // Create new chat
      const chatData = {
        type: 'direct',
        participants: [userId1, userId2],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        lastMessage: null,
        lastMessageTime: null,
      };

      const chatRef = await db.collection('chats').add(chatData);
      const newChat = { id: chatRef.id, ...chatData };

      // Save to local storage
      await Storage.saveChat(newChat);

      return { success: true, chat: newChat };
    } catch (error) {
      console.error('Create direct chat error:', error);
      return { success: false, error: error.message };
    }
  },

  // Create group chat
  createGroupChat: async (creatorId, name, participantIds) => {
    try {
      if (!db) {
        return { success: false, error: 'Firestore not configured' };
      }

      const allParticipants = [creatorId, ...participantIds];

      const chatData = {
        type: 'group',
        name,
        creatorId,
        participants: allParticipants,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        lastMessage: null,
        lastMessageTime: null,
      };

      const chatRef = await db.collection('chats').add(chatData);
      const newChat = { id: chatRef.id, ...chatData };

      // Save to local storage
      await Storage.saveChat(newChat);

      // Join Socket.IO room
      const socket = getSocket();
      if (socket) {
        socketEvents.joinChat(newChat.id);
      }

      return { success: true, chat: newChat };
    } catch (error) {
      console.error('Create group chat error:', error);
      return { success: false, error: error.message };
    }
  },

  // Add participants to group chat
  addParticipants: async (chatId, userIds) => {
    try {
      if (!db) {
        return { success: false, error: 'Firestore not configured' };
      }

      const chatRef = db.collection('chats').doc(chatId);
      const chatDoc = await chatRef.get();

      if (!chatDoc.exists) {
        return { success: false, error: 'Chat not found' };
      }

      const currentParticipants = chatDoc.data().participants || [];
      const newParticipants = [...new Set([...currentParticipants, ...userIds])];

      await chatRef.update({
        participants: newParticipants,
        updatedAt: new Date().toISOString(),
      });

      return { success: true };
    } catch (error) {
      console.error('Add participants error:', error);
      return { success: false, error: error.message };
    }
  },

  // Remove participant from group chat (leave chat)
  removeParticipant: async (chatId, userId) => {
    try {
      if (!db) {
        return { success: false, error: 'Firestore not configured' };
      }

      const chatRef = db.collection('chats').doc(chatId);
      const chatDoc = await chatRef.get();

      if (!chatDoc.exists) {
        return { success: false, error: 'Chat not found' };
      }

      const currentParticipants = chatDoc.data().participants || [];
      const newParticipants = currentParticipants.filter(id => id !== userId);

      await chatRef.update({
        participants: newParticipants,
        updatedAt: new Date().toISOString(),
      });

      // Leave Socket.IO room
      const socket = getSocket();
      if (socket) {
        socketEvents.leaveChat(chatId);
      }

      return { success: true };
    } catch (error) {
      console.error('Remove participant error:', error);
      return { success: false, error: error.message };
    }
  },

  // Get user's chats
  getUserChats: async (userId) => {
    try {
      // Only try Firestore if we have a valid Firebase auth user
      const auth = require('../config/firebase').auth;
      if (db && auth && auth.currentUser) {
        try {
          // Get all chats where user is a participant (without orderBy to avoid index requirement)
          const snapshot = await db.collection('chats')
            .where('participants', 'array-contains', userId)
            .get();

          let chats = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
          }));

          // Sort by updatedAt in memory (no index needed)
          chats.sort((a, b) => {
            const timeA = a.updatedAt || a.lastMessageTime || a.createdAt || '';
            const timeB = b.updatedAt || b.lastMessageTime || b.createdAt || '';
            return new Date(timeB) - new Date(timeA);
          });

          if (chats.length > 0) {
            // Save to local storage
            await Storage.saveChats(chats);
            return { success: true, chats };
          }
        } catch (firestoreError) {
          // Silently fall back to local storage
          if (!firestoreError.message?.includes('permission')) {
            console.warn('Firestore query failed:', firestoreError.message);
          }
        }
      }

      // Fallback to local storage
      const localChats = await Storage.getChats();
      return { success: true, chats: localChats || [] };
    } catch (error) {
      // Fallback to local storage
      const localChats = await Storage.getChats();
      return { success: true, chats: localChats || [] };
    }
  },

  // Get chat by ID
  getChatById: async (chatId) => {
    try {
      if (!db) {
        return { success: false, error: 'Firestore not configured' };
      }

      const chatDoc = await db.collection('chats').doc(chatId).get();
      if (chatDoc.exists) {
        return { success: true, chat: { id: chatDoc.id, ...chatDoc.data() } };
      }
      return { success: false, error: 'Chat not found' };
    } catch (error) {
      console.error('Get chat error:', error);
      return { success: false, error: error.message };
    }
  },
};
