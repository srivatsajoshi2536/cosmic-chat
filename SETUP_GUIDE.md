# Setup Guide: Firebase Authentication & Socket.IO

## 📋 Prerequisites

1. Node.js installed
2. Expo CLI installed
3. Firebase account
4. Socket.IO server (or use a service)

---

## 🔥 Firebase Setup

### Step 1: Create Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click "Add Project"
3. Enter project name (e.g., "Cosmic Chat")
4. Enable Google Analytics (optional)
5. Create project

### Step 2: Enable Authentication

1. In Firebase Console, go to **Authentication**
2. Click **Get Started**
3. Enable **Email/Password** authentication
4. (Optional) Enable **Phone** authentication for phone number login

### Step 3: Create Firestore Database

1. Go to **Firestore Database**
2. Click **Create Database**
3. Start in **Test Mode** (for development)
4. Choose a location
5. Click **Enable**

### Step 4: Get Firebase Config

1. Go to **Project Settings** (gear icon)
2. Scroll down to **Your apps**
3. Click **Web** icon (`</>`)
4. Register app with a nickname
5. Copy the `firebaseConfig` object

### Step 5: Update Firebase Config

Open `config/firebase.js` and replace the config:

```javascript
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID"
};
```

### Step 6: Install Firebase Dependencies

```bash
npm install firebase
```

---

## 🔌 Socket.IO Setup

### Option 1: Use Your Own Server

#### Backend Server Setup (Node.js/Express)

Create a `server.js` file:

```javascript
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
app.use(cors());

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  // Join user's personal room
  socket.on('join_user_room', (userId) => {
    socket.join(`user_${userId}`);
    console.log(`User ${userId} joined their room`);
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
    // Broadcast to all users in the chat
    io.to(`chat_${message.chatId}`).emit('receive_message', message);
    // Confirm to sender
    socket.emit('message_sent', message);
  });

  // Typing indicator
  socket.on('typing', ({ chatId, isTyping, userId }) => {
    socket.to(`chat_${chatId}`).emit('user_typing', {
      chatId,
      userId,
      isTyping,
    });
  });

  // User online/offline
  socket.on('user_online', (userId) => {
    socket.broadcast.emit('user_online', userId);
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Socket.IO server running on port ${PORT}`);
});
```

Install server dependencies:

```bash
npm install express socket.io cors
```

Run the server:

```bash
node server.js
```

#### Update Socket.IO Client Config

In `config/socket.js`, update the URL:

```javascript
const SOCKET_URL = 'http://YOUR_SERVER_IP:3000';
// For local development: 'http://localhost:3000'
// For production: 'https://your-socket-server.com'
```

### Option 2: Use a Socket.IO Service

#### Pusher (Alternative)

1. Sign up at [Pusher](https://pusher.com/)
2. Create a new app
3. Get your credentials
4. Install: `npm install pusher-js`
5. Update the socket configuration

#### Ably (Alternative)

1. Sign up at [Ably](https://ably.com/)
2. Create a new app
3. Get your API key
4. Install: `npm install ably`
5. Update the socket configuration

---

## 📦 Install Dependencies

```bash
npm install firebase socket.io-client
```

---

## 🗄️ Database Structure

### Firestore Collections

#### `users` Collection
```
users/
  {userId}/
    - uid: string
    - email: string
    - username: string
    - phoneNumber: string
    - avatar: string | null
    - status: 'online' | 'offline'
    - lastSeen: timestamp
    - createdAt: timestamp
```

#### `chats` Collection
```
chats/
  {chatId}/
    - participants: string[] (user IDs)
    - chatName: string
    - type: 'private' | 'group'
    - lastMessage: string
    - lastMessageTime: timestamp
    - lastMessageSender: string (user ID)
    - createdAt: timestamp
    - messages/ (subcollection)
      {messageId}/
        - senderId: string
        - text: string
        - type: 'text' | 'image' | 'file'
        - timestamp: timestamp
        - read: boolean
        - readBy: string[] (user IDs)
```

---

## 🔐 Security Rules (Firestore)

Update Firestore security rules:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Users collection
    match /users/{userId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && request.auth.uid == userId;
    }
    
    // Chats collection
    match /chats/{chatId} {
      allow read: if request.auth != null && 
        request.auth.uid in resource.data.participants;
      allow create: if request.auth != null;
      allow update: if request.auth != null && 
        request.auth.uid in resource.data.participants;
      
      // Messages subcollection
      match /messages/{messageId} {
        allow read: if request.auth != null && 
          request.auth.uid in get(/databases/$(database)/documents/chats/$(chatId)).data.participants;
        allow create: if request.auth != null && 
          request.auth.uid in get(/databases/$(database)/documents/chats/$(chatId)).data.participants;
        allow update: if request.auth != null;
      }
    }
  }
}
```

---

## 🚀 Integration Steps

### 1. Update Login Screen

The login screen now supports:
- Email/Password authentication
- Phone number authentication (optional)
- Firebase integration

### 2. Initialize Socket.IO

In your `App.js` or main component:

```javascript
import { initSocket } from './config/socket';
import { AuthService } from './services/authService';

// After user logs in
useEffect(() => {
  const user = AuthService.getCurrentUser();
  if (user) {
    user.getIdToken().then((token) => {
      initSocket(user.uid, token);
    });
  }
}, []);
```

### 3. Use Chat Service

```javascript
import { ChatService } from './services/chatService';

// Send a message
const sendMessage = async () => {
  const result = await ChatService.sendMessage(
    chatId,
    userId,
    messageText
  );
};

// Listen to messages
useEffect(() => {
  const unsubscribe = ChatService.listenToMessages(chatId, (messages) => {
    setMessages(messages);
  });
  return () => unsubscribe();
}, [chatId]);
```

---

## 🧪 Testing

### Test Firebase Authentication

1. Create a test user in Firebase Console
2. Try logging in with email/password
3. Check Firestore for user document

### Test Socket.IO

1. Start your Socket.IO server
2. Connect from the app
3. Send a test message
4. Check server logs for connection

---

## 📱 Production Considerations

### Firebase

1. **Security Rules**: Update Firestore rules for production
2. **Authentication**: Enable additional providers if needed
3. **Storage**: Set up Firebase Storage for images/files
4. **Functions**: Use Cloud Functions for server-side logic

### Socket.IO

1. **CORS**: Configure CORS properly
2. **Authentication**: Add JWT token verification
3. **Scaling**: Use Redis adapter for multiple servers
4. **Monitoring**: Set up error tracking and monitoring

---

## 🔧 Troubleshooting

### Firebase Issues

- **"Firebase not initialized"**: Check your config
- **"Permission denied"**: Update Firestore security rules
- **"Auth domain error"**: Verify auth domain in Firebase Console

### Socket.IO Issues

- **Connection failed**: Check server URL and CORS
- **Messages not received**: Verify room joining
- **Disconnections**: Check network and reconnection settings

---

## 📚 Additional Resources

- [Firebase Documentation](https://firebase.google.com/docs)
- [Socket.IO Documentation](https://socket.io/docs/)
- [Firestore Security Rules](https://firebase.google.com/docs/firestore/security/get-started)
- [React Native Firebase](https://rnfirebase.io/)

---

## 🎯 Next Steps

1. Set up Firebase project
2. Configure authentication
3. Set up Socket.IO server
4. Update config files with your credentials
5. Test authentication flow
6. Test real-time messaging
7. Deploy to production

