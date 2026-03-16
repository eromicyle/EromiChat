import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, SPACING } from '../../constants';

/**
 * Usage:
 *   <EmptyState icon="chatbubble-outline" title="No posts yet" subtitle="Be the first to post!" />
 */
export default function EmptyState({ icon, title, subtitle }) {
  return (
    <View style={styles.container}>
      <Ionicons name={icon || 'alert-circle-outline'} size={52} color={COLORS.textTertiary} />
      <Text style={styles.title}>{title}</Text>
      {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex:           1,
    alignItems:     'center',
    justifyContent: 'center',
    paddingTop:     80,
    paddingHorizontal: SPACING.xl,
    gap:            SPACING.sm,
  },
  title: {
    fontSize:   FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold,
    color:      COLORS.textSecondary,
    textAlign:  'center',
  },
  subtitle: {
    fontSize:  FONTS.sizes.sm,
    color:     COLORS.textTertiary,
    textAlign: 'center',
    lineHeight: 20,
  },
});
