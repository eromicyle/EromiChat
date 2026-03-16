/**
 * Input.js — Reusable styled TextInput
 *
 * Usage:
 *   <Input label="Email" value={email} onChangeText={setEmail} error={errors.email} />
 */

import React           from 'react';
import { View, Text, TextInput, StyleSheet } from 'react-native';
import { COLORS, FONTS, SPACING, RADIUS }    from '../../constants';

export default function Input({
  label,
  value,
  onChangeText,
  placeholder,
  error,
  secureTextEntry,
  keyboardType,
  autoCapitalize  = 'none',
  autoCorrect     = false,
  multiline       = false,
  maxLength,
  style,
  inputStyle,
  editable        = true,
  returnKeyType,
  onSubmitEditing,
}) {
  return (
    <View style={[styles.wrapper, style]}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <TextInput
        style={[
          styles.input,
          multiline   && styles.multiline,
          error       && styles.inputError,
          !editable   && styles.inputDisabled,
          inputStyle,
        ]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={COLORS.textTertiary}
        secureTextEntry={secureTextEntry}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        autoCorrect={autoCorrect}
        multiline={multiline}
        maxLength={maxLength}
        editable={editable}
        returnKeyType={returnKeyType}
        onSubmitEditing={onSubmitEditing}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper:       { marginBottom: SPACING.sm },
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
  multiline:     { minHeight: 80, textAlignVertical: 'top' },
  inputError:    { borderColor: COLORS.error },
  inputDisabled: { opacity: 0.5 },
  error: {
    fontSize:  FONTS.sizes.xs,
    color:     COLORS.error,
    marginTop: SPACING.xs,
  },
});
