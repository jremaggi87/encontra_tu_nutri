import { Image, Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getThemeColors, radius } from '../theme';
import { useAppTheme } from './theme/AppThemeProvider';

const WEBSITE_URL = 'https://testifytech.com.ar/';

// Para activar: guardá assets/testifytech-logo.png y descomentá la línea de abajo
// const logoSource = require('../../assets/testifytech-logo.png');
const logoSource = null;

export default function TestifyTechFooter({ style }) {
  const { resolvedTheme, isDark } = useAppTheme();
  const themeColors = getThemeColors(resolvedTheme);
  const focusBorderColor = isDark ? themeColors.darkMid : '#111827';

  return (
    <View style={[styles.footer, style]}>
      <View style={[styles.divider, { backgroundColor: themeColors.border }]} />
      <View style={styles.content}>
        <View style={styles.logoRow}>
          {logoSource ? (
            <Image source={logoSource} style={styles.logoImage} resizeMode="contain" />
          ) : (
            <View style={[styles.logoIcon, { backgroundColor: themeColors.primary }]}>
              <Ionicons name="code-slash" size={14} color="#fff" />
            </View>
          )}
          <Text style={[styles.company, { color: themeColors.dark }]}>TestifyTech</Text>
        </View>
        <Text style={[styles.tagline, { color: themeColors.gray }]}>Soluciones digitales para la salud</Text>
        <Pressable
          onPress={() => Linking.openURL(WEBSITE_URL)}
          style={({ hovered, focused, pressed }) => [
            styles.linkRow,
            {
              backgroundColor: isDark ? '#111827' : themeColors.primaryLight,
              borderColor: themeColors.border,
              borderWidth: isDark ? 1 : 0,
            },
            Platform.OS === 'web' ? { cursor: 'pointer' } : null,
            hovered ? { opacity: 0.96 } : null,
            focused ? { borderWidth: 2, borderColor: focusBorderColor } : null,
            pressed ? { opacity: 0.9, transform: [{ scale: 0.985 }] } : null,
          ]}
          accessibilityRole="button"
          accessibilityLabel="Abrir sitio web de TestifyTech"
        >
          <Ionicons name="globe-outline" size={13} color={themeColors.primary} />
          <Text style={[styles.link, { color: themeColors.primary }]}>testifytech.com.ar</Text>
          <Ionicons name="open-outline" size={12} color={themeColors.primary} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  footer: { paddingTop: 8, paddingBottom: 24, paddingHorizontal: 20, alignItems: 'center' },
  divider: { width: 40, height: 3, borderRadius: 2, marginBottom: 16 },
  content: { alignItems: 'center', gap: 6 },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  logoImage: { width: 36, height: 36, borderRadius: 8 },
  logoIcon: {
    width: 28, height: 28, borderRadius: 8,
    alignItems: 'center', justifyContent: 'center',
  },
  company: { fontSize: 16, fontWeight: '800' },
  tagline: { fontSize: 13, textAlign: 'center' },
  linkRow: {
    flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 4,
    paddingVertical: 6, paddingHorizontal: 14,
    borderRadius: radius.full,
  },
  link: { fontSize: 14, fontWeight: '700' },
});
