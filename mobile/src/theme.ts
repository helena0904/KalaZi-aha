export const colors = {
  bg: '#0A0E14',
  bgElevated: '#0E141D',
  surface: '#131B27',
  surfaceAlt: '#182233',
  surfaceSoft: '#1C2738',
  border: '#223046',
  borderStrong: '#2E405C',
  text: '#F4F7FB',
  textMuted: '#9BAABF',
  textFaint: '#66788F',
  primary: '#2DD4BF',
  primaryDeep: '#0D9488',
  primarySoft: 'rgba(45, 212, 191, 0.14)',
  rose: '#FB7185',
  roseSoft: 'rgba(251, 113, 133, 0.14)',
  violet: '#A78BFA',
  violetSoft: 'rgba(167, 139, 250, 0.14)',
  amber: '#FBBF24',
  amberSoft: 'rgba(251, 191, 36, 0.14)',
  green: '#34D399',
  greenSoft: 'rgba(52, 211, 153, 0.14)',
  blue: '#60A5FA',
  blueSoft: 'rgba(96, 165, 250, 0.14)',
  danger: '#F43F5E',
  dangerSoft: 'rgba(244, 63, 94, 0.14)',
  overlay: 'rgba(5, 9, 15, 0.74)',
  white: '#FFFFFF',
  black: '#000000',
} as const;

export const gradients = {
  brand: ['#0F766E', '#312E81'] as const,
  brandBright: ['#2DD4BF', '#6366F1'] as const,
  danger: ['#7F1D1D', '#3B0764'] as const,
  card: ['#141D2B', '#0E141D'] as const,
  hero: ['#134E4A', '#1E1B4B', '#0A0E14'] as const,
} as const;

export const spacing = {
  xxs: 4,
  xs: 8,
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  xxl: 32,
  xxxl: 44,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 22,
  pill: 999,
} as const;

export const font = {
  h1: 28,
  h2: 22,
  h3: 18,
  title: 16,
  body: 14,
  small: 12.5,
  tiny: 11,
} as const;

export const behaviorColor: Record<string, { fg: string; bg: string }> = {
  Misogyny: { fg: colors.violet, bg: colors.violetSoft },
  'Gender-Based Harassment': { fg: colors.rose, bg: colors.roseSoft },
  Threats: { fg: colors.danger, bg: colors.dangerSoft },
  'Victim-Blaming': { fg: colors.amber, bg: colors.amberSoft },
  'Sexual Harassment': { fg: colors.rose, bg: colors.roseSoft },
  'Harmful Gender Stereotypes': { fg: colors.blue, bg: colors.blueSoft },
};

export const shadow = {
  card: {
    shadowColor: '#000000',
    shadowOpacity: 0.28,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  glow: {
    shadowColor: colors.primary,
    shadowOpacity: 0.35,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 0 },
    elevation: 8,
  },
} as const;
