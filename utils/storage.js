import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEYS = {
  USER: 'user',
  MESSAGES: 'messages',
  CHATS: 'chats',
};

export const Storage = {
  // User methods
  async getUser() {
    try {
      const user = await AsyncStorage.getItem(STORAGE_KEYS.USER);
      return user ? JSON.parse(user) : null;
    } catch (error) {
      console.error('Error getting user:', error);
      return null;
    }
  },

  async saveUser(user) {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
      return true;
    } catch (error) {
      console.error('Error saving user:', error);
      return false;
    }
  },

  async removeUser() {
    try {
      await AsyncStorage.removeItem(STORAGE_KEYS.USER);
      return true;
    } catch (error) {
      console.error('Error removing user:', error);
      return false;
    }
  },

  // Messages methods
  async getMessages(chatId) {
    try {
      const messages = await AsyncStorage.getItem(`${STORAGE_KEYS.MESSAGES}_${chatId}`);
      return messages ? JSON.parse(messages) : [];
    } catch (error) {
      console.error('Error getting messages:', error);
      return [];
    }
  },

  async saveMessage(chatId, message) {
    try {
      const messages = await this.getMessages(chatId);
      messages.push(message);
      await AsyncStorage.setItem(`${STORAGE_KEYS.MESSAGES}_${chatId}`, JSON.stringify(messages));
      return true;
    } catch (error) {
      console.error('Error saving message:', error);
      return false;
    }
  },

  async saveMessages(chatId, messages) {
    try {
      await AsyncStorage.setItem(`${STORAGE_KEYS.MESSAGES}_${chatId}`, JSON.stringify(messages));
      return true;
    } catch (error) {
      console.error('Error saving messages:', error);
      return false;
    }
  },

  // Chats methods
  async getChats() {
    try {
      const chats = await AsyncStorage.getItem(STORAGE_KEYS.CHATS);
      return chats ? JSON.parse(chats) : [];
    } catch (error) {
      console.error('Error getting chats:', error);
      return [];
    }
  },

  async saveChats(chats) {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.CHATS, JSON.stringify(chats));
      return true;
    } catch (error) {
      console.error('Error saving chats:', error);
      return false;
    }
  },

  async saveChat(chat) {
    try {
      const chats = await this.getChats();
      // Check if chat already exists
      const index = chats.findIndex(c => c.id === chat.id);
      if (index !== -1) {
        // Update existing chat
        chats[index] = { ...chats[index], ...chat };
      } else {
        // Add new chat
        chats.push(chat);
      }
      await this.saveChats(chats);
      return true;
    } catch (error) {
      console.error('Error saving chat:', error);
      return false;
    }
  },

  async updateChat(chatId, updates) {
    try {
      const chats = await this.getChats();
      const index = chats.findIndex(chat => chat.id === chatId);
      if (index !== -1) {
        chats[index] = { ...chats[index], ...updates };
        await this.saveChats(chats);
        return chats[index];
      }
      return null;
    } catch (error) {
      console.error('Error updating chat:', error);
      return null;
    }
  },
};

