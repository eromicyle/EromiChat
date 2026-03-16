import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ScrollView, KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '../../store/authStore';
import { COLORS, FONTS, SPACING, RADIUS, APP_CONFIG } from '../../constants';

export default function RegisterScreen({ navigation }) {
  const { register, isLoading } = useAuthStore();
  const [form, setForm] = useState({ email: '', username: '', password: '' });
  const [showPass, setShowPass] = useState(false);

  const update = (key, val) => setForm((f) => ({ ...f, [key]: val }));

  const handleRegister = async () => {
    const { email, username, password } = form;
    if (!email || !username || !password) return;

    const result = await register({
      email:    email.trim().toLowerCase(),
      username: username.trim().toLowerCase(),
      password,
    });

    if (result.success) {
      navigation.navigate('VerifyEmail', { email: form.email });
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <Text style={styles.logo}>Create Account</Text>
            <Text style={styles.subtitle}>Join EromiChat with your COMSATS email</Text>
          </View>

          <View style={styles.form}>
            <Text style={styles.label}>University Email</Text>
            <TextInput
              style={styles.input}
              placeholder={`you@${APP_CONFIG.allowedEmailDomain}`}
              placeholderTextColor={COLORS.textTertiary}
              value={form.email}
              onChangeText={(v) => update('email', v)}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />

            <Text style={styles.label}>Username</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. anonymous_student"
              placeholderTextColor={COLORS.textTertiary}
              value={form.username}
              onChangeText={(v) => update('username', v)}
              autoCapitalize="none"
              autoCorrect={false}
            />
            <Text style={styles.hint}>3–30 characters. Letters, numbers, underscores only.</Text>

            <Text style={styles.label}>Password</Text>
            <View style={styles.passwordRow}>
              <TextInput
                style={[styles.input, { flex: 1, marginBottom: 0 }]}
                placeholder="Min 8 chars, 1 uppercase, 1 number"
                placeholderTextColor={COLORS.textTertiary}
                value={form.password}
                onChangeText={(v) => update('password', v)}
                secureTextEntry={!showPass}
                autoCapitalize="none"
              />
              <TouchableOpacity style={styles.eyeBtn} onPress={() => setShowPass(!showPass)}>
                <Text style={styles.eyeText}>{showPass ? 'Hide' : 'Show'}</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={[styles.btn, isLoading && styles.btnDisabled]}
              onPress={handleRegister}
              disabled={isLoading}
            >
              <Text style={styles.btnText}>{isLoading ? 'Creating account...' : 'Create Account'}</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.linkBtn} onPress={() => navigation.navigate('Login')}>
              <Text style={styles.linkText}>
                Already have an account? <Text style={styles.linkAccent}>Sign In</Text>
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
  header:    { alignItems: 'center', marginBottom: SPACING.xl },
  logo: {
    fontSize:   FONTS.sizes.xxl,
    fontWeight: FONTS.weights.bold,
    color:      COLORS.primary,
  },
  subtitle: { fontSize: FONTS.sizes.sm, color: COLORS.textSecondary, marginTop: SPACING.xs },
  form:     { backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, padding: SPACING.lg },
  label: {
    fontSize:     FONTS.sizes.sm,
    fontWeight:   FONTS.weights.medium,
    color:        COLORS.textSecondary,
    marginBottom: SPACING.xs,
    marginTop:    SPACING.sm,
  },
  hint: {
    fontSize:    FONTS.sizes.xs,
    color:       COLORS.textTertiary,
    marginTop:   -SPACING.xs,
    marginBottom: SPACING.xs,
  },
  input: {
    borderWidth:     1,
    borderColor:     COLORS.border,
    borderRadius:    RADIUS.md,
    padding:         SPACING.md,
    fontSize:        FONTS.sizes.md,
    color:           COLORS.text,
    backgroundColor: COLORS.background,
    marginBottom:    SPACING.sm,
  },
  passwordRow: {
    flexDirection: 'row',
    alignItems:    'center',
    marginBottom:  SPACING.sm,
    gap:           SPACING.sm,
  },
  eyeBtn:  { padding: SPACING.sm },
  eyeText: { color: COLORS.primary, fontSize: FONTS.sizes.sm, fontWeight: FONTS.weights.medium },
  btn: {
    backgroundColor: COLORS.primary,
    borderRadius:    RADIUS.md,
    padding:         SPACING.md,
    alignItems:      'center',
    marginTop:       SPACING.md,
  },
  btnDisabled: { opacity: 0.6 },
  btnText:     { color: COLORS.white, fontSize: FONTS.sizes.md, fontWeight: FONTS.weights.semibold },
  linkBtn:     { alignItems: 'center', marginTop: SPACING.lg },
  linkText:    { fontSize: FONTS.sizes.sm, color: COLORS.textSecondary },
  linkAccent:  { color: COLORS.primary, fontWeight: FONTS.weights.semibold },
});
