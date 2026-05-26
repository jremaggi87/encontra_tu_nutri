import React from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { getThemeColors, radius, shadows } from '../theme';
import { useAppTheme } from './theme/AppThemeProvider';

/**
 * Botón primario con gradiente. Props:
 *   title, onPress, loading, disabled, colors (array), style, textStyle
 */
export default function GradientButton({
  title,
  onPress,
  loading = false,
  disabled = false,
  gradientColors,
  style,
  textStyle,
}) {
  const { resolvedTheme, isDark } = useAppTheme();
  const themeColors = getThemeColors(resolvedTheme);
  const resolvedGradientColors = gradientColors || themeColors.gradients.green;
  const focusBorderColor = isDark ? themeColors.darkMid : '#111827';

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ hovered, focused, pressed }) => [
        styles.wrapper,
        isDark && styles.wrapperDark,
        style,
        Platform.OS === 'web' ? { cursor: 'pointer' } : null,
        hovered && !disabled && !loading ? { opacity: 0.96 } : null,
        focused ? { borderWidth: 2, borderColor: focusBorderColor } : null,
        pressed && !disabled && !loading ? { opacity: 0.9, transform: [{ scale: 0.985 }] } : null,
      ]}
      accessibilityRole="button"
      accessibilityLabel={title}
    >
      <LinearGradient
        colors={disabled ? ['#A0A0A0', '#888888'] : resolvedGradientColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.gradient}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={[styles.text, textStyle]}>{title}</Text>
        )}
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    borderRadius: radius.lg,
    overflow: 'hidden',
    ...shadows.button,
  },
  wrapperDark: {
    borderWidth: 1,
    borderColor: '#1F2937',
  },
  gradient: {
    paddingVertical: 16,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
  },
  text: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
});
