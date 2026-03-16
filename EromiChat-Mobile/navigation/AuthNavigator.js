/**
 * AuthNavigator.js (UPDATED)
 *
 * CHANGES:
 *  - Added ForgotPasswordScreen
 *  - Added ResetPasswordScreen (receives token via deep link param)
 *  - Added linking config so reset-password deep links route correctly
 *    both from email (universal link) and app scheme (eromichat://)
 */

import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import LoginScreen          from '../screens/auth/LoginScreen';
import RegisterScreen       from '../screens/auth/RegisterScreen';
import VerifyEmailScreen    from '../screens/auth/VerifyEmailScreen';
import ForgotPasswordScreen from '../screens/auth/ForgotPasswordScreen';
import ResetPasswordScreen  from '../screens/auth/ResetPasswordScreen';

const Stack = createNativeStackNavigator();

// Deep link mapping — used by RootNavigator's NavigationContainer
export const authLinkingConfig = {
  screens: {
    // eromichat://reset-password/TOKEN  or
    // https://eromichat.app/reset-password/TOKEN
    ResetPassword: 'reset-password/:token',
  },
};

export default function AuthNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation:   'slide_from_right',
      }}
    >
      <Stack.Screen name="Login"          component={LoginScreen} />
      <Stack.Screen name="Register"       component={RegisterScreen} />
      <Stack.Screen name="VerifyEmail"    component={VerifyEmailScreen} />
      <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
      <Stack.Screen
        name="ResetPassword"
        component={ResetPasswordScreen}
        options={{ gestureEnabled: false }} // prevent swipe-back mid-reset
      />
    </Stack.Navigator>
  );
}
