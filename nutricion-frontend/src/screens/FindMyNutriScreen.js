import { Image, ImageBackground, Platform, Pressable, SafeAreaView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors, getThemeColors, radius, shadows } from '../theme';
import AppCard from '../components/ui/AppCard';
import { useAppTheme } from '../components/theme/AppThemeProvider';

const mascotSource = require('../../assets/mascot-nutria.png');

const OPTIONS = [
  {
    key: 'search',
    route: 'Discover',
    icon: 'search-outline',
    title: 'Buscar nutricionista',
    description: 'Filtrá por especialidad, ubicación y cobertura',
    gradient: ['#A855F7', '#7C3AED'],   // lila/violeta
    image: 'https://images.unsplash.com/photo-1559589689-577aabd1db4f?w=600&h=200&fit=crop&auto=format',
  },
  {
    key: 'map',
    route: 'NutritionistsMap',
    icon: 'map-outline',
    title: 'Ver en el mapa',
    description: 'Visualizá nutricionistas por zona y consultorio',
    gradient: colors.gradients.blue,
    image: 'https://images.unsplash.com/photo-1524661135-423995f22d0b?w=600&h=200&fit=crop&auto=format',
  },
];

const PATIENT_OPT = {
  key: 'tinder',
  route: 'RecommendedNutritionists',
  icon: 'heart-outline',
  title: 'Match ideal',
  description: 'Vista tipo Tinder con score de compatibilidad',
  gradient: colors.gradients.coral,
  image: 'https://images.unsplash.com/photo-1532938911079-1b06ac7ceec7?w=600&h=200&fit=crop&auto=format',
};

function ActionPressable({
  style,
  children,
  accessibilityRole = 'button',
  focusBorderColor = '#111827',
  ...props
}) {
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

export default function FindMyNutriScreen({ navigation, user }) {
  const { resolvedTheme, isDark } = useAppTheme();
  const themeColors = getThemeColors(resolvedTheme);
  const focusBorderColor = isDark ? themeColors.darkMid : '#111827';
  const headerGradient = isDark ? themeColors.gradients.indigo : ['#1e3c72', '#2a5298'];
  const options = [...OPTIONS, ...(user?.userType === 'patient' ? [PATIENT_OPT] : [])].map((option) => {
    if (option.key === 'map') {
      return { ...option, gradient: themeColors.gradients.blue };
    }
    if (option.key === 'tinder') {
      return { ...option, gradient: themeColors.gradients.coral };
    }
    return option;
  });

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: themeColors.background }]}>
      {/* Header — dark navy, clearly distinct from the green buttons */}
      <LinearGradient
        colors={headerGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.header}
      >
        {/* Decorative circles */}
        <View style={styles.circle1} />
        <View style={styles.circle2} />

        <View style={styles.headerRow}>
          <View style={styles.headerText}>
            <Text style={styles.headerTitle}>Encontrar mi nutri</Text>
            <Text style={styles.headerSub}>Elegí cómo querés buscar</Text>
          </View>
          {mascotSource ? (
            <Image source={mascotSource} style={styles.mascot} resizeMode="contain" />
          ) : (
            <View style={styles.mascotPlaceholder}>
              <Ionicons name="compass-outline" size={36} color="rgba(255,255,255,0.9)" />
            </View>
          )}
        </View>
      </LinearGradient>

      <View style={styles.content}>
        {options.map((opt) => (
          <ActionPressable
            key={opt.key}
            style={styles.cardWrapperPressable}
            focusBorderColor={focusBorderColor}
            onPress={() => navigation.navigate(opt.route)}
            accessibilityLabel={`Abrir opción ${opt.title}`}
          >
            <AppCard style={[styles.cardWrapper, { borderColor: themeColors.border, borderWidth: isDark ? 1 : 0 }]}>
              <ImageBackground
                source={{ uri: opt.image }}
                style={styles.card}
                imageStyle={styles.cardImage}
              >
                <LinearGradient
                  colors={[`${opt.gradient[0]}DD`, `${opt.gradient[1]}F5`]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={StyleSheet.absoluteFillObject}
                />
                <View style={styles.iconBg}>
                  <Ionicons name={opt.icon} size={30} color="#fff" />
                </View>
                <View style={styles.cardText}>
                  <Text style={styles.cardTitle}>{opt.title}</Text>
                  <Text style={styles.cardDesc}>{opt.description}</Text>
                </View>
                <Ionicons name="chevron-forward" size={24} color="rgba(255,255,255,0.8)" />
              </ImageBackground>
            </AppCard>
          </ActionPressable>
        ))}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },

  // Header
  header: {
    paddingTop: 36, paddingBottom: 60, paddingHorizontal: 28,
    overflow: 'hidden',
  },
  circle1: {
    position: 'absolute', width: 200, height: 200, borderRadius: 100,
    backgroundColor: 'rgba(255,255,255,0.06)', top: -50, right: -50,
  },
  circle2: {
    position: 'absolute', width: 140, height: 140, borderRadius: 70,
    backgroundColor: 'rgba(255,255,255,0.05)', bottom: 10, left: -40,
  },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerText: { flex: 1 },
  headerTitle: { fontSize: 30, fontWeight: '900', color: '#fff', marginBottom: 10 },
  headerSub: { fontSize: 16, color: 'rgba(255,255,255,0.75)', lineHeight: 22 },

  mascot: { width: 110, height: 110, marginLeft: 16 },
  mascotPlaceholder: {
    width: 80, height: 80, borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center', justifyContent: 'center',
    marginLeft: 16,
  },

  // Cards
  content: { padding: 24, gap: 20, marginTop: 0 },
  cardWrapperPressable: {},
  cardWrapper: { borderRadius: radius.xl, overflow: 'hidden', ...shadows.card },
  card: {
    flexDirection: 'row', alignItems: 'center',
    padding: 26, gap: 18, minHeight: 110,
    overflow: 'hidden',
  },
  cardImage: { borderRadius: radius.xl },
  iconBg: {
    width: 68, height: 68, borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center', justifyContent: 'center',
  },
  cardText: { flex: 1 },
  cardTitle: { fontSize: 20, fontWeight: '800', color: '#fff', marginBottom: 6 },
  cardDesc: { fontSize: 15, color: 'rgba(255,255,255,0.85)', lineHeight: 22 },
});
