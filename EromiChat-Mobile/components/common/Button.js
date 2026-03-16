/**
 * Button.js — Reusable styled TouchableOpacity
 *
 * Usage:
 *   <Button label="Sign In" onPress={handleLogin} loading={isLoading} />
 *   <Button label="Delete" variant="danger" onPress={handleDelete} />
 *   <Button label="Cancel" variant="ghost" onPress={navigation.goBack} />
 */

import React from 'react';
import {
  TouchableOpacity, Text, ActivityIndicator, StyleSheet, View,
} from 'react-native';
import { COLORS, FONTS, SPACING, RADIUS } from '../../constants';

export default function Button({
  label,
  onPress,
  loading   = false,
  disabled  = false,
  variant   = 'primary',   // 'primary' | 'ghost' | 'danger' | 'success'
  size      = 'md',        // 'sm' | 'md' | 'lg'
  fullWidth = true,
  style,
  icon,
}) {
  const isDisabled = disabled || loading;

  return (
    <TouchableOpacity
      style={[
        styles.base,
        styles[variant],
        styles[`size_${size}`],
        isDisabled  && styles.disabled,
        !fullWidth  && styles.inline,
        style,
      ]}
      onPress={onPress}
      disabled={isDisabled}
      activeOpacity={0.8}
    >
      {loading ? (
        <ActivityIndicator
          color={variant === 'ghost' ? COLORS.primary : COLORS.white}
          size="small"
        />
      ) : (
        <View style={styles.inner}>
          {icon ? <View style={styles.iconWrap}>{icon}</View> : null}
          <Text style={[styles.label, styles[`label_${variant}`], styles[`labelSize_${size}`]]}>
            {label}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius:   RADIUS.md,
    alignItems:     'center',
    justifyContent: 'center',
    borderWidth:    1,
    borderColor:    'transparent',
  },
  inner:   { flexDirection: 'row', alignItems: 'center', gap: 6 },
  iconWrap: {},

  // Variants
  primary: { backgroundColor: COLORS.primary,  borderColor: COLORS.primary },
  ghost:   { backgroundColor: 'transparent',   borderColor: COLORS.border },
  danger:  { backgroundColor: COLORS.error,    borderColor: COLORS.error },
  success: { backgroundColor: COLORS.success,  borderColor: COLORS.success },

  // Sizes
  size_sm: { paddingVertical: SPACING.xs,  paddingHorizontal: SPACING.md },
  size_md: { paddingVertical: SPACING.sm + 4, paddingHorizontal: SPACING.lg, minHeight: 48 },
  size_lg: { paddingVertical: SPACING.md,  paddingHorizontal: SPACING.xl,  minHeight: 56 },

  disabled: { opacity: 0.5 },
  inline:   { alignSelf: 'flex-start' },

  // Label styles
  label:          { fontWeight: FONTS.weights.semibold },
  label_primary:  { color: COLORS.white },
  label_ghost:    { color: COLORS.primary },
  label_danger:   { color: COLORS.white },
  label_success:  { color: COLORS.white },

  labelSize_sm: { fontSize: FONTS.sizes.sm },
  labelSize_md: { fontSize: FONTS.sizes.md },
  labelSize_lg: { fontSize: FONTS.sizes.lg },
});
