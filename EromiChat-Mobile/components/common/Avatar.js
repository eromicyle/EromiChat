/**
 * Avatar.js  (UPGRADED)
 *
 * CHANGE: Now accepts an optional `uri` prop for real profile photos.
 * Falls back to the existing initials/anonymous circle if no uri is set.
 * Used by ProfileScreen, EditProfileScreen, InboxScreen, PostCard, etc.
 *
 * Props:
 *   username  {string}  - used for initials fallback
 *   uri       {string}  - image URL (from user.avatar_url)
 *   isAnon    {bool}    - shows "?" with purple styling
 *   size      {string}  - 'sm' | 'md' | 'lg' | 'xl'
 *   style     {object}  - additional container styles
 */

import React, { useState } from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import { COLORS, FONTS } from '../../constants';

const SIZE_MAP = {
  sm: { container: 28, font: FONTS.sizes.xs   },
  md: { container: 40, font: FONTS.sizes.md   },
  lg: { container: 56, font: FONTS.sizes.xl   },
  xl: { container: 80, font: FONTS.sizes.xxxl },
};

export default function Avatar({ username, uri, isAnon = false, size = 'md', style }) {
  const { container, font } = SIZE_MAP[size] || SIZE_MAP.md;
  const letter = isAnon ? '?' : (username?.[0]?.toUpperCase() || '?');
  const [imgError, setImgError] = useState(false);

  const bg = isAnon ? '#7C3AED20' : COLORS.primaryLight;
  const fg = isAnon ? '#7C3AED'   : COLORS.primary;

  const containerStyle = [
    styles.base,
    { width: container, height: container, borderRadius: container / 2, backgroundColor: bg },
    style,
  ];

  // Show real image if we have a valid uri and it hasn't errored
  if (uri && !imgError) {
    return (
      <Image
        source={{ uri }}
        style={[containerStyle, styles.image]}
        onError={() => setImgError(true)}
      />
    );
  }

  return (
    <View style={containerStyle}>
      <Text style={[styles.letter, { fontSize: font, color: fg }]}>
        {letter}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems:     'center',
    justifyContent: 'center',
    overflow:       'hidden',
  },
  image: {
    resizeMode: 'cover',
  },
  letter: {
    fontWeight: FONTS.weights.bold,
  },
});
