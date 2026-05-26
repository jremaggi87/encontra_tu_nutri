import { Pressable, Text, StyleSheet, View, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { getThemeColors, radius, shadows } from '../../theme';
import { useAppTheme } from '../theme/AppThemeProvider';

export default function PrimaryButton({ label, onPress, disabled = false, icon = null, gradient, style }) {
  const { resolvedTheme, isDark } = useAppTheme();
  const themeColors = getThemeColors(resolvedTheme);
  const gradientColors = gradient || themeColors.gradients.green;
  const focusBorderColor = isDark ? themeColors.darkMid : '#111827';

  return (
    <Pressable
      style={({ hovered, focused, pressed }) => [
        styles.wrap,
        isDark && styles.wrapDark,
        styles.webCursor,
        disabled && styles.disabled,
        hovered && !disabled && styles.hovered,
        focused && [styles.focused, { borderColor: focusBorderColor }],
        pressed && !disabled && styles.pressed,
        style,
      ]}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <LinearGradient colors={gradientColors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.btn}>
        {icon ? <View style={styles.icon}>{icon}</View> : null}
        <Text style={styles.text}>{label}</Text>
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { borderRadius: radius.lg, overflow: 'hidden', ...shadows.button },
  wrapDark: { borderWidth: 1, borderColor: '#1F2937' },
  webCursor: Platform.OS === 'web' ? { cursor: 'pointer' } : {},
  hovered: { opacity: 0.98 },
  focused: { borderWidth: 2 },
  pressed: { transform: [{ scale: 0.985 }] },
  disabled: { opacity: 0.65 },
  btn: { minHeight: 46, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center', flexDirection: 'row' },
  icon: { marginRight: 8 },
  text: { color: '#fff', fontSize: 14, fontWeight: '800' },
});
