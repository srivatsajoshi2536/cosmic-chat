# React Native Chat Application

A modern chat application built with React Native and Expo, featuring a beautiful UI similar to popular messaging apps.

## Features

- 🔐 User Authentication (Login Screen)
- 💬 Chat List with unread message counts
- 📱 Real-time Chat Interface
- 🎨 Modern UI with WhatsApp-like design
- 📝 Message bubbles with timestamps
- 🔔 Unread message indicators

## Getting Started

### Prerequisites

- Node.js (v14 or higher)
- npm or yarn
- Expo CLI (`npm install -g expo-cli`)

### Installation

1. Install dependencies:
```bash
npm install
```

2. Start the Expo development server:
```bash
npm start
```

3. Run on your device:
   - Scan the QR code with Expo Go app (iOS/Android)
   - Press `i` for iOS simulator
   - Press `a` for Android emulator

## Project Structure

```
├── App.js                 # Main app component with navigation
├── screens/
│   ├── LoginScreen.js     # Authentication screen
│   ├── ChatListScreen.js  # List of all chats
│   └── ChatScreen.js      # Individual chat interface
├── package.json
└── app.json
```

## Usage

1. **Login**: Enter your username and phone number to sign in
2. **View Chats**: Browse your list of conversations
3. **Chat**: Tap on any chat to open the conversation
4. **Send Messages**: Type and send messages in real-time

## Technologies Used

- React Native
- Expo
- React Navigation
- AsyncStorage (for local data persistence)
- Expo Linear Gradient
- Expo Vector Icons

## Notes

- This is a demo application with sample data
- In a production app, you would integrate with a backend API for real-time messaging
- Consider adding features like:
  - Image/video sharing
  - Voice messages
  - Push notifications
  - User profiles
  - Group chats

## License

MIT

