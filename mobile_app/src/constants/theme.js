export const lightColors = {
  bgBase: '#F7F2F4',
  bgSurface: '#FFFFFF',
  bgSurfaceAlt: '#F1E7EC',
  roseDusty: '#C98CA3',
  roseDustyDark: '#A96782',
  mauve: '#8E6C88',
  purpleDeep: '#4B2E52',
  purpleDeep2: '#2E1B33',
  textPrimary: '#2B1F2A',
  textSecondary: '#6E5A69',
  borderSubtle: '#E4D3DB',
  successMint: '#7FAE93',
  warningAmber: '#D9A56A',
  dangerMuted: '#B85C6B',
};

export const darkColors = {
  bgBase: '#0C0910',
  bgSurface: '#15101B',
  bgSurfaceAlt: '#1F1728',
  roseDusty: '#E295B7',
  roseDustyDark: '#F0ABC9',
  mauve: '#B997B3',
  purpleDeep: '#F4D8E8',
  purpleDeep2: '#FFFFFF',
  textPrimary: '#F6EDF3',
  textSecondary: '#A895A3',
  borderSubtle: '#2D2138',
  successMint: '#7FCF9E',
  warningAmber: '#E6B479',
  dangerMuted: '#E07A8A',
};

export const theme = {
  colors: { ...lightColors },
  typography: {
    fontFamilyHeading: 'System', // Graceful fallback / serif option
    fontFamilyBody: 'System',
    fontWeights: {
      regular: '400',
      medium: '500',
      semibold: '600',
      bold: '700',
      heavy: '800',
    },
  },
  radius: {
    button: 12,
    input: 12,
    card: 16,
    modal: 24,
    pill: 999,
  },
  shadows: {
    card: {
      shadowColor: '#4B2E52',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.12,
      shadowRadius: 16,
      elevation: 4,
    },
    modal: {
      shadowColor: '#2E1B33',
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.2,
      shadowRadius: 24,
      elevation: 8,
    },
  },
};

export function applyThemeMode(isDark) {
  Object.assign(theme.colors, isDark ? darkColors : lightColors);
}
