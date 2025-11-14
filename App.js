import React, { useState, useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { Storage } from './utils/storage';
import { AuthService } from './services/authService';
import { initSocket, disconnectSocket } from './config/socket';
import LoginScreen from './screens/LoginScreen';
import ChatListScreen from './screens/ChatListScreen';
import ChatScreen from './screens/ChatScreen';
import ProfileScreen from './screens/ProfileScreen';
import UserSearchScreen from './screens/UserSearchScreen';
import CreateGroupScreen from './screens/CreateGroupScreen';
import GroupDetailsScreen from './screens/GroupDetailsScreen';
import AvatarSelectorScreen from './screens/AvatarSelectorScreen';

const Stack = createNativeStackNavigator();

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      // Check Firebase auth only
      const firebaseUser = AuthService.getCurrentUser();
      if (firebaseUser) {
        // Initialize Socket.IO
        firebaseUser.getIdToken().then((token) => {
          initSocket(firebaseUser.uid, token);
        }).catch((error) => {
          console.warn('Socket.IO initialization skipped:', error.message);
        });
        setIsAuthenticated(true);
      } else {
        setIsAuthenticated(false);
      }
    } catch (error) {
      console.error('Error checking auth:', error);
      setIsAuthenticated(false);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogin = () => {
    // Only set authenticated if there's actually a Firebase user
    const firebaseUser = AuthService.getCurrentUser();
    if (firebaseUser) {
      // Initialize Socket.IO
      firebaseUser.getIdToken().then((token) => {
        initSocket(firebaseUser.uid, token);
      }).catch((error) => {
        console.warn('Socket.IO initialization skipped:', error.message);
      });
      setIsAuthenticated(true);
    } else {
      console.warn('Login attempted but no Firebase user found');
      setIsAuthenticated(false);
    }
  };

  const handleLogout = async () => {
    try {
      // Sign out from Firebase
      const firebaseUser = AuthService.getCurrentUser();
      if (firebaseUser) {
        await AuthService.signOut();
      }
      
      // Disconnect Socket.IO
      disconnectSocket();
      
      // Clear local storage
      await Storage.removeUser();
      setIsAuthenticated(false);
    } catch (error) {
      console.error('Error logging out:', error);
    }
  };

  if (isLoading) {
    return null;
  }

  return (
    <NavigationContainer>
      <StatusBar style="auto" />
      <Stack.Navigator
        screenOptions={{
          headerStyle: {
            backgroundColor: '#0A0E27',
            elevation: 0,
            shadowOpacity: 0,
            borderBottomWidth: 0,
          },
          headerTintColor: '#9BB5FF',
          headerTitleStyle: {
            fontWeight: '600',
            fontSize: 19,
            color: '#9BB5FF',
          },
          headerShadowVisible: false,
        }}
      >
        {!isAuthenticated ? (
          <Stack.Screen 
            name="Login" 
            options={{ headerShown: false }}
          >
            {(props) => <LoginScreen {...props} onLogin={handleLogin} />}
          </Stack.Screen>
        ) : (
          <>
            <Stack.Screen 
              name="ChatList" 
              options={{ title: 'Chats' }}
            >
              {(props) => <ChatListScreen {...props} onLogout={handleLogout} />}
            </Stack.Screen>
            <Stack.Screen 
              name="Chat" 
              component={ChatScreen}
              options={({ route }) => ({ title: route.params?.name || 'Chat' })}
            />
            <Stack.Screen 
              name="Profile" 
              component={ProfileScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen 
              name="UserSearch" 
              component={UserSearchScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen 
              name="CreateGroup" 
              component={CreateGroupScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen 
              name="GroupDetails" 
              component={GroupDetailsScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen 
              name="AvatarSelector" 
              component={AvatarSelectorScreen}
              options={{ headerShown: false }}
            />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

