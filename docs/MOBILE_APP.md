# EromiChat - Mobile App Documentation

## 📱 Architecture Overview

**Framework:** React Native 0.73 + Expo SDK 55
**State Management:** Zustand
**HTTP Client:** Axios with interceptors
**Real-Time:** Socket.IO client
**Navigation:** React Navigation v6

```
App.js (Entry Point)
├─ RootNavigator (Navigation Container)
│  ├─ AuthNavigator (Login/Signup flow)
│  └─ AppNavigator (Tab + Stack navigator)
│     ├─ ChatScreen
│     ├─ PostScreen
│     ├─ EventScreen
│     ├─ MarketplaceScreen
│     └─ ProfileScreen
├─ ErrorBoundary (Catches JS errors)
└─ ConnectionStatus (Offline indicator)
```

---

## 🔐 Authentication

### Login Flow

```javascript
// 1. User submits credentials
const {username, password} = form;

// 2. API call with auto token refresh
import api from './services/api';
const response = await api.post('/auth/login', {
  email,
  password,
});

// 3. Interceptor handles token storage
const { accessToken, refreshToken, user } = response.data.data;
// Automatically saved to SecureStore

// 4. Update auth store
const { login } = useAuthStore();
await login(accessToken, refreshToken, user);

// 5. Socket connection
connectSocket(accessToken);

// 6. Navigate to home
navigation.replace('AppTabs');
```

### Token Refresh (Automatic)

```javascript
// In services/api.js
api.interceptors.response.use(
  response => response,
  async error => {
    // If 401 (access token expired)
    if (error.response?.status === 401) {
      // 1. Get refresh token from SecureStore
      const refreshToken = await SecureStore.getItemAsync('refreshToken');

      // 2. Call refresh endpoint
      const newTokens = await axios.post('/auth/refresh', { refreshToken });

      // 3. Save new tokens
      await SecureStore.setItemAsync('accessToken', newTokens.accessToken);
      await SecureStore.setItemAsync('refreshToken', newTokens.refreshToken);

      // 4. Retry original request
      error.config.headers.Authorization = `Bearer ${newTokens.accessToken}`;
      return api(error.config);
    }
    return Promise.reject(error);
  }
);
```

### Logout

```javascript
// 1. Clear tokens
await SecureStore.deleteItemAsync('accessToken');
await SecureStore.deleteItemAsync('refreshToken');

// 2. Disconnect socket
getSocket()?.disconnect();

// 3. Clear state
const { logout } = useAuthStore();
logout();

// 4. Navigate to login
navigation.replace('AuthStack');
```

---

## 🔄 State Management (Zustand)

### Auth Store

```javascript
export const useAuthStore = create((set) => ({
  user: null,
  isAuthenticated: false,
  isLoading: false,

  // Actions
  login: async (accessToken, refreshToken, user) => {
    // Save securely
    await SecureStore.setItemAsync('accessToken', accessToken);
    await SecureStore.setItemAsync('refreshToken', refreshToken);

    set({ user, isAuthenticated: true });
  },

  logout: () => {
    set({ user: null, isAuthenticated: false });
  },

  loadStoredAuth: async () => {
    // On app launch, restore auth from SecureStore
    const token = await SecureStore.getItemAsync('accessToken');
    if (token) {
      // Verify token still valid
      const user = await api.get('/user/me');
      set({ user: user.data, isAuthenticated: true });
    }
  },
}));
```

### Message Store (Persistent)

```javascript
export const useMessageStore = create((set) => ({
  unreadDmCount: 0,
  unreadBySender: {},  // { [userId]: count }

  // Actions
  incrementUnread: (senderId) => {
    set((state) => {
      const newState = {
        unreadDmCount: state.unreadDmCount + 1,
        unreadBySender: {
          ...state.unreadBySender,
          [senderId]: (state.unreadBySender[senderId] ?? 0) + 1,
        },
      };
      // Persist to AsyncStorage
      persistState(newState);
      return newState;
    });
  },

  clearUnreadFor: (userId) => {
    set((state) => {
      const cleared = state.unreadBySender[userId] ?? 0;
      const newState = {
        unreadDmCount: Math.max(0, state.unreadDmCount - cleared),
        unreadBySender: { ...state.unreadBySender, [userId]: 0 },
      };
      persistState(newState);
      return newState;
    });
  },

  hydrate: async () => {
    // Load from AsyncStorage on app launch
    const persisted = await loadPersistedState();
    set(persisted);
  },
}));
```

---

## 💬 Real-Time Features (Socket.IO)

### Connection

```javascript
// In authStore.login() after successful login
const socket = io(SOCKET_URL, {
  auth: { token: accessToken },
  reconnection: true,
  reconnectionDelay: 1000,
  reconnectionAttempts: 10,
});

// Listen for events
socket.on('message:received', (message) => {
  // Update UI immediately
  setMessages(prev => [message, ...prev]);

  // Update badge
  useMessageStore.getState().incrementUnread(message.sender_id);
});

socket.on('typing:notification', ({ userId, isTyping }) => {
  // Show "User is typing..." indicator
});

socket.on('disconnect', () => {
  // Show connection status banner
  setIsConnected(false);
});

socket.on('connect', () => {
  setIsConnected(true);
});
```

### Sending Messages

```javascript
// 1. Send via REST API (reliable)
await api.post(`/messages/${receiverId}`, {
  content: message,
});

// 2. Emit via Socket.IO (real-time)
socket.emit('message:send', {
  receiver_id: receiverId,
  content: message,
});

// 3. Wait for confirmation
socket.on(`message:sent:${messageId}`, (confirmedMessage) => {
  // Message confirmed on server
  setMessages(prev =>
    prev.map(m => m.id === messageId ? confirmedMessage : m)
  );
});
```

### Typing Indicators

```javascript
const handleTyping = (isTyping) => {
  socket.emit('message:typing', {
    receiver_id: recipientId,
    is_typing: isTyping,
  });
};

// On text input
<TextInput
  onChangeText={(text) => {
    handleTyping(text.length > 0);
    setMessage(text);
  }}
/>
```

---

## 🏗️ Component Structure

### Screens

```
screens/
├─ AuthStack/
│  ├─ AuthScreen (unified login/signup)
│  └─ VerifyEmailScreen
├─ AppTabs/
│  ├─ ChatScreen (list of DMs)
│  ├─ PostScreen (channel posts)
│  ├─ EventScreen (upcoming events)
│  ├─ MarketplaceScreen (listings)
│  └─ ProfileScreen (user profile)
├─ ChatStack/
│  ├─ MessagesScreen (conversation)
│  └─ ChatDetailsScreen
└─ PostStack/
   ├─ ChannelScreen (posts in channel)
   └─ PostDetailScreen (comments)
```

### Reusable Components

```
components/
├─ common/
│  ├─ Button (styled press-able)
│  ├─ Input (text input with validation)
│  ├─ Avatar (user profile picture)
│  ├─ MessageBubble (chat message UI)
│  ├─ ErrorBoundary (error handling)
│  └─ ConnectionStatus (offline indicator)
├─ modals/
│  ├─ ImagePickerModal
│  ├─ AttachmentModal
│  └─ OptionsModal
└─ loaders/
   ├─ SkeletonLoader (shimmer effect)
   └─ ActivityIndicator (spinner)
```

---

## 🎨 Styling

### Theme System

```javascript
// theme/colors.js
export const COLORS = {
  primary: '#4F46E5',
  secondary: '#7C3AED',
  success: '#10B981',
  error: '#EF4444',
  text: '#111827',
  border: '#E5E7EB',
};

// Usage in component
import { COLORS } from '../theme/colors';

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.background,
  },
  text: {
    color: COLORS.text,
  },
});
```

### Responsive Design

```javascript
import { useWindowDimensions } from 'react-native';

export const useResponsive = () => {
  const { width } = useWindowDimensions();

  return {
    isSmall: width < 375,
    isMedium: width >= 375 && width < 768,
    isLarge: width >= 768,
  };
};

// Usage
const { isMedium } = useResponsive();
<View style={{ padding: isMedium ? 16 : 8 }} />
```

---

## 📡 API Integration

### Structured Requests

```javascript
// services/authService.js
export const login = async (email, password) => {
  try {
    const response = await api.post('/auth/login', {
      email,
      password,
    });
    return response.data.data;  // { user, accessToken, refreshToken }
  } catch (error) {
    throw new Error(error.response?.data?.message || 'Login failed');
  }
};

// Usage in screen
const [error, setError] = useState(null);

const handleLogin = async () => {
  try {
    const data = await login(email, password);
    await useAuthStore.getState().login(data);
  } catch (err) {
    setError(err.message);
  }
};
```

### Error Handling

```javascript
// Centralized error handler
const handleApiError = (error) => {
  if (error.response?.status === 401) {
    // Token expired, refresh handled by interceptor
    return null;
  }
  if (error.response?.status === 403) {
    return 'You don\'t have permission';
  }
  if (error.response?.status === 429) {
    return 'Too many requests, please wait';
  }
  return error.response?.data?.message || 'Something went wrong';
};
```

---

## 📸 Image Handling

### Image Picker

```javascript
import * as ImagePicker from 'expo-image-picker';

const pickImage = async () => {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ImagePicker.MediaTypeOptions.Images,
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.8,
  });

  if (!result.cancelled) {
    // Compress and upload
    const formData = new FormData();
    formData.append('file', {
      uri: result.uri,
      type: 'image/jpeg',
      name: 'photo.jpg',
    });

    await api.post('/posts/image', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  }
};
```

---

## 🔔 Push Notifications

### Firebase Setup

```javascript
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';

// Request permission
const registerForPushNotifications = async () => {
  if (Device.isDevice) {
    const { status } = await Notifications.requestPermissionsAsync();
    if (status === 'granted') {
      const token = (await Notifications.getExpoPushTokenAsync()).data;

      // Send token to backend
      await api.post('/notifications/fcm-token', { token });
    }
  }
};

// Listen for notifications
Notifications.addNotificationResponseListener(response => {
  const notification = response.notification.request.content.data;

  // Navigate to relevant screen
  if (notification.type === 'message') {
    navigation.navigate('Chat', { userId: notification.sender_id });
  }
});
```

---

## 🚀 Performance Tips

### Optimization Techniques

1. **Memoization**
   ```javascript
   const MessageItem = React.memo(({ message }) => (
     // Component code
   ));
   ```

2. **FlatList Instead of ScrollView**
   ```javascript
   <FlatList
     data={messages}
     renderItem={({ item }) => <MessageBubble message={item} />}
     keyExtractor={item => item.id}
     initialNumToRender={20}
   />
   ```

3. **Lazy Loading**
   ```javascript
   const { isVisible } = useViewability();

   if (!isVisible) return <Skeleton />;
   ```

---

## 🧪 Testing

### Unit Tests

```javascript
// __tests__/authStore.test.js
import { renderHook, act } from '@testing-library/react-native';
import { useAuthStore } from '../store/authStoreI';

test('login updates state', async () => {
  const { result } = renderHook(() => useAuthStore());

  act(() => {
    result.current.login(token, refreshToken, user);
  });

  expect(result.current.isAuthenticated).toBe(true);
  expect(result.current.user).toEqual(user);
});
```

---

See Also:
- [API Reference](API.md)
- [Architecture](ARCHITECTURE.md)
- [Setup Guide](SETUP.md)
