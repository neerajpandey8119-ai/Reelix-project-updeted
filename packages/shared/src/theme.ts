/**
 * Design tokens for Reelix.
 *
 * Source of truth: "Reelix Video Editor — Demo UI" deck (Dec 2026).
 * Dark editor-style theme. Accent violet for primary actions, orange for Pro.
 * Reference frame: 390 × 844.
 */

export const colors = {
  // Surfaces
  bg: '#0A0A0F',
  bgElevated: '#101018',
  surface: '#15151F',
  surfaceHigh: '#1D1D2A',
  surfaceHigher: '#262636',
  border: '#2A2A3A',
  borderStrong: '#3A3A4E',

  // Text
  text: '#F4F4F8',
  textMuted: '#A0A0B2',
  textFaint: '#6E6E82',

  // Brand
  primary: '#6A45FF',
  primaryPressed: '#5735E6',
  primarySoft: 'rgba(106, 69, 255, 0.14)',
  pro: '#FF8A3D',
  proSoft: 'rgba(255, 138, 61, 0.14)',

  // Feedback
  success: '#38D996',
  successSoft: 'rgba(56, 217, 150, 0.14)',
  danger: '#FF5D6C',
  dangerSoft: 'rgba(255, 93, 108, 0.14)',

  // Absolute
  white: '#FFFFFF',
  black: '#000000',
  overlay: 'rgba(6, 6, 10, 0.72)',
} as const;

export const fontFamily = {
  headingRegular: 'SpaceGrotesk_400Regular',
  headingMedium: 'SpaceGrotesk_500Medium',
  heading: 'SpaceGrotesk_600SemiBold',
  headingBold: 'SpaceGrotesk_700Bold',
  body: 'Inter_400Regular',
  bodyMedium: 'Inter_500Medium',
  bodySemiBold: 'Inter_600SemiBold',
  bodyBold: 'Inter_700Bold',
} as const;

export const typography = {
  display: { fontSize: 34, lineHeight: 40 },
  h1: { fontSize: 28, lineHeight: 34 },
  h2: { fontSize: 22, lineHeight: 28 },
  h3: { fontSize: 18, lineHeight: 24 },
  body: { fontSize: 15, lineHeight: 22 },
  bodySmall: { fontSize: 13, lineHeight: 19 },
  label: { fontSize: 12, lineHeight: 16 },
  caption: { fontSize: 11, lineHeight: 14 },
} as const;

export type TextVariant = keyof typeof typography;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  '2xl': 24,
  '3xl': 32,
  '4xl': 40,
} as const;

export const radii = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 20,
  xl: 28,
  pill: 999,
} as const;

/** Accessibility: minimum touch target from the spec (44 px). */
export const touchTarget = 44;

export const theme = {
  colors,
  fontFamily,
  typography,
  spacing,
  radii,
  touchTarget,
} as const;

export type Theme = typeof theme;
