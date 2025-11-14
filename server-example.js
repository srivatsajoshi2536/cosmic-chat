// Socket.IO Server Example
// Run with: node server-example.js
// Make sure to install: npm install express socket.io cors

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
app.use(cors());

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*", // In production, specify your app's origin
    methods: ["GET", "POST"],
    credentials: true
  }
});

// Store active users and their socket IDs
const activeUsers = new Map(); // userId -> socketId
const userSockets = new Map(); // socketId -> userId

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  // Join user's personal room
  socket.on('join_user_room', (userId) => {
    socket.join(`user_${userId}`);
    activeUsers.set(userId, socket.id);
    userSockets.set(socket.id, userId);
    console.log(`User ${userId} joined their room`);
    
    // Notify others that user is online
    socket.broadcast.emit('user_online', userId);
  });

  // Join chat room
  socket.on('join_chat', (chatId) => {
    socket.join(`chat_${chatId}`);
    console.log(`User joined chat: ${chatId}`);
  });

  // Leave chat room
  socket.on('leave_chat', (chatId) => {
    socket.leave(`chat_${chatId}`);
    console.log(`User left chat: ${chatId}`);
  });

  // Send message
  socket.on('send_message', (message) => {
    console.log('Message received:', message);
    
    // Broadcast to all users in the chat (except sender)
    socket.to(`chat_${message.chatId}`).emit('receive_message', {
      ...message,
      id: message.id || Date.now().toString(),
      timestamp: message.timestamp || new Date().toISOString(),
    });
    
    // Confirm to sender
    socket.emit('message_sent', {
      ...message,
      id: message.id || Date.now().toString(),
      timestamp: message.timestamp || new Date().toISOString(),
    });
  });

  // Typing indicator
  socket.on('typing', ({ chatId, isTyping, userId }) => {
    socket.to(`chat_${chatId}`).emit('user_typing', {
      chatId,
      userId,
      isTyping,
    });
  });

  // User status updates
  socket.on('user_status', ({ userId, status }) => {
    socket.broadcast.emit('user_status_update', {
      userId,
      status,
    });
  });

  // Handle disconnection
  socket.on('disconnect', () => {
    const userId = userSockets.get(socket.id);
    if (userId) {
      activeUsers.delete(userId);
      userSockets.delete(socket.id);
      
      // Notify others that user is offline
      socket.broadcast.emit('user_offline', userId);
      console.log(`User ${userId} disconnected`);
    }
    console.log('Socket disconnected:', socket.id);
  });

  // Error handling
  socket.on('error', (error) => {
    console.error('Socket error:', error);
  });
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    activeUsers: activeUsers.size,
    timestamp: new Date().toISOString()
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`🚀 Cosmic Chat Socket.IO server running on port ${PORT}`);
  console.log(`📡 Server ready for connections`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

