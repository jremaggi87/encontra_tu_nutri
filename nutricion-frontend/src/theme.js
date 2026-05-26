// theme.js — Sistema de diseño global para NutriMatch

export const typography = {
  xs:   12,
  sm:   14,
  md:   16,
  lg:   18,
  xl:   22,
  xxl:  26,
  xxxl: 32,
  hero: 40,
};

export const lightColors = {
  // Primarios
  primary: '#00C896',
  primaryDark: '#00A87E',
  primaryLight: '#E6FBF5',
  primaryMid: '#00B889',

  // Acento
  accent: '#FF6B6B',
  accentDark: '#E85555',
  orange: '#FF9F43',
  blue: '#4FACFE',
  purple: '#667EEA',

  // Gradientes para tiles del dashboard
  gradients: {
    green:  ['#00C896', '#00A87E'],
    purple: ['#667EEA', '#764BA2'],
    coral:  ['#F5576C', '#F093FB'],
    blue:   ['#4FACFE', '#00F2FE'],
    teal:   ['#43E97B', '#38F9D7'],
    orange: ['#FEE140', '#FA709A'],
    indigo: ['#A18CD1', '#FBC2EB'],
    gold:   ['#F6D365', '#FDA085'],
  },

  // Neutrales
  dark:       '#1A1D2E',
  darkMid:    '#374151',
  gray:       '#6B7280',
  grayMid:    '#9CA3AF',
  grayLight:  '#F3F4F6',
  white:      '#FFFFFF',
  background: '#F8FAFB',

  // Semánticos
  success: '#10B981',
  warning: '#F59E0B',
  error:   '#EF4444',
  info:    '#3B82F6',

  // Bordes
  border:     '#E5E7EB',
  borderMid:  '#D1D5DB',
  cardBorder: '#F0F2F5',
};

export const darkColors = {
  // Primarios
  primary: '#22D3A6',
  primaryDark: '#14B38A',
  primaryLight: '#113B34',
  primaryMid: '#1BC39B',

  // Acento
  accent: '#FB7185',
  accentDark: '#F43F5E',
  orange: '#FB923C',
  blue: '#60A5FA',
  purple: '#A78BFA',

  // Gradientes
  gradients: {
    green: ['#14B38A', '#0F8F6F'],
    purple: ['#7C3AED', '#4C1D95'],
    coral: ['#F43F5E', '#DB2777'],
    blue: ['#2563EB', '#0EA5E9'],
    teal: ['#0D9488', '#0F766E'],
    orange: ['#D97706', '#BE185D'],
    indigo: ['#6366F1', '#7C3AED'],
    gold: ['#CA8A04', '#EA580C'],
  },

  // Neutrales
  dark: '#F9FAFB',
  darkMid: '#E5E7EB',
  gray: '#9CA3AF',
  grayMid: '#6B7280',
  grayLight: '#1F2937',
  white: '#111827',
  background: '#030712',

  // Semánticos
  success: '#34D399',
  warning: '#FBBF24',
  error: '#F87171',
  info: '#60A5FA',

  // Bordes
  border: '#374151',
  borderMid: '#4B5563',
  cardBorder: '#1F2937',
};

// Mantener compatibilidad con código existente (tema claro por defecto).
export const colors = lightColors;

export const getThemeColors = (mode = 'light') =>
  mode === 'dark' ? darkColors : lightColors;

export const shadows = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  card: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  cardGreen: {
    shadowColor: '#00C896',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 6,
  },
  button: {
    shadowColor: '#00C896',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 5,
  },
};

export const radius = {
  sm:   8,
  md:   12,
  lg:   16,
  xl:   20,
  xxl:  24,
  full: 999,
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
};

// Estilos de input reutilizables
export const inputStyle = {
  borderWidth: 2,
  borderColor: colors.border,
  borderRadius: radius.md,
  padding: 16,
  fontSize: 16,
  color: colors.dark,
  backgroundColor: colors.white,
};

// Estilos de input con foco (a aplicar via state)
export const inputFocusStyle = {
  borderColor: colors.primary,
  backgroundColor: '#FAFFFE',
};
