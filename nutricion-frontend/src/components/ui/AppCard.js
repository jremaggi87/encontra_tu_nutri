import { StyleSheet, View } from 'react-native';
import { getThemeColors, radius, shadows } from '../../theme';
import { useAppTheme } from '../theme/AppThemeProvider';

export default function AppCard({ children, style }) {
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
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.xl,
    ...shadows.card,
  },
});
