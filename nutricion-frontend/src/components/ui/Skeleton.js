import { useEffect, useRef } from 'react';
import { Animated, Platform, StyleSheet, View } from 'react-native';
import { getThemeColors, radius } from '../../theme';
import { useAppTheme } from '../theme/AppThemeProvider';

export function SkeletonBlock({ height = 14, width = '100%', borderRadius = radius.md, style }) {
  const { resolvedTheme } = useAppTheme();
  const themeColors = getThemeColors(resolvedTheme);
  const opacity = useRef(new Animated.Value(0.45)).current;
  const canUseNativeDriver = Platform.OS !== 'web';

  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.9, duration: 620, useNativeDriver: canUseNativeDriver }),
        Animated.timing(opacity, { toValue: 0.45, duration: 620, useNativeDriver: canUseNativeDriver }),
      ])
    );
    anim.start();
    return () => anim.stop();
  }, [canUseNativeDriver, opacity]);

  return (
    <Animated.View
      style={[
        styles.base,
        { backgroundColor: themeColors.border },
        { height, width, borderRadius, opacity },
        style,
      ]}
    />
  );
}

export function SkeletonCard({ lines = 3 }) {
  const { resolvedTheme, isDark } = useAppTheme();
  const themeColors = getThemeColors(resolvedTheme);

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: themeColors.white,
          borderColor: themeColors.border,
          borderWidth: isDark ? 1 : 0,
        },
      ]}
    >
      <SkeletonBlock height={18} width="62%" style={{ marginBottom: 10 }} />
      {Array.from({ length: lines }).map((_, i) => (
        <SkeletonBlock key={String(i)} height={12} width={i === lines - 1 ? '75%' : '100%'} style={{ marginBottom: 8 }} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {},
  card: {
    borderRadius: radius.lg,
    padding: 14,
    marginBottom: 10,
  },
});
