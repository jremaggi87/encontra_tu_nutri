import { useCallback, useState } from 'react';
import { Image, Linking, Platform, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { listEducationMaterialsForPatient } from '../services/educationMaterialsStorage';
import { showToast } from '../services/feedback';
import { colors, getThemeColors, radius, shadows } from '../theme';
import { useAppTheme } from '../components/theme/AppThemeProvider';
import AppCard from '../components/ui/AppCard';
import EmptyState from '../components/ui/EmptyState';
import SectionHeader from '../components/ui/SectionHeader';

function ActionPressable({ style, children, accessibilityRole = 'button', ...props }) {
  return (
    <Pressable
      {...props}
      accessibilityRole={accessibilityRole}
      style={({ hovered, focused, pressed }) => [
        style,
        Platform.OS === 'web' ? { cursor: 'pointer' } : null,
        hovered ? { opacity: 0.96 } : null,
        focused ? styles.interactiveFocus : null,
        pressed ? styles.interactivePressed : null,
      ]}
    >
      {children}
    </Pressable>
  );
}

export default function PatientEducationMaterialsScreen({ user }) {
  const { resolvedTheme, isDark } = useAppTheme();
  const themeColors = getThemeColors(resolvedTheme);
  const [materials, setMaterials] = useState([]);

  const loadMaterials = useCallback(async () => {
    if (!user?.id) return;
    try {
      const rows = await listEducationMaterialsForPatient(user.id);
      setMaterials(rows || []);
    } catch (error) {
      showToast({
        type: 'error',
        title: 'No se pudo cargar',
        message: error instanceof Error ? error.message : 'Intentá nuevamente.',
      });
    }
  }, [user?.id]);

  useFocusEffect(
    useCallback(() => {
      loadMaterials();
    }, [loadMaterials])
  );

  const openLink = async (url) => {
    if (!url) return;
    try {
      await Linking.openURL(url);
    } catch {
      showToast({
        type: 'warning',
        title: 'No se pudo abrir enlace',
        message: 'Revisá la URL e intentá nuevamente.',
      });
    }
  };

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: themeColors.background }]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <AppCard
          style={[
            styles.card,
            {
              backgroundColor: themeColors.white,
              borderColor: themeColors.border,
              borderWidth: isDark ? 1 : 0,
            },
          ]}
        >
          <SectionHeader
            title="Material educativo asignado"
            subtitle={`${materials.length} material${materials.length === 1 ? '' : 'es'} disponible${materials.length === 1 ? '' : 's'}`}
          />

          {materials.length === 0 ? (
            <EmptyState
              icon="book-outline"
              title="Sin material asignado todavía"
              description="Tu nutricionista podrá enviarte guías, tips y recursos desde su panel."
            />
          ) : (
            <View style={styles.itemsList}>
              {materials.map((item) => (
                <View key={item.id} style={[styles.item, { borderColor: themeColors.border }]}>
                  <Text style={[styles.itemTitle, { color: themeColors.dark }]}>{item.title}</Text>
                  <Text style={[styles.itemText, { color: themeColors.darkMid }]}>{item.text}</Text>

                  {Array.isArray(item.imageUrls) && item.imageUrls.length > 0 ? (
                    <View style={styles.mediaWrap}>
                      {item.imageUrls.map((imageUrl) => (
                        <Image
                          key={`${item.id}_${imageUrl}`}
                          source={{ uri: imageUrl }}
                          style={styles.mediaImage}
                          resizeMode="cover"
                        />
                      ))}
                    </View>
                  ) : null}

                  {Array.isArray(item.videoUrls) && item.videoUrls.length > 0 ? (
                    <View style={styles.linksWrap}>
                      {item.videoUrls.map((videoUrl, index) => (
                        <ActionPressable
                          key={`${item.id}_video_${videoUrl}`}
                          style={[styles.linkChip, { borderColor: themeColors.primary }]}
                          onPress={() => openLink(videoUrl)}
                        >
                          <Ionicons name="play-circle-outline" size={14} color={themeColors.primary} />
                          <Text style={[styles.linkText, { color: themeColors.primary }]}>
                            Ver video {index + 1}
                          </Text>
                        </ActionPressable>
                      ))}
                    </View>
                  ) : null}

                  {Array.isArray(item.links) && item.links.length > 0 ? (
                    <View style={styles.linksWrap}>
                      {item.links.map((link, index) => (
                        <ActionPressable
                          key={`${item.id}_link_${link}`}
                          style={[styles.linkChip, { borderColor: themeColors.primary }]}
                          onPress={() => openLink(link)}
                        >
                          <Ionicons name="link-outline" size={14} color={themeColors.primary} />
                          <Text style={[styles.linkText, { color: themeColors.primary }]}>Abrir enlace {index + 1}</Text>
                        </ActionPressable>
                      ))}
                    </View>
                  ) : null}
                </View>
              ))}
            </View>
          )}
        </AppCard>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  interactiveFocus: { borderWidth: 2, borderColor: '#111827' },
  interactivePressed: { opacity: 0.9, transform: [{ scale: 0.985 }] },
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, paddingBottom: 28 },
  card: { borderRadius: radius.xl, padding: 14, ...shadows.card },
  itemsList: { gap: 10, marginTop: 6 },
  item: { borderWidth: 1, borderRadius: radius.lg, padding: 10 },
  itemTitle: { fontSize: 14, fontWeight: '800' },
  itemText: { fontSize: 13, lineHeight: 19, marginTop: 4 },
  mediaWrap: { marginTop: 10, flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  mediaImage: { width: 96, height: 96, borderRadius: radius.md, backgroundColor: colors.border },
  linksWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  linkChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1.5,
    borderRadius: radius.full,
    paddingHorizontal: 10,
    minHeight: 34,
  },
  linkText: { fontSize: 12, fontWeight: '700' },
});
