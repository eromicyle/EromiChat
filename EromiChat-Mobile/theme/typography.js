import { Platform } from 'react-native';

export const fontFamily = {
  regular: Platform.select({ ios: 'SF Pro Text', android: 'Roboto', default: 'System' }),
  medium: Platform.select({ ios: 'SF Pro Text', android: 'Roboto-Medium', default: 'System' }),
  semiBold: Platform.select({ ios: 'SF Pro Text', android: 'Roboto-Medium', default: 'System' }),
  bold: Platform.select({ ios: 'SF Pro Display', android: 'Roboto-Bold', default: 'System' }),
  mono: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }),
};

export const fontSize = {
  xs: 11,
  sm: 13,
  base: 15,
  md: 16,
  lg: 18,
  xl: 20,
  '2xl': 24,
  '3xl': 28,
  '4xl': 34,
};

export const lineHeight = {
  tight: 1.2,
  normal: 1.5,
  relaxed: 1.75,
};

export const typography = {
  h1: { fontSize: fontSize['3xl'], fontFamily: fontFamily.bold, lineHeight: fontSize['3xl'] * 1.2 },
  h2: { fontSize: fontSize['2xl'], fontFamily: fontFamily.bold, lineHeight: fontSize['2xl'] * 1.2 },
  h3: { fontSize: fontSize.xl, fontFamily: fontFamily.semiBold, lineHeight: fontSize.xl * 1.3 },
  h4: { fontSize: fontSize.lg, fontFamily: fontFamily.semiBold, lineHeight: fontSize.lg * 1.3 },
  body: { fontSize: fontSize.base, fontFamily: fontFamily.regular, lineHeight: fontSize.base * 1.5 },
  bodyMedium: { fontSize: fontSize.base, fontFamily: fontFamily.medium, lineHeight: fontSize.base * 1.5 },
  caption: { fontSize: fontSize.sm, fontFamily: fontFamily.regular, lineHeight: fontSize.sm * 1.4 },
  label: { fontSize: fontSize.sm, fontFamily: fontFamily.medium, lineHeight: fontSize.sm * 1.4 },
  small: { fontSize: fontSize.xs, fontFamily: fontFamily.regular, lineHeight: fontSize.xs * 1.4 },
};

export default typography;
