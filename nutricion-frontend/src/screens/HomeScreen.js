import { Dimensions, Image, ImageBackground, Platform, Pressable, SafeAreaView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors, getThemeColors, radius, shadows } from '../theme';
import TestifyTechFooter from '../components/TestifyTechFooter';
import Badge from '../components/ui/Badge';
import PrimaryButton from '../components/ui/PrimaryButton';
import { useAppTheme } from '../components/theme/AppThemeProvider';

const mascotSource = require('../../assets/mascot-nutria.png');

const { width } = Dimensions.get('window');

const HERO_IMAGE_URI = 'https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=900&fit=crop&auto=format';

const STAT_ITEMS = [
  { value: '500+', label: 'Nutricionistas' },
  { value: '4.9★', label: 'Valoración' },
  { value: '10k+', label: 'Pacientes' },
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

export default function HomeScreen({ navigation }) {
  const { resolvedTheme, isDark } = useAppTheme();
  const themeColors = getThemeColors(resolvedTheme);
  const focusBorderColor = isDark ? themeColors.darkMid : '#111827';
  const heroGradient = isDark
    ? ['rgba(20,179,138,0.78)', 'rgba(8,53,44,0.95)']
    : ['rgba(0,200,150,0.82)', 'rgba(0,100,80,0.93)'];

  return (
    <View style={[styles.root, { backgroundColor: themeColors.background }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'light-content'} />

      {/* Hero con imagen de fondo */}
      <ImageBackground
        source={{ uri: HERO_IMAGE_URI }}
        style={styles.hero}
        imageStyle={styles.heroImage}
      >
        <LinearGradient
          colors={heroGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFillObject}
        />

        {/* Círculos decorativos */}
        <View style={styles.circle1} />
        <View style={styles.circle2} />

        <SafeAreaView style={styles.heroContent}>
          {/* Logo / Mascota */}
          <View style={styles.logoContainer}>
            {mascotSource ? (
              <Image source={mascotSource} style={styles.mascotImage} resizeMode="contain" />
            ) : (
              <View style={styles.logoIcon}>
                <Ionicons name="leaf-outline" size={40} color={themeColors.primary} />
              </View>
            )}
          </View>

          <Text style={styles.brand}>NutriMatch</Text>
          <Text style={styles.tagline}>Tu nutricionista ideal,{'\n'}a un tap de distancia</Text>

          {/* Stats row */}
          <View style={styles.statsRow}>
            {STAT_ITEMS.map((item, i) => (
              <View key={i} style={styles.statItem}>
                <Text style={styles.statValue}>{item.value}</Text>
                <Text style={styles.statLabel}>{item.label}</Text>
              </View>
            ))}
          </View>
        </SafeAreaView>
      </ImageBackground>

      {/* Sección de botones */}
      <View style={[styles.bottomSection, { backgroundColor: themeColors.white }]}>
        <Text style={[styles.welcomeText, { color: themeColors.gray }]}>Conectá con nutricionistas certificados</Text>

        <PrimaryButton
          label="Iniciar sesión"
          onPress={() => navigation.navigate('Login')}
          icon={<Ionicons name="log-in-outline" size={20} color="#fff" />}
          gradient={themeColors.gradients.green}
          style={styles.primaryButton}
        />

        <ActionPressable
          style={[
            styles.secondaryButton,
            { borderColor: themeColors.primary, backgroundColor: themeColors.primaryLight },
          ]}
          focusBorderColor={focusBorderColor}
          onPress={() => navigation.navigate('Register')}
          accessibilityRole="button"
          accessibilityLabel="Ir a crear cuenta"
        >
          <Ionicons name="person-add-outline" size={20} color={themeColors.primary} style={styles.btnIcon} />
          <Text style={[styles.secondaryButtonText, { color: themeColors.primary }]}>Crear cuenta gratis</Text>
        </ActionPressable>

        <View style={styles.features}>
          {['Búsqueda inteligente', 'Match personalizado', 'Turnos online'].map((f, i) => (
            <Badge
              key={i}
              label={f}
              icon={<Ionicons name="checkmark-circle-outline" size={14} color={themeColors.primary} />}
              backgroundColor={themeColors.primaryLight}
              color={themeColors.primaryDark}
              style={styles.featureBadge}
            />
          ))}
        </View>

        <TestifyTechFooter style={styles.footer} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.white,
  },
  hero: {
    flex: 0.55,
    position: 'relative',
    overflow: 'hidden',
  },
  heroImage: {
    resizeMode: 'cover',
  },
  circle1: {
    position: 'absolute',
    width: width * 0.8,
    height: width * 0.8,
    borderRadius: width * 0.4,
    backgroundColor: 'rgba(255,255,255,0.07)',
    top: -width * 0.3,
    right: -width * 0.2,
  },
  circle2: {
    position: 'absolute',
    width: width * 0.6,
    height: width * 0.6,
    borderRadius: width * 0.3,
    backgroundColor: 'rgba(255,255,255,0.05)',
    bottom: -width * 0.2,
    left: -width * 0.1,
  },
  heroContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  logoContainer: {
    marginBottom: 12,
  },
  logoIcon: {
    width: 72,
    height: 72,
    borderRadius: 20,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.card,
  },
  mascotImage: { width: 110, height: 110 },
  brand: {
    fontSize: 40,
    fontWeight: '900',
    color: '#fff',
    letterSpacing: -0.5,
    marginBottom: 8,
  },
  tagline: {
    fontSize: 18,
    color: 'rgba(255,255,255,0.92)',
    textAlign: 'center',
    lineHeight: 26,
    marginBottom: 24,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 20,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderRadius: radius.xl,
    paddingVertical: 14,
    paddingHorizontal: 24,
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 20,
    fontWeight: '800',
    color: '#fff',
  },
  statLabel: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 2,
  },
  bottomSection: {
    flex: 0.45,
    backgroundColor: colors.white,
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 0,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    marginTop: -20,
    ...shadows.card,
  },
  welcomeText: {
    fontSize: 17,
    color: colors.gray,
    textAlign: 'center',
    marginBottom: 16,
  },
  primaryButton: { minHeight: 52, marginBottom: 10 },
  btnIcon: {
    marginRight: 8,
  },
  secondaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 13,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
    marginBottom: 16,
  },
  secondaryButtonText: {
    color: colors.primary,
    fontSize: 17,
    fontWeight: '700',
  },
  features: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
  },
  featureBadge: { paddingVertical: 5, paddingHorizontal: 10 },
  footer: {
    marginTop: 8,
  },
});
