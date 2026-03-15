import React from 'react';
import { TouchableOpacity, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { COLORS, FONTS, SPACING, RADIUS } from '../../constants';

/**
 * Usage:
 *   <Button label="Submit" onPress={fn} />
 *   <Button label="Delete" variant="danger" onPress={fn} />
 *   <Button label="Cancel" variant="outline" onPress={fn} />
 *   <Button label="Loading" loading />
 */
export default function Button({
  label,
  onPress,
  variant = 'primary',  // 'primary' | 'outline' | 'danger' | 'ghost'
  loading = false,
  disabled = false,
  style,
}) {
  const isDisabled = disabled || loading;

  return (
    <TouchableOpacity
      style={[
        styles.base,
        styles[variant],
        isDisabled && styles.disabled,
        style,
      ]}
      onPress={onPress}
      disabled={isDisabled}
      activeOpacity={0.75}
    >
      {loading ? (
        <ActivityIndicator
          color={variant === 'outline' || variant === 'ghost' ? COLORS.primary : COLORS.white}
          size="small"
        />
      ) : (
        <Text style={[styles.label, styles[`label_${variant}`]]}>{label}</Text>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius:    RADIUS.md,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    alignItems:      'center',
    justifyContent:  'center',
    minHeight:       48,
  },
  primary: {
    backgroundColor: COLORS.primary,
  },
  outline: {
    backgroundColor: COLORS.transparent,
    borderWidth:     1.5,
    borderColor:     COLORS.primary,
  },
  danger: {
    backgroundColor: COLORS.error,
  },
  ghost: {
    backgroundColor: COLORS.transparent,
  },
  disabled: {
    opacity: 0.5,
  },
  label: {
    fontSize:   FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold,
  },
  label_primary: { color: COLORS.white },
  label_outline: { color: COLORS.primary },
  label_danger:  { color: COLORS.white },
  label_ghost:   { color: COLORS.primary },
});
