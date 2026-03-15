import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ScrollView, KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '../../store/authStore';
import { COLORS, FONTS, SPACING, RADIUS } from '../../constants';

export default function LoginScreen({ navigation }) {
  const { login, isLoading } = useAuthStore();
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);

  const handleLogin = async () => {
    if (!email || !password) return;
    await login({ email: email.trim().toLowerCase(), password });
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.logo}>EromiChat</Text>
            <Text style={styles.subtitle}>COMSATS University Student Hub</Text>
          </View>

          {/* Form */}
          <View style={styles.form}>
            <Text style={styles.label}>University Email</Text>
            <TextInput
              style={styles.input}
              placeholder="you@comsats.edu.pk"
              placeholderTextColor={COLORS.textTertiary}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />

            <Text style={styles.label}>Password</Text>
            <View style={styles.passwordRow}>
              <TextInput
                style={[styles.input, { flex: 1, marginBottom: 0 }]}
                placeholder="Enter your password"
                placeholderTextColor={COLORS.textTertiary}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPass}
                autoCapitalize="none"
              />
              <TouchableOpacity style={styles.eyeBtn} onPress={() => setShowPass(!showPass)}>
                <Text style={styles.eyeText}>{showPass ? 'Hide' : 'Show'}</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={[styles.btn, isLoading && styles.btnDisabled]}
              onPress={handleLogin}
              disabled={isLoading}
            >
              <Text style={styles.btnText}>{isLoading ? 'Signing in...' : 'Sign In'}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.linkBtn}
              onPress={() => navigation.navigate('Register')}
            >
              <Text style={styles.linkText}>
                Don't have an account? <Text style={styles.linkAccent}>Register</Text>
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
    fontSize:   FONTS.sizes.sm,
    color:      COLORS.textSecondary,
    marginTop:  SPACING.xs,
  },
  form:  { backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, padding: SPACING.lg },
  label: {
    fontSize:     FONTS.sizes.sm,
    fontWeight:   FONTS.weights.medium,
    color:        COLORS.textSecondary,
    marginBottom: SPACING.xs,
    marginTop:    SPACING.sm,
  },
  input: {
    borderWidth:   1,
    borderColor:   COLORS.border,
    borderRadius:  RADIUS.md,
    padding:       SPACING.md,
    fontSize:      FONTS.sizes.md,
    color:         COLORS.text,
    backgroundColor: COLORS.background,
    marginBottom:  SPACING.sm,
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
  btnText: {
    color:      COLORS.white,
    fontSize:   FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold,
  },
  linkBtn:  { alignItems: 'center', marginTop: SPACING.lg },
  linkText: { fontSize: FONTS.sizes.sm, color: COLORS.textSecondary },
  linkAccent: { color: COLORS.primary, fontWeight: FONTS.weights.semibold },
});
