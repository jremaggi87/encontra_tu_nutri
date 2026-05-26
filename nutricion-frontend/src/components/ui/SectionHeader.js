import { StyleSheet, Text, View } from 'react-native';
import { getThemeColors } from '../../theme';
import { useAppTheme } from '../theme/AppThemeProvider';

export default function SectionHeader({ title, subtitle, right = null, style }) {
  const { resolvedTheme } = useAppTheme();
  const themeColors = getThemeColors(resolvedTheme);

  return (
    <View style={[styles.row, style]}>
      <View style={styles.left}>
        <Text style={[styles.title, { color: themeColors.dark }]}>{title}</Text>
        {subtitle ? <Text style={[styles.subtitle, { color: themeColors.gray }]}>{subtitle}</Text> : null}
      </View>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  left: { flex: 1 },
  title: { fontSize: 18, fontWeight: '800' },
  subtitle: { fontSize: 13, marginTop: 2 },
});
