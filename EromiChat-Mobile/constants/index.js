// ─── API ──────────────────────────────────────────────────────────────────
// IMPORTANT: API_URL and SOCKET_URL must use the same base URL

// Android emulator → use 10.0.2.2 to reach host machine's localhost
// export const API_URL = 'http://10.0.2.2:5000/api';
// export const SOCKET_URL = 'http://10.0.2.2:5000';

// Physical device or iOS simulator → use your machine's LAN IP
export const API_URL = 'http://192.168.100.8:5000/api';
export const SOCKET_URL = 'http://192.168.100.8:5000';

// ─── Colors ───────────────────────────────────────────────────────────────
export const COLORS = {
  primary:        '#4F46E5',
  primaryDark:    '#3730A3',
  primaryLight:   '#EEF2FF',
  secondary:      '#7C3AED',
  accent:         '#06B6D4',

  background:     '#F9FAFB',
  surface:        '#FFFFFF',
  surfaceSecond:  '#F3F4F6',

  text:           '#111827',
  textSecondary:  '#6B7280',
  textTertiary:   '#9CA3AF',

  border:         '#E5E7EB',
  borderDark:     '#D1D5DB',

  success:        '#10B981',
  warning:        '#F59E0B',
  error:          '#EF4444',
  info:           '#3B82F6',

  upvote:         '#10B981',
  downvote:       '#EF4444',

  white:          '#FFFFFF',
  black:          '#000000',
  transparent:    'transparent',
};

// ─── Typography ───────────────────────────────────────────────────────────
export const FONTS = {
  sizes: {
    xs:   11,
    sm:   13,
    md:   15,
    lg:   17,
    xl:   20,
    xxl:  24,
    xxxl: 30,
  },
  weights: {
    regular:    '400',
    medium:     '500',
    semibold:   '600',
    bold:       '700',
  },
};

// ─── Spacing ──────────────────────────────────────────────────────────────
export const SPACING = {
  xs:   4,
  sm:   8,
  md:   16,
  lg:   24,
  xl:   32,
  xxl:  48,
};

// ─── Border Radius ────────────────────────────────────────────────────────
export const RADIUS = {
  sm:   6,
  md:   10,
  lg:   16,
  xl:   24,
  full: 999,
};

// ─── App Config ───────────────────────────────────────────────────────────
export const APP_CONFIG = {
  name:              'EromiChat',
  allowedEmailDomain: 'comsats.edu.pk',
  messageExpireDays:  45,
  maxPollOptions:     10,
  minPollOptions:     2,
};
