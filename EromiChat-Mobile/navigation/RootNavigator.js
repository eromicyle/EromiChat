/**
 * RootNavigator.js (UPDATED)
 *
 * CHANGES:
 *  - Wired deep link config into NavigationContainer so reset-password
 *    links open the correct screen whether the user is logged in or not.
 *  - Added linking.prefixes for both custom scheme and universal link.
 */

import React    from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { useAuthStore }        from '../store/authStore';
import AuthNavigator, { authLinkingConfig } from './AuthNavigator';
import AppNavigator            from './AppNavigator';
import SplashScreen            from '../screens/SplashScreen';

// ── Deep link configuration ──────────────────────────────────────────────────
const linking = {
  prefixes: [
    'eromichat://',                   // custom scheme (iOS + Android)
    'https://eromichat.app',          // universal link (update to your real domain)
    'exp+eromichat://',               // Expo Go during dev
  ],
  config: {
    screens: {
      // Auth screens reachable via deep link even when not logged in
      ...authLinkingConfig.screens,
    },
  },
};

export default function RootNavigator() {
  const { isAuthenticated, isLoading } = useAuthStore();

  if (isLoading) return <SplashScreen />;

  return (
    <NavigationContainer linking={linking}>
      {isAuthenticated ? <AppNavigator /> : <AuthNavigator />}
    </NavigationContainer>
  );
}
