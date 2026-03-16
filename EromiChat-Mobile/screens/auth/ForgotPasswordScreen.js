/**
 * ForgotPasswordScreen.js
 *
 * New screen — allows a user to request a password reset email.
 * Intentionally vague success message to match the backend's
 * anti-enumeration response.
 */

import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, KeyboardAvoidingView, Platform,
  ActivityIndicator, ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import api from '../../services/api';
import { COLORS, FONTS, SPACING, RADIUS } from '../../constants';

export default function ForgotPasswordScreen({ navigation }) {
  const [email, setEmail]       = useState('');
  const [loading, setLoading]   = useState(false);
  const [sent, setSent]         = useState(false);
  const [error, setError]       = useState('');

  const handleSubmit = async () => {
    setError('');
    if (!email.trim()) {
      setError('Please enter your COMSATS email address.');
      return;
    }
    setLoading(true);
    try {
      await api.post('/auth/forgot-password', { email: email.trim().toLowerCase() });
      setSent(true);
    } catch (e) {
      // Even on network error show a generic message — don't hint at what failed
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <View style={styles.center}>
        <Ionicons name="mail-outline" size={56} color={COLORS.primary} />
        <Text style={styles.sentTitle}>Check your inbox</Text>
        <Text style={styles.sentBody}>
          If your COMSATS email is registered, you'll receive a reset link shortly.
          The link expires in 1 hour.
        </Text>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation.navigate('Login')}
        >
          <Text style={styles.backBtnText}>Back to Login</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <TouchableOpacity style={styles.headerBack} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={22} color={COLORS.text} />
        </TouchableOpacity>

        <Text style={styles.title}>Forgot Password</Text>
        <Text style={styles.subtitle}>
          Enter your COMSATS university email and we'll send you a reset link.
        </Text>

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>University Email</Text>
          <TextInput
            style={[styles.input, error ? styles.inputError : null]}
            placeholder="yourname@comsats.edu.pk"
            placeholderTextColor={COLORS.textTertiary}
            value={email}
            onChangeText={(v) => { setEmail(v); setError(''); }}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />
          {error ? <Text style={styles.errorText}>{error}</Text> : null}
        </View>

        <TouchableOpacity
          style={[styles.submitBtn, loading && styles.submitBtnDisabled]}
          onPress={handleSubmit}
          disabled={loading}
        >
          {loading
            ? <ActivityIndicator color={COLORS.white} />
            : <Text style={styles.submitBtnText}>Send Reset Link</Text>
          }
        </TouchableOpacity>

        <TouchableOpacity onPress={() => navigation.navigate('Login')}>
          <Text style={styles.loginLink}>Remembered your password? Log in</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex:              { flex: 1, backgroundColor: COLORS.background },
  container:         { flexGrow: 1, padding: SPACING.lg, paddingTop: SPACING.xl },
  center:            { flex: 1, alignItems: 'center', justifyContent: 'center', padding: SPACING.lg },
  headerBack:        { marginBottom: SPACING.lg },
  title:             { fontSize: FONTS.sizes.xxl, fontWeight: '700', color: COLORS.text, marginBottom: SPACING.sm },
  subtitle:          { fontSize: FONTS.sizes.md, color: COLORS.textSecondary, lineHeight: 22, marginBottom: SPACING.xl },
  fieldGroup:        { marginBottom: SPACING.lg },
  label:             { fontSize: FONTS.sizes.sm, fontWeight: '600', color: COLORS.text, marginBottom: SPACING.xs },
  input: {
    borderWidth: 1, borderColor: COLORS.border, borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm + 2,
    fontSize: FONTS.sizes.md, color: COLORS.text, backgroundColor: COLORS.surface,
  },
  inputError:        { borderColor: COLORS.error ?? '#ef4444' },
  errorText:         { color: COLORS.error ?? '#ef4444', fontSize: FONTS.sizes.sm, marginTop: SPACING.xs },
  submitBtn: {
    backgroundColor: COLORS.primary, borderRadius: RADIUS.md,
    paddingVertical: SPACING.md, alignItems: 'center', marginBottom: SPACING.lg,
  },
  submitBtnDisabled: { opacity: 0.6 },
  submitBtnText:     { color: COLORS.white, fontSize: FONTS.sizes.md, fontWeight: '700' },
  loginLink:         { textAlign: 'center', color: COLORS.primary, fontSize: FONTS.sizes.sm },
  sentTitle:         { fontSize: FONTS.sizes.xl, fontWeight: '700', color: COLORS.text, marginTop: SPACING.lg, marginBottom: SPACING.sm },
  sentBody:          { fontSize: FONTS.sizes.md, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 22, marginBottom: SPACING.xl },
  backBtn: {
    backgroundColor: COLORS.primary, borderRadius: RADIUS.md,
    paddingVertical: SPACING.md, paddingHorizontal: SPACING.xl,
  },
  backBtnText:       { color: COLORS.white, fontSize: FONTS.sizes.md, fontWeight: '700' },
});
