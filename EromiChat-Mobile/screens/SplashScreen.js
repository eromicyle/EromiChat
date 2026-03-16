import React from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { COLORS, FONTS } from '../constants';

export default function SplashScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.logo}>EromiChat</Text>
      <Text style={styles.tagline}>COMSATS Student Hub</Text>
      <ActivityIndicator color={COLORS.white} size="large" style={styles.loader} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.primary,
    alignItems:      'center',
    justifyContent:  'center',
  },
  logo: {
    fontSize:   FONTS.sizes.xxxl,
    fontWeight: FONTS.weights.bold,
    color:      COLORS.white,
  },
  tagline: {
    fontSize:   FONTS.sizes.md,
    color:      'rgba(255,255,255,0.8)',
    marginTop:  8,
  },
  loader: {
    marginTop: 48,
  },
});
