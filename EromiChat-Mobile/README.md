# EromiChat — Mobile App

React Native (Expo) mobile application for the EromiChat student communication platform.

---

## Prerequisites

- Node.js 18+
- Expo CLI: `npm install -g expo-cli`
- Android Studio (for emulator) or Expo Go app on your phone
- EromiChat backend running locally

---

## Setup

```bash
# 1. Install dependencies
npm install

# 2. Copy environment file
cp .env.example .env

# 3. Start the backend first (in a separate terminal)
cd ../eromichat-backend
npm run dev

# 4. Start the mobile app
npx expo start --android
```

---

## Running on a Physical Device

If testing on a real Android phone instead of an emulator, update `src/constants/index.js`:

```js
// Replace 10.0.2.2 with your computer's local IP address
export const API_URL  = 'http://192.168.1.x:5000/api';
export const SOCKET_URL = 'http://192.168.1.x:5000';
```

Find your IP with `ip addr show` (Linux) or `ipconfig` (Windows).

---

## Project Structure

```
eromichat-mobile/
├── App.js                          # Root entry — providers + navigation
├── app.json                        # Expo config
├── babel.config.js                 # Babel config with reanimated plugin
│
└── src/
    ├── constants/
    │   └── index.js                # Colors, fonts, spacing, API URLs
    │
    ├── navigation/
    │   ├── RootNavigator.js        # Auth vs App switcher
    │   ├── AuthNavigator.js        # Login → Register → VerifyEmail
    │   └── AppNavigator.js         # 5 bottom tabs + all nested stacks
    │
    ├── store/
    │   ├── authStore.js            # Zustand — user, tokens, login/logout
    │   └── notificationStore.js    # Zustand — unread count, notification list
    │
    ├── services/
    │   ├── api.js                  # Axios instance — auto token refresh on 401
    │   ├── authService.js          # register, login, logout, refresh
    │   ├── appServices.js          # All feature API calls
    │   └── socketService.js        # Socket.IO singleton — connect, rooms, typing
    │
    ├── hooks/
    │   ├── useSocket.js            # Subscribe to socket events with auto-cleanup
    │   ├── usePagination.js        # Generic FlatList pagination
    │   └── useDebounce.js          # Debounce inputs (search)
    │
    ├── utils/
    │   ├── formatters.js           # timeAgo, formatPrice, truncate, getInitial
    │   └── validation.js           # email, username, password, price validators
    │
    ├── components/
    │   ├── common/
    │   │   ├── Button.js           # Primary / outline / danger / ghost
    │   │   ├── Input.js            # Label + error + hint wrapper
    │   │   ├── Avatar.js           # Sizes sm/md/lg/xl, anonymous support
    │   │   ├── EmptyState.js       # Icon + title + subtitle for empty lists
    │   │   └── LoadingScreen.js    # Full-screen spinner
    │   ├── chat/
    │   │   ├── MessageBubble.js    # Mine / theirs chat bubble
    │   │   └── TypingIndicator.js  # Animated 3-dot bounce
    │   └── posts/
    │       ├── PostCard.js         # Upvote/downvote + comment count
    │       └── PollCard.js         # Live voting with progress bars
    │
    └── screens/
        ├── SplashScreen.js
        ├── auth/
        │   ├── LoginScreen.js
        │   ├── RegisterScreen.js
        │   └── VerifyEmailScreen.js
        ├── channels/
        │   ├── ChannelsScreen.js       # Channel list
        │   ├── ChannelDetailScreen.js  # Posts feed (real-time)
        │   ├── PostDetailScreen.js     # Post + comments
        │   └── CreatePostScreen.js     # Anonymous toggle
        ├── messages/
        │   ├── InboxScreen.js          # Conversation list
        │   └── ConversationScreen.js   # Real-time DM + typing indicator
        ├── marketplace/
        │   ├── MarketplaceScreen.js    # Grid + debounced search
        │   ├── ItemDetailScreen.js     # Message seller button
        │   └── CreateItemScreen.js
        ├── events/
        │   ├── EventsScreen.js         # Upcoming events
        │   ├── EventDetailScreen.js    # RSVP / cancel
        │   └── CreateEventScreen.js
        ├── polls/
        │   ├── PollsScreen.js          # Channel polls list
        │   └── CreatePollScreen.js     # Dynamic options (2–10)
        ├── notifications/
        │   └── NotificationsScreen.js  # Mark read, mark all read
        └── profile/
            ├── ProfileScreen.js        # Menu + logout
            └── EditProfileScreen.js    # Bio, courses, department
```

---

## Key Features

| Feature | Implementation |
|---|---|
| Auth | JWT + expo-secure-store, auto token refresh on 401 |
| Real-time chat | Socket.IO — personal rooms, channel rooms |
| Typing indicators | Emit/listen typing events, animated dots |
| Optimistic UI | Messages appear instantly, roll back on failure |
| Anonymous posts | Toggle in CreatePostScreen, identity hidden |
| Live poll voting | Progress bars update instantly after vote |
| Notification badge | Zustand store + socket listener |
| Debounced search | `useDebounce(400ms)` in MarketplaceScreen |

---

## Tech Stack

- **Expo** ~51
- **React Navigation** v6 — native stack + bottom tabs
- **Zustand** — global state (auth, notifications)
- **Axios** — HTTP client with interceptors
- **Socket.IO Client** — real-time events
- **expo-secure-store** — encrypted token storage
- **date-fns** — date formatting
- **react-native-flash-message** — toast notifications
