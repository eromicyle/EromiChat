import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS, FONTS } from '../../constants';

const SIZE_MAP = {
  sm: { container: 28, font: FONTS.sizes.xs  },
  md: { container: 40, font: FONTS.sizes.md  },
  lg: { container: 56, font: FONTS.sizes.xl  },
  xl: { container: 80, font: FONTS.sizes.xxxl },
};

/**
 * Usage:
 *   <Avatar username="john_doe" size="md" />
 *   <Avatar username="anonymous" isAnon size="sm" />
 */
export default function Avatar({ username, isAnon = false, size = 'md', style }) {
  const { container, font } = SIZE_MAP[size] || SIZE_MAP.md;
  const letter = isAnon ? '?' : (username?.[0]?.toUpperCase() || '?');

  return (
    <View
      style={[
        styles.base,
        {
          width:           container,
          height:          container,
          borderRadius:    container / 2,
          backgroundColor: isAnon ? '#7C3AED20' : COLORS.primaryLight,
        },
        style,
      ]}
    >
      <Text style={[styles.letter, { fontSize: font, color: isAnon ? '#7C3AED' : COLORS.primary }]}>
        {letter}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems:     'center',
    justifyContent: 'center',
  },
  letter: {
    fontWeight: FONTS.weights.bold,
  },
});
