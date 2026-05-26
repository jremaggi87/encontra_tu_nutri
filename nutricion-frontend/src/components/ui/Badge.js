import { StyleSheet, Text, View } from 'react-native';
import { radius } from '../../theme';
import { useAppTheme } from '../theme/AppThemeProvider';

export default function Badge({ label, icon = null, backgroundColor, color, style }) {
  const { isDark } = useAppTheme();
  const resolvedBackgroundColor = backgroundColor || (isDark ? '#1F2937' : '#EFF6FF');
  const resolvedColor = color || (isDark ? '#BFDBFE' : '#1E40AF');

  return (
    <View style={[styles.badge, { backgroundColor: resolvedBackgroundColor }, style]}>
      {icon}
      <Text style={[styles.text, { color: resolvedColor }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.full,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  text: {
    fontSize: 11,
    fontWeight: '700',
  },
});
