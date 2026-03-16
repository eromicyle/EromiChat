/**
 * LoginScreen.js (UPDATED)
 *
 * CHANGES:
 *  1. Added "Forgot Password?" link below the password field
 *  2. Added inline error display (was previously only shown as flash toast)
 *  3. Improved accessibility: returnKeyType, textContentType hints for iOS autofill
 */

import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ScrollView, KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons }     from '@expo/vector-icons';
import { useAuthStore } from '../../store/authStore';
import { COLORS, FONTS, SPACING, RADIUS } from '../../constants';

export default function LoginScreen({ navigation }) {
  const { login, isLoading } = useAuthStore();

  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError]       = useState('');

  const handleLogin = async () => {
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter your email and password.');
      return;
    }
    const result = await login({ email: email.trim().toLowerCase(), password });
    if (!result.success) {
      setError(result.message || 'Login failed. Please try again.');
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
        >
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.logo}>EromiChat</Text>
            <Text style={styles.subtitle}>COMSATS University Student Hub</Text>
          </View>

          {/* Form */}
          <View style={styles.form}>

            {/* Inline error banner */}
            {error ? (
              <View style={styles.errorBanner}>
                <Ionicons name="warning-outline" size={16} color={COLORS.error} />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <Text style={styles.label}>University Email</Text>
            <TextInput
              style={styles.input}
              placeholder="you@comsats.edu.pk"
              placeholderTextColor={COLORS.textMuted}
              value={email}
              onChangeText={(v) => { setEmail(v); setError(''); }}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              textContentType="emailAddress"
              returnKeyType="next"
            />

            <View style={styles.passwordHeader}>
              <Text style={styles.label}>Password</Text>
              {/* ✅ NEW: Forgot Password link */}
              <TouchableOpacity onPress={() => navigation.navigate('ForgotPassword')}>
                <Text style={styles.forgotLink}>Forgot Password?</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.passwordRow}>
              <TextInput
                style={[styles.input, { flex: 1, marginBottom: 0 }]}
                placeholder="Enter your password"
                placeholderTextColor={COLORS.textMuted}
                value={password}
                onChangeText={(v) => { setPassword(v); setError(''); }}
                secureTextEntry={!showPass}
                autoCapitalize="none"
                textContentType="password"
                returnKeyType="done"
                onSubmitEditing={handleLogin}
              />
              <TouchableOpacity style={styles.eyeBtn} onPress={() => setShowPass(!showPass)}>
                <Ionicons
                  name={showPass ? 'eye-off-outline' : 'eye-outline'}
                  size={20}
                  color={COLORS.textSecondary}
                />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={[styles.btn, isLoading && styles.btnDisabled]}
              onPress={handleLogin}
              disabled={isLoading}
            >
              <Text style={styles.btnText}>{isLoading ? 'Signing in…' : 'Sign In'}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.linkBtn}
              onPress={() => navigation.navigate('Register')}
            >
              <Text style={styles.linkText}>
                Don't have an account?{' '}
                <Text style={styles.linkAccent}>Register</Text>
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe:      { flex: 1, backgroundColor: COLORS.background },
  container: { flexGrow: 1, padding: SPACING.lg, justifyContent: 'center' },
  header:    { alignItems: 'center', marginBottom: SPACING.xxl },
  logo: {
    fontSize:   FONTS.sizes.xxxl,
    fontWeight: FONTS.weights.bold,
    color:      COLORS.primary,
  },
  subtitle: {
    fontSize:  FONTS.sizes.sm,
    color:     COLORS.textSecondary,
    marginTop: SPACING.xs,
  },
  form: {
    backgroundColor: COLORS.surface,
    borderRadius:    RADIUS.lg,
    padding:         SPACING.lg,
  },
  errorBanner: {
    flexDirection:   'row',
    alignItems:      'center',
    gap:             6,
    backgroundColor: 'rgba(248,113,113,0.12)',
    borderWidth:     1,
    borderColor:     'rgba(248,113,113,0.3)',
    borderRadius:    RADIUS.sm,
    padding:         SPACING.sm,
    marginBottom:    SPACING.md,
  },
  errorText: {
    color:     COLORS.error,
    fontSize:  FONTS.sizes.sm,
    flex:      1,
  },
  passwordHeader: {
    flexDirection:  'row',
    justifyContent: 'space-between',
    alignItems:     'center',
    marginTop:      SPACING.sm,
    marginBottom:   SPACING.xs,
  },
  label: {
    fontSize:   FONTS.sizes.sm,
    fontWeight: FONTS.weights.medium,
    color:      COLORS.textSecondary,
  },
  forgotLink: {
    fontSize:   FONTS.sizes.sm,
    color:      COLORS.primary,
    fontWeight: FONTS.weights.medium,
  },
  input: {
    borderWidth:      1,
    borderColor:      COLORS.border,
    borderRadius:     RADIUS.md,
    padding:          SPACING.md,
    fontSize:         FONTS.sizes.md,
    color:            COLORS.text,
    backgroundColor:  COLORS.background,
    marginBottom:     SPACING.sm,
  },
  passwordRow: {
    flexDirection:  'row',
    alignItems:     'center',
    marginBottom:   SPACING.sm,
    gap:            SPACING.sm,
  },
  eyeBtn:  { padding: SPACING.sm },
  btn: {
    backgroundColor: COLORS.primary,
    borderRadius:    RADIUS.md,
    padding:         SPACING.md,
    alignItems:      'center',
    marginTop:       SPACING.md,
  },
  btnDisabled: { opacity: 0.6 },
  btnText: {
    color:      COLORS.white,
    fontSize:   FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold,
  },
  linkBtn:    { alignItems: 'center', marginTop: SPACING.lg },
  linkText:   { fontSize: FONTS.sizes.sm, color: COLORS.textSecondary },
  linkAccent: { color: COLORS.primary, fontWeight: FONTS.weights.semibold },
});
