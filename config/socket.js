// Socket.IO Configuration
// Replace with your Socket.IO server URL

import { io } from 'socket.io-client';

// Your Socket.IO server URL
const SOCKET_URL = 'http://localhost:3000'; // Replace with your server URL
// For production: 'https://your-socket-server.com'

let socket = null;

export const initSocket = (userId, token) => {
  if (socket && socket.connected) {
    return socket;
  }

  // Check if Socket.IO server URL is configured
  if (!SOCKET_URL || SOCKET_URL === 'http://localhost:3000') {
    console.log('Socket.IO server not configured. Real-time features will use Firebase only.');
    return null;
  }

  socket = io(SOCKET_URL, {
    auth: {
      userId,
      token,
    },
    transports: ['websocket'],
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionAttempts: 3, // Reduced from 5 to fail faster
  });

  socket.on('connect', () => {
    console.log('✅ Socket connected:', socket.id);
    // Join user's personal room
    socket.emit('join_user_room', userId);
  });

  socket.on('disconnect', () => {
    console.log('Socket disconnected');
  });

  socket.on('connect_error', (error) => {
    // Suppress verbose error logs - just log once
    if (!socket._errorLogged) {
      console.log('ℹ️ Socket.IO server unavailable. Using Firebase for real-time updates.');
      socket._errorLogged = true;
    }
  });

  return socket;
};

export const getSocket = () => {
  return socket;
};

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};

// Socket event handlers
export const socketEvents = {
  // Message events
  sendMessage: (message) => {
    if (socket) {
      socket.emit('send_message', message);
    }
  },

  onMessage: (callback) => {
    if (socket) {
      socket.on('receive_message', callback);
    }
  },

  onMessageSent: (callback) => {
    if (socket) {
      socket.on('message_sent', callback);
    }
  },

  // Typing events
  sendTyping: (chatId, isTyping) => {
    if (socket) {
      socket.emit('typing', { chatId, isTyping });
    }
  },

  onTyping: (callback) => {
    if (socket) {
      socket.on('user_typing', callback);
    }
  },

  // Chat events
  joinChat: (chatId) => {
    if (socket) {
      socket.emit('join_chat', chatId);
    }
  },

  leaveChat: (chatId) => {
    if (socket) {
      socket.emit('leave_chat', chatId);
    }
  },

  // User status events
  onUserOnline: (callback) => {
    if (socket) {
      socket.on('user_online', callback);
    }
  },

  onUserOffline: (callback) => {
    if (socket) {
      socket.on('user_offline', callback);
    }
  },

  // Remove listeners
  removeListener: (event, callback) => {
    if (socket) {
      socket.off(event, callback);
    }
  },
};

