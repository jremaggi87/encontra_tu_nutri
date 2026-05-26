import { Image, Linking, Platform, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors, getThemeColors, radius, shadows } from '../theme';
import AppCard from '../components/ui/AppCard';
import Badge from '../components/ui/Badge';
import SectionHeader from '../components/ui/SectionHeader';
import { useAppTheme } from '../components/theme/AppThemeProvider';

const mascotSource = require('../../assets/mascot-nutria.png');

const SECTIONS = [
  {
    key: 'guides',
    route: 'FoodGuides',
    title: 'Guías Alimentarias',
    subtitle: 'Para la Población Argentina',
    description: '10 mensajes clave del Ministerio de Salud basados en evidencia científica. Conocé los grupos de alimentos, porciones recomendadas y hábitos saludables.',
    icon: 'book-outline',
    gradient: ['#16A34A', '#15803D'],
    badge: '10 mensajes oficiales',
    badgeIcon: 'shield-checkmark',
  },
  {
    key: 'tips',
    route: 'NutritionTips',
    title: 'Tips de Nutrición',
    subtitle: '20 consejos prácticos',
    description: 'Hidratación, alimentación consciente, hábitos saludables, actividad física y salud digestiva. Consejos cortos para aplicar hoy mismo.',
    icon: 'bulb-outline',
    gradient: ['#F97316', '#EA580C'],
    badge: '20 consejos',
    badgeIcon: 'star',
  },
];

const QUICK_FACTS = [
  { icon: 'water-outline', text: '8 vasos de agua por día', color: '#3B82F6' },
  { icon: 'nutrition-outline', text: '5 porciones de frutas y verduras', color: '#22C55E' },
  { icon: 'fitness-outline', text: '30 min de actividad física', color: '#7C3AED' },
  { icon: 'moon-outline', text: '7-8 horas de sueño', color: '#0891B2' },
  { icon: 'leaf-outline', text: 'Legumbres 3 veces por semana', color: '#84CC16' },
  { icon: 'ban-outline', text: 'Reducir sal a < 5g por día', color: '#EF4444' },
];

function ActionPressable({ style, children, accessibilityRole = 'button', focusBorderColor = '#111827', ...props }) {
  return (
    <Pressable
      {...props}
      accessibilityRole={accessibilityRole}
      style={({ hovered, focused, pressed }) => [
        style,
        Platform.OS === 'web' ? { cursor: 'pointer' } : null,
        hovered ? { opacity: 0.96 } : null,
        focused ? { borderWidth: 2, borderColor: focusBorderColor } : null,
        pressed ? { opacity: 0.9, transform: [{ scale: 0.985 }] } : null,
      ]}
    >
      {children}
    </Pressable>
  );
}

export default function NutritionalEducationScreen({ navigation }) {
  const { resolvedTheme, isDark } = useAppTheme();
  const themeColors = getThemeColors(resolvedTheme);
  const focusBorderColor = isDark ? themeColors.darkMid : '#111827';

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: themeColors.background }]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

        {/* Header */}
        <LinearGradient
          colors={themeColors.gradients.teal}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.header}
        >
          <View style={styles.hCircle1} />
          <View style={styles.hCircle2} />
          <View style={styles.headerInner}>
            <View style={styles.headerText}>
              <Text style={styles.headerTitle}>Educación{'\n'}Nutricional</Text>
              <Text style={styles.headerSub}>Información basada en evidencia para comer mejor</Text>
            </View>
            <Image source={mascotSource} style={styles.mascot} resizeMode="contain" />
          </View>
        </LinearGradient>

        {/* Quick facts strip */}
        <AppCard
          style={[
            styles.factsCard,
            {
              backgroundColor: themeColors.white,
              borderColor: themeColors.border,
              borderWidth: isDark ? 1 : 0,
            },
          ]}
        >
          <SectionHeader
            title="Recomendaciones diarias"
            subtitle="Hábitos base sugeridos"
            style={styles.factsHeader}
          />
          <View style={styles.factsGrid}>
            {QUICK_FACTS.map((fact, i) => (
              <View key={i} style={styles.factItem}>
                <View style={[styles.factIcon, { backgroundColor: `${fact.color}20` }]}>
                  <Ionicons name={fact.icon} size={18} color={fact.color} />
                </View>
                <Text style={[styles.factText, { color: themeColors.dark }]}>{fact.text}</Text>
              </View>
            ))}
          </View>
        </AppCard>

        {/* Main sections */}
        <SectionHeader
          title="Explorar contenido"
          subtitle="Elegí una sección para empezar"
          style={styles.sectionHeader}
        />
        {SECTIONS.map((section) => (
          <ActionPressable
            key={section.key}
            style={[
              styles.sectionCard,
              {
                borderColor: themeColors.border,
                borderWidth: isDark ? 1 : 0,
              },
            ]}
            onPress={() => navigation.navigate(section.route)}
            focusBorderColor={focusBorderColor}
            accessibilityRole="button"
            accessibilityLabel={`Abrir ${section.title}`}
          >
            <LinearGradient
              colors={section.gradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.sectionGradient}
            >
              <View style={styles.hCircle1} />
              <View style={styles.sectionInner}>
                <View style={styles.sectionIconWrap}>
                  <Ionicons name={section.icon} size={28} color="#fff" />
                </View>
                <View style={styles.sectionInfo}>
                  <Badge
                    label={section.badge}
                    icon={<Ionicons name={section.badgeIcon} size={11} color="#fff" />}
                    backgroundColor="rgba(255,255,255,0.2)"
                    color="#fff"
                    style={styles.sectionBadge}
                  />
                  <Text style={styles.sectionTitle}>{section.title}</Text>
                  <Text style={styles.sectionSubtitle}>{section.subtitle}</Text>
                  <Text style={styles.sectionDesc}>{section.description}</Text>
                </View>
                <Ionicons name="chevron-forward" size={22} color="rgba(255,255,255,0.8)" />
              </View>
            </LinearGradient>
          </ActionPressable>
        ))}

        {/* External resources */}
        <SectionHeader
          title="Recursos oficiales"
          subtitle="Fuentes públicas para ampliar"
          style={styles.sectionHeader}
        />
        {[
          {
            title: 'Guías Alimentarias Argentinas',
            url: 'https://www.argentina.gob.ar/salud/guias-alimentarias',
            icon: 'globe-outline',
            color: '#16A34A',
          },
          {
            title: 'Alimentación saludable — OPS/OMS',
            url: 'https://www.paho.org/es/temas/alimentacion-saludable',
            icon: 'earth-outline',
            color: '#0891B2',
          },
          {
            title: 'Nutrición — Ministerio de Salud Argentina',
            url: 'https://www.argentina.gob.ar/salud/nutricion',
            icon: 'medical-outline',
            color: '#4F46E5',
          },
        ].map((link) => (
          <ActionPressable
            key={link.url}
            style={styles.linkCardPressable}
            onPress={() => Linking.openURL(link.url)}
            focusBorderColor={focusBorderColor}
            accessibilityRole="button"
            accessibilityLabel={`Abrir recurso oficial: ${link.title}`}
          >
            <AppCard
              style={[
                styles.linkCard,
                {
                  backgroundColor: themeColors.white,
                  borderColor: themeColors.border,
                  borderWidth: isDark ? 1 : 0,
                },
              ]}
            >
              <View style={[styles.linkIcon, { backgroundColor: `${link.color}15` }]}>
                <Ionicons name={link.icon} size={18} color={link.color} />
              </View>
              <Text style={[styles.linkText, { color: themeColors.dark }]}>{link.title}</Text>
              <Ionicons name="open-outline" size={14} color={themeColors.grayMid} />
            </AppCard>
          </ActionPressable>
        ))}

        <AppCard style={[styles.disclaimer, { backgroundColor: themeColors.white, borderColor: themeColors.border }]}>
          <Ionicons name="information-circle-outline" size={16} color={themeColors.gray} />
          <Text style={[styles.disclaimerText, { color: themeColors.gray }]}>
            Este contenido es informativo. Consultá siempre con tu nutricionista para recomendaciones personalizadas.
          </Text>
        </AppCard>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { paddingBottom: 40 },

  header: { paddingTop: 28, paddingBottom: 28, paddingHorizontal: 24, overflow: 'hidden' },
  hCircle1: { position: 'absolute', width: 200, height: 200, borderRadius: 100, backgroundColor: 'rgba(255,255,255,0.07)', top: -60, right: -40 },
  hCircle2: { position: 'absolute', width: 130, height: 130, borderRadius: 65, backgroundColor: 'rgba(255,255,255,0.05)', bottom: -20, left: -20 },
  headerInner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerText: { flex: 1 },
  headerTitle: { fontSize: 28, fontWeight: '900', color: '#fff', lineHeight: 34, marginBottom: 8 },
  headerSub: { fontSize: 13, color: 'rgba(255,255,255,0.85)', lineHeight: 19 },
  mascot: { width: 80, height: 80 },

  // Quick facts
  factsCard: { marginHorizontal: 16, marginTop: 16, backgroundColor: colors.white, borderRadius: radius.xl, padding: 16, ...shadows.card },
  factsHeader: { marginBottom: 12 },
  factsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  factItem: { flexDirection: 'row', alignItems: 'center', gap: 8, width: '47%' },
  factIcon: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  factText: { fontSize: 12, color: colors.dark, fontWeight: '600', flex: 1, lineHeight: 16 },

  // Section header
  sectionHeader: { marginHorizontal: 16, marginTop: 20, marginBottom: 10 },

  // Main section cards
  sectionCard: { marginHorizontal: 16, marginBottom: 12, borderRadius: radius.xl, overflow: 'hidden', ...shadows.card },
  sectionGradient: { padding: 20, overflow: 'hidden' },
  sectionInner: { flexDirection: 'row', alignItems: 'flex-start', gap: 14 },
  sectionIconWrap: { width: 52, height: 52, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  sectionInfo: { flex: 1 },
  sectionBadge: { alignSelf: 'flex-start', marginBottom: 6 },
  sectionTitle: { fontSize: 20, fontWeight: '900', color: '#fff', marginBottom: 2 },
  sectionSubtitle: { fontSize: 13, color: 'rgba(255,255,255,0.8)', marginBottom: 8 },
  sectionDesc: { fontSize: 13, color: 'rgba(255,255,255,0.9)', lineHeight: 19 },

  // External links
  linkCardPressable: { marginHorizontal: 16, marginBottom: 8 },
  linkCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.white, borderRadius: radius.xl, padding: 14, ...shadows.sm },
  linkIcon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  linkText: { flex: 1, fontSize: 14, color: colors.dark, fontWeight: '600' },

  disclaimer: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginHorizontal: 16, marginTop: 16, backgroundColor: colors.background, borderRadius: radius.lg, padding: 12, borderWidth: 1, borderColor: colors.border },
  disclaimerText: { flex: 1, fontSize: 12, color: colors.gray, lineHeight: 18 },
});
