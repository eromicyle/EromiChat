import React from 'react';
import { View, Text, TextInput, StyleSheet } from 'react-native';
import { COLORS, FONTS, SPACING, RADIUS } from '../../constants';

/**
 * Usage:
 *   <Input label="Email" value={email} onChangeText={setEmail} error={errors.email} />
 */
export default function Input({
  label,
  error,
  hint,
  style,
  inputStyle,
  ...props
}) {
  return (
    <View style={[styles.container, style]}>
      {label && <Text style={styles.label}>{label}</Text>}
      <TextInput
        style={[
          styles.input,
          error && styles.inputError,
          inputStyle,
        ]}
        placeholderTextColor={COLORS.textTertiary}
        {...props}
      />
      {error && <Text style={styles.error}>{error}</Text>}
      {hint && !error && <Text style={styles.hint}>{hint}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: SPACING.md,
  },
  label: {
    fontSize:     FONTS.sizes.sm,
    fontWeight:   FONTS.weights.medium,
    color:        COLORS.textSecondary,
    marginBottom: SPACING.xs,
  },
  input: {
    borderWidth:     1,
    borderColor:     COLORS.border,
    borderRadius:    RADIUS.md,
    padding:         SPACING.md,
    fontSize:        FONTS.sizes.md,
    color:           COLORS.text,
    backgroundColor: COLORS.surface,
  },
  inputError: {
    borderColor: COLORS.error,
  },
  error: {
    fontSize:   FONTS.sizes.xs,
    color:      COLORS.error,
    marginTop:  SPACING.xs,
  },
  hint: {
    fontSize:   FONTS.sizes.xs,
    color:      COLORS.textTertiary,
    marginTop:  SPACING.xs,
  },
});
