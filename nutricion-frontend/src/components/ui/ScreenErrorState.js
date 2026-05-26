import { Pressable, StyleSheet, Text, View, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getThemeColors, radius } from '../../theme';
import { useAppTheme } from '../theme/AppThemeProvider';

export default function ScreenErrorState({
  title,
  description,
  onRetry,
  retryLabel = 'Reintentar',
  icon = 'alert-circle-outline',
  secondaryLabel,
  onSecondary,
}) {
  const { resolvedTheme, isDark } = useAppTheme();
  const themeColors = getThemeColors(resolvedTheme);
  const focusBorderColor = isDark ? themeColors.darkMid : '#111827';
  const palette = isDark
    ? { iconBg: '#4B1D1D' }
    : { iconBg: '#FEF2F2' };

  return (
    <View style={styles.wrap}>
      <View style={[styles.iconWrap, { backgroundColor: palette.iconBg }]}>
        <Ionicons name={icon} size={30} color={themeColors.error} />
      </View>
      <Text style={[styles.title, { color: themeColors.dark }]}>{title}</Text>
      {description ? <Text style={[styles.desc, { color: themeColors.gray }]}>{description}</Text> : null}
      {onRetry ? (
        <Pressable
          style={({ hovered, focused, pressed }) => [
            styles.retryBtn,
            { backgroundColor: themeColors.error },
            styles.webCursor,
            hovered && styles.hoveredBtn,
            focused && [styles.focusedBtn, { borderColor: focusBorderColor }],
            pressed && styles.pressedBtn,
          ]}
          onPress={onRetry}
          accessibilityRole="button"
          accessibilityLabel={retryLabel}
        >
          <Text style={styles.retryText}>{retryLabel}</Text>
        </Pressable>
      ) : null}
      {onSecondary && secondaryLabel ? (
        <Pressable
          style={({ hovered, focused, pressed }) => [
            styles.secondaryBtn,
            {
              backgroundColor: isDark ? '#111827' : '#FFFFFF',
              borderColor: themeColors.borderMid,
            },
            styles.webCursor,
            hovered && styles.hoveredBtn,
            focused && [styles.focusedBtn, { borderColor: focusBorderColor }],
            pressed && styles.pressedBtn,
          ]}
          onPress={onSecondary}
          accessibilityRole="button"
          accessibilityLabel={secondaryLabel}
        >
          <Text style={[styles.secondaryText, { color: themeColors.darkMid }]}>{secondaryLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24, paddingVertical: 36 },
  iconWrap: { width: 64, height: 64, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  title: { fontSize: 16, fontWeight: '800', textAlign: 'center' },
  desc: { marginTop: 6, fontSize: 13, lineHeight: 18, textAlign: 'center' },
  webCursor: Platform.OS === 'web' ? { cursor: 'pointer' } : {},
  hoveredBtn: { opacity: 0.96 },
  focusedBtn: { borderWidth: 2 },
  pressedBtn: { opacity: 0.9, transform: [{ scale: 0.985 }] },
  retryBtn: { marginTop: 14, borderRadius: radius.md, minHeight: 44, paddingHorizontal: 14, justifyContent: 'center' },
  retryText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  secondaryBtn: { marginTop: 10, minHeight: 44, borderRadius: radius.md, borderWidth: 1, paddingHorizontal: 14, justifyContent: 'center' },
  secondaryText: { fontSize: 13, fontWeight: '700' },
});
