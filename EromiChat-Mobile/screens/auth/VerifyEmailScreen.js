import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, SPACING, RADIUS } from '../../constants';

export default function VerifyEmailScreen({ navigation, route }) {
  const email = route.params?.email || 'your email';

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <View style={styles.iconWrap}>
          <Ionicons name="mail-outline" size={64} color={COLORS.primary} />
        </View>

        <Text style={styles.title}>Check your email</Text>
        <Text style={styles.body}>
          We sent a verification link to{'\n'}
          <Text style={styles.email}>{email}</Text>
        </Text>
        <Text style={styles.hint}>
          Click the link in the email to verify your account. The link expires in 24 hours.
        </Text>

        <TouchableOpacity
          style={styles.btn}
          onPress={() => navigation.navigate('Login')}
        >
          <Text style={styles.btnText}>Go to Login</Text>
        </TouchableOpacity>

        <Text style={styles.spamNote}>
          Can't find the email? Check your spam folder.
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe:      { flex: 1, backgroundColor: COLORS.background },
  container: {
    flex:           1,
    alignItems:     'center',
    justifyContent: 'center',
    padding:        SPACING.xl,
  },
  iconWrap: {
    backgroundColor: COLORS.primaryLight,
    borderRadius:    RADIUS.full,
    padding:         SPACING.lg,
    marginBottom:    SPACING.xl,
  },
  title: {
    fontSize:     FONTS.sizes.xxl,
    fontWeight:   FONTS.weights.bold,
    color:        COLORS.text,
    marginBottom: SPACING.md,
    textAlign:    'center',
  },
  body: {
    fontSize:     FONTS.sizes.md,
    color:        COLORS.textSecondary,
    textAlign:    'center',
    lineHeight:   24,
    marginBottom: SPACING.md,
  },
  email: {
    color:      COLORS.primary,
    fontWeight: FONTS.weights.semibold,
  },
  hint: {
    fontSize:     FONTS.sizes.sm,
    color:        COLORS.textTertiary,
    textAlign:    'center',
    lineHeight:   20,
    marginBottom: SPACING.xl,
  },
  btn: {
    backgroundColor: COLORS.primary,
    borderRadius:    RADIUS.md,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.xl,
    width:           '100%',
    alignItems:      'center',
  },
  btnText:   { color: COLORS.white, fontSize: FONTS.sizes.md, fontWeight: FONTS.weights.semibold },
  spamNote:  { fontSize: FONTS.sizes.xs, color: COLORS.textTertiary, marginTop: SPACING.md },
});
