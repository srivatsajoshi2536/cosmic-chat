// Firebase Configuration - Using Compat Mode for React Native
// Compat mode has better React Native/Expo compatibility

import firebase from 'firebase/compat/app';
import 'firebase/compat/auth';
import 'firebase/compat/firestore';

// Your Firebase config - Replace with your actual Firebase project config
// Get this from Firebase Console > Project Settings > Your apps > Web app
const firebaseConfig = {
  apiKey: "AIzaSyC69C3D37ZDnfN4XlJae7kBPxM50vIaNqY",
  authDomain: "cosmic-chat-c0407.firebaseapp.com",
  projectId: "cosmic-chat-c0407",
  storageBucket: "cosmic-chat-c0407.firebasestorage.app",
  messagingSenderId: "253928904560",
  appId: "1:253928904560:web:5734467ca1b2b9a7ea61b5",
};

// Check if config is valid (not placeholder)
const isConfigValid = firebaseConfig.apiKey && 
  firebaseConfig.apiKey !== "YOUR_API_KEY" &&
  firebaseConfig.projectId && 
  firebaseConfig.projectId !== "YOUR_PROJECT_ID" &&
  firebaseConfig.apiKey.length > 10;

console.log('🔍 Firebase config validation:', {
  hasApiKey: !!firebaseConfig.apiKey,
  apiKeyLength: firebaseConfig.apiKey?.length,
  hasProjectId: !!firebaseConfig.projectId,
  projectId: firebaseConfig.projectId,
  isConfigValid,
});

// Initialize Firebase
let app = null;
let auth = null;
let db = null;

// Only initialize if config is valid
if (isConfigValid) {
  try {
    // Check if app is already initialized
    if (!firebase.apps.length) {
      console.log('🔍 Initializing Firebase app (compat mode)');
      app = firebase.initializeApp(firebaseConfig);
    } else {
      console.log('🔍 Using existing Firebase app');
      app = firebase.apps[0];
    }
    
    // Get Auth and Firestore instances
    console.log('🔍 Getting Firebase services');
    auth = firebase.auth();
    db = firebase.firestore();
    
    console.log('✅ Firebase initialized successfully (compat mode)');
    console.log('🔍 Firebase status:', {
      app: !!app,
      auth: !!auth,
      db: !!db,
    });
  } catch (error) {
    console.error('❌ Firebase initialization error:', error.message);
    console.log('💡 Make sure you have updated config/firebase.js with your Firebase credentials');
  }
} else {
  console.warn('⚠️ Firebase config not set. Using local storage fallback.');
  console.log('📝 To enable Firebase: Update config/firebase.js with your Firebase credentials');
}

export { auth, db };
export default app;

