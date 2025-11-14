// User Service - Handles user search, profiles, and user-related operations
import { db } from '../config/firebase';
import { AuthService } from './authService';

export const UserService = {
  // Search users by username
  searchUsers: async (searchQuery, currentUserId) => {
    try {
      // Only search in Firestore if authenticated
      const auth = require('../config/firebase').auth;
      if (!db || !auth || !auth.currentUser) {
        return { success: false, error: 'Please sign in with email/password to search users' };
      }

      if (!searchQuery || searchQuery.trim().length < 2) {
        return { success: true, users: [] };
      }

      const query = searchQuery.trim().toLowerCase();
      
      // Search in Firestore (username field)
      const usersRef = db.collection('users');
      const snapshot = await usersRef
        .where('username', '>=', query)
        .where('username', '<=', query + '\uf8ff')
        .limit(20)
        .get();

      const users = snapshot.docs
        .map(doc => ({
          id: doc.id,
          ...doc.data(),
        }))
        .filter(user => user.uid !== currentUserId); // Exclude current user

      return { success: true, users };
    } catch (error) {
      if (!error.message?.includes('permission')) {
        console.error('Search users error:', error);
      }
      return { success: false, error: 'Unable to search users. Please check your connection.' };
    }
  },

  // Get user by ID
  getUserById: async (userId) => {
    try {
      if (!db) {
        return { success: false, error: 'Firestore not configured' };
      }

      const userDoc = await db.collection('users').doc(userId).get();
      if (userDoc.exists) {
        return { success: true, user: { id: userDoc.id, ...userDoc.data() } };
      }
      return { success: false, error: 'User not found' };
    } catch (error) {
      console.error('Get user error:', error);
      return { success: false, error: error.message };
    }
  },

  // Update user profile (avatar, display name, etc.)
  updateProfile: async (userId, updates) => {
    try {
      if (!db) {
        return { success: false, error: 'Firestore not configured' };
      }

      // Update Firestore
      await db.collection('users').doc(userId).set(updates, { merge: true });

      // Update Firebase Auth profile if displayName changed
      const currentUser = AuthService.getCurrentUser();
      if (currentUser && updates.displayName) {
        await currentUser.updateProfile({
          displayName: updates.displayName,
        });
      }

      return { success: true };
    } catch (error) {
      console.error('Update profile error:', error);
      return { success: false, error: error.message };
    }
  },

  // Upload avatar (placeholder - you'll need to implement image upload)
  uploadAvatar: async (userId, imageUri) => {
    try {
      // TODO: Implement image upload to Firebase Storage
      // For now, just save the URI
      if (db) {
        await db.collection('users').doc(userId).set({
          avatar: imageUri,
          updatedAt: new Date().toISOString(),
        }, { merge: true });
      }
      return { success: true, avatarUrl: imageUri };
    } catch (error) {
      console.error('Upload avatar error:', error);
      return { success: false, error: error.message };
    }
  },

  // Get online users
  getOnlineUsers: async (excludeUserId) => {
    try {
      if (!db) {
        return { success: false, error: 'Firestore not configured' };
      }

      const snapshot = await db.collection('users')
        .where('status', '==', 'online')
        .get();

      const users = snapshot.docs
        .map(doc => ({
          id: doc.id,
          ...doc.data(),
        }))
        .filter(user => user.uid !== excludeUserId);

      return { success: true, users };
    } catch (error) {
      console.error('Get online users error:', error);
      return { success: false, error: error.message };
    }
  },

  // Update user status (online/offline)
  updateStatus: async (userId, status) => {
    try {
      if (!db) {
        return { success: false, error: 'Firestore not configured' };
      }

      await db.collection('users').doc(userId).set({
        status,
        lastSeen: new Date().toISOString(),
      }, { merge: true });

      return { success: true };
    } catch (error) {
      console.error('Update status error:', error);
      return { success: false, error: error.message };
    }
  },
};

