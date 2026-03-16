/**
 * ResetPasswordScreen.js
 *
 * New screen — user lands here from the email reset link.
 * Accepts token (from deep link params) + new password.
 *
 * Deep link setup (add to app.json / linking config):
 *   eromichat://reset-password/:token
 *   https://eromichat.app/reset-password/:token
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

export default function ResetPasswordScreen({ route, navigation }) {
  // token comes from deep link: eromichat://reset-password/SOME-UUID
  const token = route?.params?.token ?? '';

  const [password, setPassword]         = useState('');
  const [confirm, setConfirm]           = useState('');
  const [showPass, setShowPass]         = useState(false);
  const [loading, setLoading]           = useState(false);
  const [success, setSuccess]           = useState(false);
  const [errors, setErrors]             = useState({});

  const validate = () => {
    const e = {};
    if (!token) e.token = 'Reset token is missing. Please use the link from your email.';
    if (password.length < 8) e.password = 'Password must be at least 8 characters.';
    if (!/[A-Z]/.test(password)) e.password = 'Password must contain at least one uppercase letter.';
    if (!/[0-9]/.test(password)) e.password = 'Password must contain at least one number.';
    if (password !== confirm) e.confirm = 'Passwords do not match.';
    return e;
  };

  const handleSubmit = async () => {
    const e = validate();
    if (Object.keys(e).length > 0) {
      setErrors(e);
      return;
    }
    setErrors({});
    setLoading(true);
    try {
      await api.post('/auth/reset-password', { token, newPassword: password });
      setSuccess(true);
    } catch (err) {
      const msg = err.response?.data?.message ?? 'Reset failed. The link may have expired.';
      setErrors({ general: msg });
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <View style={styles.center}>
        <Ionicons name="checkmark-circle-outline" size={64} color="#22c55e" />
        <Text style={styles.successTitle}>Password Updated!</Text>
        <Text style={styles.successBody}>
          Your password has been changed successfully. All existing sessions have been logged out.
        </Text>
        <TouchableOpacity
          style={styles.loginBtn}
          onPress={() => navigation.replace('Login')}
        >
          <Text style={styles.loginBtnText}>Go to Login</Text>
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
        <Text style={styles.title}>Reset Password</Text>
        <Text style={styles.subtitle}>Choose a strong new password for your account.</Text>

        {errors.token ? (
          <View style={styles.errorBanner}>
            <Ionicons name="warning-outline" size={18} color="#ef4444" />
            <Text style={styles.errorBannerText}>{errors.token}</Text>
          </View>
        ) : null}

        {errors.general ? (
          <View style={styles.errorBanner}>
            <Ionicons name="warning-outline" size={18} color="#ef4444" />
            <Text style={styles.errorBannerText}>{errors.general}</Text>
          </View>
        ) : null}

        {/* New Password */}
        <View style={styles.fieldGroup}>
          <Text style={styles.label}>New Password</Text>
          <View style={styles.passwordRow}>
            <TextInput
              style={[styles.input, styles.passwordInput, errors.password && styles.inputError]}
              placeholder="Min 8 chars, 1 uppercase, 1 number"
              placeholderTextColor={COLORS.textTertiary}
              value={password}
              onChangeText={(v) => { setPassword(v); setErrors((e) => ({ ...e, password: undefined })); }}
              secureTextEntry={!showPass}
              autoCapitalize="none"
            />
            <TouchableOpacity style={styles.eyeBtn} onPress={() => setShowPass((s) => !s)}>
              <Ionicons name={showPass ? 'eye-off-outline' : 'eye-outline'} size={20} color={COLORS.textSecondary} />
            </TouchableOpacity>
          </View>
          {errors.password ? <Text style={styles.errorText}>{errors.password}</Text> : null}
        </View>

        {/* Confirm Password */}
        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Confirm New Password</Text>
          <TextInput
            style={[styles.input, errors.confirm && styles.inputError]}
            placeholder="Re-enter your new password"
            placeholderTextColor={COLORS.textTertiary}
            value={confirm}
            onChangeText={(v) => { setConfirm(v); setErrors((e) => ({ ...e, confirm: undefined })); }}
            secureTextEntry={!showPass}
            autoCapitalize="none"
          />
          {errors.confirm ? <Text style={styles.errorText}>{errors.confirm}</Text> : null}
        </View>

        <TouchableOpacity
          style={[styles.submitBtn, loading && styles.submitBtnDisabled]}
          onPress={handleSubmit}
          disabled={loading}
        >
          {loading
            ? <ActivityIndicator color={COLORS.white} />
            : <Text style={styles.submitBtnText}>Reset Password</Text>
          }
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex:              { flex: 1, backgroundColor: COLORS.background },
  container:         { flexGrow: 1, padding: SPACING.lg, paddingTop: SPACING.xl },
  center:            { flex: 1, alignItems: 'center', justifyContent: 'center', padding: SPACING.lg },
  title:             { fontSize: FONTS.sizes.xxl, fontWeight: '700', color: COLORS.text, marginBottom: SPACING.sm },
  subtitle:          { fontSize: FONTS.sizes.md, color: COLORS.textSecondary, lineHeight: 22, marginBottom: SPACING.xl },
  errorBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#fef2f2', borderRadius: RADIUS.sm,
    padding: SPACING.sm, marginBottom: SPACING.md,
    borderWidth: 1, borderColor: '#fecaca',
  },
  errorBannerText:   { color: '#ef4444', fontSize: FONTS.sizes.sm, flex: 1 },
  fieldGroup:        { marginBottom: SPACING.lg },
  label:             { fontSize: FONTS.sizes.sm, fontWeight: '600', color: COLORS.text, marginBottom: SPACING.xs },
  passwordRow:       { flexDirection: 'row', alignItems: 'center' },
  passwordInput:     { flex: 1 },
  eyeBtn:            { position: 'absolute', right: SPACING.sm },
  input: {
    borderWidth: 1, borderColor: COLORS.border, borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm + 2,
    fontSize: FONTS.sizes.md, color: COLORS.text, backgroundColor: COLORS.surface,
  },
  inputError:        { borderColor: '#ef4444' },
  errorText:         { color: '#ef4444', fontSize: FONTS.sizes.sm, marginTop: SPACING.xs },
  submitBtn: {
    backgroundColor: COLORS.primary, borderRadius: RADIUS.md,
    paddingVertical: SPACING.md, alignItems: 'center',
  },
  submitBtnDisabled: { opacity: 0.6 },
  submitBtnText:     { color: COLORS.white, fontSize: FONTS.sizes.md, fontWeight: '700' },
  successTitle:      { fontSize: FONTS.sizes.xl, fontWeight: '700', color: COLORS.text, marginTop: SPACING.lg, marginBottom: SPACING.sm },
  successBody:       { fontSize: FONTS.sizes.md, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 22, marginBottom: SPACING.xl },
  loginBtn: {
    backgroundColor: COLORS.primary, borderRadius: RADIUS.md,
    paddingVertical: SPACING.md, paddingHorizontal: SPACING.xl,
  },
  loginBtnText:      { color: COLORS.white, fontSize: FONTS.sizes.md, fontWeight: '700' },
});
