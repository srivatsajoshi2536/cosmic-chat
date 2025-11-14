// Using Firebase Compat API for better React Native compatibility
import { auth, db } from '../config/firebase';

export const AuthService = {
  // Sign up with email and password
  signUp: async (email, password, username, phoneNumber) => {
    try {
      // Check if Firebase is initialized
      if (!auth) {
        return { success: false, error: 'Firebase not configured. Please update config/firebase.js' };
      }

      const userCredential = await auth.createUserWithEmailAndPassword(email, password);
      const user = userCredential.user;

      // Update profile
      await user.updateProfile({
        displayName: username,
      });

      // Save user data to Firestore (if db is available)
      if (db) {
        try {
          await db.collection('users').doc(user.uid).set({
            uid: user.uid,
            email: user.email,
            username,
            phoneNumber,
            createdAt: new Date().toISOString(),
            avatar: null,
            status: 'online',
          });
        } catch (firestoreError) {
          console.warn('Firestore save error (continuing anyway):', firestoreError);
        }
      }

      return { success: true, user };
    } catch (error) {
      console.error('Sign up error:', error);
      return { success: false, error: error.message };
    }
  },

  // Sign in with email and password
  signIn: async (email, password) => {
    try {
      // Check if Firebase is initialized
      if (!auth) {
        return { success: false, error: 'Firebase not configured. Please update config/firebase.js' };
      }

      const userCredential = await auth.signInWithEmailAndPassword(email, password);
      const user = userCredential.user;

      // Update user status to online (if db is available)
      if (db) {
        try {
          await db.collection('users').doc(user.uid).set({
            status: 'online',
            lastSeen: new Date().toISOString(),
          }, { merge: true });
        } catch (firestoreError) {
          console.warn('Firestore update error (continuing anyway):', firestoreError);
        }
      }

      return { success: true, user };
    } catch (error) {
      console.error('Sign in error:', error);
      return { success: false, error: error.message };
    }
  },

  // Sign in with phone number (requires Firebase Phone Auth setup)
  signInWithPhone: async (phoneNumber) => {
    try {
      // Phone auth requires additional setup and is not fully implemented
      return { success: false, error: 'Phone auth not fully configured' };
    } catch (error) {
      console.error('Phone sign in error:', error);
      return { success: false, error: error.message };
    }
  },

  // Sign out
  signOut: async () => {
    try {
      if (!auth) {
        return { success: true }; // Already signed out
      }

      const user = auth.currentUser;
      if (user && db) {
        try {
          // Update user status to offline
          await db.collection('users').doc(user.uid).set({
            status: 'offline',
            lastSeen: new Date().toISOString(),
          }, { merge: true });
        } catch (firestoreError) {
          console.warn('Firestore update error (continuing anyway):', firestoreError);
        }
      }

      await auth.signOut();
      return { success: true };
    } catch (error) {
      console.error('Sign out error:', error);
      return { success: false, error: error.message };
    }
  },

  // Get current user
  getCurrentUser: () => {
    if (!auth) {
      return null;
    }
    return auth.currentUser;
  },

  // Listen to auth state changes
  onAuthStateChanged: (callback) => {
    if (!auth) {
      return () => {}; // Return no-op unsubscribe function
    }
    return auth.onAuthStateChanged(callback);
  },

  // Get user data from Firestore
  getUserData: async (uid) => {
    try {
      if (!db) {
        return { success: false, error: 'Firestore not configured' };
      }
      const userDoc = await db.collection('users').doc(uid).get();
      if (userDoc.exists) {
        return { success: true, data: userDoc.data() };
      }
      return { success: false, error: 'User not found' };
    } catch (error) {
      console.error('Get user data error:', error);
      return { success: false, error: error.message };
    }
  },

  // Update user profile
  updateUserProfile: async (uid, updates) => {
    try {
      if (!db) {
        return { success: false, error: 'Firestore not configured' };
      }
      await db.collection('users').doc(uid).set(updates, { merge: true });
      return { success: true };
    } catch (error) {
      console.error('Update profile error:', error);
      return { success: false, error: error.message };
    }
  },

  // Send password reset email
  sendPasswordResetEmail: async (email) => {
    try {
      if (!auth) {
        return { success: false, error: 'Firebase not configured' };
      }
      await auth.sendPasswordResetEmail(email);
      return { success: true };
    } catch (error) {
      console.error('Password reset error:', error);
      return { success: false, error: error.message };
    }
  },

  // Update password (requires re-authentication)
  updatePassword: async (newPassword) => {
    try {
      if (!auth || !auth.currentUser) {
        return { success: false, error: 'No user logged in' };
      }
      await auth.currentUser.updatePassword(newPassword);
      return { success: true };
    } catch (error) {
      console.error('Update password error:', error);
      return { success: false, error: error.message };
    }
  },
};

