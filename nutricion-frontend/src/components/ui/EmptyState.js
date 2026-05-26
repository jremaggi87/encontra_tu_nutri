import { Pressable, StyleSheet, Text, View, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getThemeColors, radius } from '../../theme';
import { useAppTheme } from '../theme/AppThemeProvider';

export default function EmptyState({
  icon = 'document-text-outline',
  title,
  description,
  ctaLabel,
  onCta,
  secondaryLabel,
  onSecondary,
  style,
}) {
  const { resolvedTheme, isDark } = useAppTheme();
  const themeColors = getThemeColors(resolvedTheme);
  const focusBorderColor = isDark ? themeColors.darkMid : '#111827';

  return (
    <View style={[styles.container, style]}>
      <View style={[styles.iconWrap, { backgroundColor: isDark ? '#1F2937' : '#F3F4F6' }]}>
        <Ionicons name={icon} size={30} color={themeColors.grayMid} />
      </View>
      <Text style={[styles.title, { color: themeColors.dark }]}>{title}</Text>
      {description ? <Text style={[styles.description, { color: themeColors.gray }]}>{description}</Text> : null}
      {ctaLabel && onCta ? (
        <Pressable
          style={({ hovered, focused, pressed }) => [
            styles.primaryBtn,
            { backgroundColor: themeColors.primary },
            styles.webCursor,
            hovered && styles.hoveredBtn,
            focused && [styles.focusedBtn, { borderColor: focusBorderColor }],
            pressed && styles.pressedBtn,
          ]}
          onPress={onCta}
          accessibilityRole="button"
          accessibilityLabel={ctaLabel}
        >
          <Text style={styles.primaryText}>{ctaLabel}</Text>
        </Pressable>
      ) : null}
      {secondaryLabel && onSecondary ? (
        <Pressable
          style={({ hovered, focused, pressed }) => [
            styles.secondaryBtn,
            {
              borderColor: themeColors.borderMid,
              backgroundColor: isDark ? '#111827' : '#FFFFFF',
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
  container: {
    alignItems: 'center',
    paddingVertical: 42,
    paddingHorizontal: 22,
  },
  iconWrap: {
    width: 64,
    height: 64,
    borderRadius: 22,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  title: { fontSize: 16, fontWeight: '800', textAlign: 'center' },
  description: { fontSize: 13, textAlign: 'center', marginTop: 6, lineHeight: 18 },
  webCursor: Platform.OS === 'web' ? { cursor: 'pointer' } : {},
  hoveredBtn: { opacity: 0.96 },
  focusedBtn: { borderWidth: 2 },
  pressedBtn: { opacity: 0.9, transform: [{ scale: 0.985 }] },
  primaryBtn: {
    marginTop: 14,
    borderRadius: radius.md,
    paddingVertical: 10,
    paddingHorizontal: 16,
    minHeight: 44,
    justifyContent: 'center',
  },
  primaryText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  secondaryBtn: {
    marginTop: 8,
    borderRadius: radius.md,
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 16,
    minHeight: 44,
    justifyContent: 'center',
  },
  secondaryText: { fontSize: 13, fontWeight: '700' },
});
