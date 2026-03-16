import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import FlashMessage from 'react-native-flash-message';
import * as Sentry from '@sentry/react-native';

// Initialize Sentry before importing other components
if (__DEV__ === false && process.env.EXPO_PUBLIC_SENTRY_DSN) {
  Sentry.init({
    dsn: process.env.EXPO_PUBLIC_SENTRY_DSN,
    environment: __DEV__ ? 'development' : 'production',
    beforeSend(event) {
      // Filter out network errors and common React Native false positives
      if (event.exception) {
        const error = event.exception.values[0];
        if (error && (
          error.value?.includes('Network request failed') ||
          error.value?.includes('Request failed with status code') ||
          error.type === 'NetworkError'
        )) {
          return null; // Don't send network errors to Sentry
        }
      }
      return event;
    },
  });
}

import RootNavigator from './navigation/RootNavigator';
import { useAuthStore } from './store/authStore';
import { useMessageStore } from './store/messageStore';
import ErrorBoundary from './components/common/ErrorBoundary';
import ConnectionStatus from './components/common/ConnectionStatus';

function App() {
  const { loadStoredAuth } = useAuthStore();
  const { hydrate: hydrateMessageStore } = useMessageStore();

  useEffect(() => {
    // Rehydrate auth state from secure storage on app launch
    loadStoredAuth();

    // Rehydrate message unread counts from AsyncStorage
    hydrateMessageStore();
  }, []);

  return (
    <ErrorBoundary>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <SafeAreaProvider>
          <StatusBar style="auto" />
          <ConnectionStatus />
          <RootNavigator />
          <FlashMessage position="top" />
        </SafeAreaProvider>
      </GestureHandlerRootView>
    </ErrorBoundary>
  );
}

// Export with Sentry wrapper in production
export default __DEV__ ? App : Sentry.wrap(App);
