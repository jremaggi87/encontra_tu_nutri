import { Linking, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors, getThemeColors, radius } from '../theme';
import { useAppTheme } from '../components/theme/AppThemeProvider';
import AppCard from '../components/ui/AppCard';
import SectionHeader from '../components/ui/SectionHeader';

const APPS = [
  {
    key: 'nutrimatch',
    name: 'NutriMatch',
    tagline: 'Conectá pacientes con nutricionistas',
    description: 'La app que estás usando ahora. Buscá nutricionistas, agenda turnos, recibí planes personalizados y seguí tus guías alimentarias.',
    icon: 'nutrition',
    gradient: ['#00C896', '#059669'],
    status: 'disponible',
    statusColor: '#16A34A',
    current: true,
  },
  {
    key: 'fittrack',
    name: 'FitTrack',
    tagline: 'Seguimiento de actividad física',
    description: 'Registrá tus entrenamientos, seguí tu progreso y conectate con entrenadores personales. Integración con NutriMatch para una salud integral.',
    icon: 'fitness',
    gradient: ['#8B5CF6', '#6D28D9'],
    status: 'próximamente',
    statusColor: '#7C3AED',
    current: false,
  },
  {
    key: 'mentalhealth',
    name: 'MindCare',
    tagline: 'Salud mental y bienestar',
    description: 'Conectate con psicólogos y terapeutas. Meditación guiada, seguimiento del estado de ánimo y recursos de bienestar mental.',
    icon: 'heart',
    gradient: ['#F43F5E', '#BE123C'],
    status: 'próximamente',
    statusColor: '#E11D48',
    current: false,
  },
  {
    key: 'farmacia',
    name: 'FarmaLink',
    tagline: 'Medicamentos y farmacias cercanas',
    description: 'Encontrá farmacias de turno, consultá precios de medicamentos, recordatorios de toma de medicación y acceso a recetas digitales.',
    icon: 'medical',
    gradient: ['#0EA5E9', '#0369A1'],
    status: 'próximamente',
    statusColor: '#0284C7',
    current: false,
  },
];

const COMPANY_INFO = {
  name: 'TestifyTech',
  tagline: 'Soluciones digitales para la salud',
  website: 'https://testifytech.com.ar/',
  email: 'hola@testifytech.com.ar',
  instagram: 'https://instagram.com/testifytech',
};

function OtherAppItem({ app, themeColors, isDark }) {
  return (
    <AppCard
      style={[
        styles.appCard,
        {
          backgroundColor: themeColors.white,
          borderColor: themeColors.border,
          borderWidth: isDark ? 1 : 0,
        },
        app.current && [styles.appCardCurrent, { borderColor: themeColors.primary, borderWidth: 2 }],
      ]}
    >
      <LinearGradient
        colors={app.gradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.appIconWrap}
      >
        <Ionicons name={app.icon} size={26} color="#fff" />
      </LinearGradient>

        <View style={styles.appInfo}>
          <View style={styles.appNameRow}>
            <Text style={[styles.appName, { color: themeColors.dark }]}>{app.name}</Text>
            <View style={[styles.statusBadge, { backgroundColor: `${app.statusColor}20` }]}>
              <View style={[styles.statusDot, { backgroundColor: app.statusColor }]} />
              <Text style={[styles.statusText, { color: app.statusColor }]}>{app.status}</Text>
            </View>
          </View>
          <Text style={[styles.appTagline, { color: themeColors.primary }]}>{app.tagline}</Text>
          <Text style={[styles.appDesc, { color: themeColors.darkMid }]}>{app.description}</Text>

        {app.current ? (
          <View style={styles.currentBadge}>
            <Ionicons name="checkmark-circle-outline" size={14} color={themeColors.primary} />
            <Text style={[styles.currentText, { color: themeColors.primary }]}>App actual</Text>
          </View>
        ) : (
          <View style={styles.notifyRow}>
            <Ionicons name="notifications-outline" size={14} color={themeColors.gray} />
            <Text style={[styles.notifyText, { color: themeColors.gray }]}>Disponible pronto en TestifyTech</Text>
          </View>
        )}
      </View>
    </AppCard>
  );
}

export default function OtherAppsScreen() {
  const { resolvedTheme, isDark } = useAppTheme();
  const themeColors = getThemeColors(resolvedTheme);
  const focusBorderColor = isDark ? themeColors.darkMid : '#111827';

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: themeColors.background }]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

        {/* Header */}
        <LinearGradient
          colors={isDark ? ['#1E3A8A', '#1E40AF'] : ['#1e3c72', '#2a5298']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.header}
        >
          <View style={styles.hCircle1} />
          <View style={styles.hCircle2} />
          <View style={styles.headerIconWrap}>
            <Ionicons name="apps-outline" size={32} color="#fff" />
          </View>
          <Text style={styles.headerTitle}>Nuestras Apps</Text>
          <Text style={styles.headerSub}>Ecosistema de salud digital de TestifyTech</Text>
        </LinearGradient>

        {/* Company intro */}
        <AppCard
          style={[
            styles.companyCard,
            {
              backgroundColor: themeColors.white,
              borderColor: themeColors.border,
              borderWidth: isDark ? 1 : 0,
            },
          ]}
        >
          <View style={styles.companyHeader}>
            <View style={[styles.companyIconWrap, { backgroundColor: themeColors.primary }]}>
              <Ionicons name="code-slash-outline" size={20} color="#fff" />
            </View>
            <View>
              <Text style={[styles.companyName, { color: themeColors.dark }]}>{COMPANY_INFO.name}</Text>
              <Text style={[styles.companyTagline, { color: themeColors.gray }]}>{COMPANY_INFO.tagline}</Text>
            </View>
          </View>
          <Text style={[styles.companyDesc, { color: themeColors.darkMid }]}>
            Desarrollamos soluciones digitales integrales para el ecosistema de la salud en Argentina. Nuestro objetivo es conectar pacientes con profesionales de forma simple, accesible y segura.
          </Text>
        </AppCard>

        {/* Apps list */}
        <SectionHeader title="Aplicaciones" subtitle="Ecosistema TestifyTech" style={styles.sectionHeader} />
        {APPS.map((app) => <OtherAppItem key={app.key} app={app} themeColors={themeColors} isDark={isDark} />)}

        {/* Contact section */}
        <SectionHeader title="Contacto" subtitle="Canales oficiales" style={styles.sectionHeader} />
        <AppCard
          style={[
            styles.contactCard,
            {
              backgroundColor: themeColors.white,
              borderColor: themeColors.border,
              borderWidth: isDark ? 1 : 0,
            },
          ]}
        >
          {[
            { icon: 'globe-outline', label: 'Sitio web', value: COMPANY_INFO.website, url: COMPANY_INFO.website },
            { icon: 'mail-outline', label: 'Email', value: COMPANY_INFO.email, url: `mailto:${COMPANY_INFO.email}` },
            { icon: 'logo-instagram', label: 'Instagram', value: '@testifytech', url: COMPANY_INFO.instagram },
          ].map((item) => (
            <Pressable
              key={item.label}
              style={({ hovered, focused, pressed }) => [
                styles.contactItem,
                { borderBottomColor: themeColors.border },
                styles.webCursor,
                hovered && styles.interactiveHover,
                focused && [styles.interactiveFocus, { borderColor: focusBorderColor }],
                pressed && styles.interactivePressed,
              ]}
              onPress={() => Linking.openURL(item.url)}
              accessibilityRole="button"
              accessibilityLabel={`Abrir ${item.label}: ${item.value}`}
            >
              <View style={[styles.contactIconWrap, { backgroundColor: themeColors.primaryLight }]}>
                <Ionicons name={item.icon} size={18} color={themeColors.primary} />
              </View>
              <View style={styles.contactInfo}>
                <Text style={[styles.contactLabel, { color: themeColors.gray }]}>{item.label}</Text>
                <Text style={[styles.contactValue, { color: themeColors.dark }]}>{item.value}</Text>
              </View>
              <Ionicons name="open-outline" size={14} color={themeColors.grayMid} />
            </Pressable>
          ))}
        </AppCard>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  webCursor: Platform.OS === 'web' ? { cursor: 'pointer' } : {},
  interactiveHover: { opacity: 0.96 },
  interactiveFocus: { borderWidth: 2, borderColor: '#111827' },
  interactivePressed: { opacity: 0.9, transform: [{ scale: 0.985 }] },
  root: { flex: 1, backgroundColor: colors.background },
  content: { paddingBottom: 40 },

  header: { paddingTop: 28, paddingBottom: 32, paddingHorizontal: 24, alignItems: 'center', overflow: 'hidden', gap: 8 },
  hCircle1: { position: 'absolute', width: 200, height: 200, borderRadius: 100, backgroundColor: 'rgba(255,255,255,0.07)', top: -60, right: -40 },
  hCircle2: { position: 'absolute', width: 130, height: 130, borderRadius: 65, backgroundColor: 'rgba(255,255,255,0.05)', bottom: -20, left: -20 },
  headerIconWrap: { width: 64, height: 64, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 26, fontWeight: '900', color: '#fff' },
  headerSub: { fontSize: 14, color: 'rgba(255,255,255,0.8)', textAlign: 'center' },

  // Company card
  companyCard: { marginHorizontal: 16, marginTop: 16, backgroundColor: colors.white, borderRadius: radius.xl, padding: 16 },
  companyHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 },
  companyIconWrap: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  companyName: { fontSize: 17, fontWeight: '900', color: colors.dark },
  companyTagline: { fontSize: 12, color: colors.gray },
  companyDesc: { fontSize: 13, color: colors.darkMid, lineHeight: 20 },

  sectionHeader: { marginHorizontal: 16, marginTop: 20, marginBottom: 10 },

  // App card
  appCard: { flexDirection: 'row', alignItems: 'flex-start', gap: 14, backgroundColor: colors.white, borderRadius: radius.xl, marginHorizontal: 16, marginBottom: 10, padding: 16 },
  appCardCurrent: { borderWidth: 2, borderColor: colors.primary },
  appIconWrap: { width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  appInfo: { flex: 1 },
  appNameRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 3 },
  appName: { fontSize: 18, fontWeight: '900', color: colors.dark },
  statusBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: radius.full, paddingHorizontal: 8, paddingVertical: 3 },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontSize: 11, fontWeight: '700' },
  appTagline: { fontSize: 13, color: colors.primary, fontWeight: '600', marginBottom: 6 },
  appDesc: { fontSize: 13, color: colors.darkMid, lineHeight: 19, marginBottom: 10 },
  currentBadge: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  currentText: { fontSize: 12, color: colors.primary, fontWeight: '700' },
  notifyRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  notifyText: { fontSize: 12, color: colors.gray },

  // Contact
  contactCard: { marginHorizontal: 16, backgroundColor: colors.white, borderRadius: radius.xl, overflow: 'hidden' },
  contactItem: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderBottomWidth: 1, borderBottomColor: colors.border },
  contactIconWrap: { width: 36, height: 36, borderRadius: 11, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  contactInfo: { flex: 1 },
  contactLabel: { fontSize: 11, color: colors.gray, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.4 },
  contactValue: { fontSize: 14, color: colors.dark, fontWeight: '600' },
});
