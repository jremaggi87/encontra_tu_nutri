import { useCallback, useMemo, useState } from 'react';
import { Image, Platform, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { colors, getThemeColors, radius } from '../theme';
import TestifyTechFooter from '../components/TestifyTechFooter';
import AppCard from '../components/ui/AppCard';
import PrimaryButton from '../components/ui/PrimaryButton';
import { useAppTheme } from '../components/theme/AppThemeProvider';
import {
  DEFAULT_NUTRITIONIST_MODULES,
  getNutritionistModules,
} from '../services/nutritionistModulesStorage';

const mascotSource = require('../../assets/mascot-nutria.png');

const PATIENT_ITEMS = [
  { label: 'Encontrar a mi nutri', route: 'FindMyNutri', icon: 'compass-outline', gradient: colors.gradients.green },
  { label: 'Mis Nutricionistas', route: 'MyNutritionists', icon: 'people-outline', gradient: colors.gradients.blue },
  { label: 'Mis Registros', route: 'FoodLog', icon: 'journal-outline', gradient: colors.gradients.teal },
  { label: 'Análisis Clínicos', route: 'LabResults', icon: 'flask-outline', gradient: colors.gradients.purple },
  { label: 'Recordatorios', route: 'Reminders', icon: 'notifications-outline', gradient: colors.gradients.teal },
  { label: 'Planes y Recetas', route: 'PatientPlansRecipes', icon: 'document-text-outline', gradient: colors.gradients.teal },
  { label: 'Material educativo', route: 'PatientEducationMaterials', icon: 'book-outline', gradient: colors.gradients.green },
  { label: 'Educación Nutricional', route: 'NutritionalEducation', icon: 'school-outline', gradient: colors.gradients.green },
];

const NUTRITIONIST_ITEMS = [
  { label: 'Invitaciones', route: 'Invitations', icon: 'heart-outline', gradient: colors.gradients.coral, moduleKey: 'invitations' },
  { label: 'Mi Disponibilidad', route: 'NutritionistAvailability', icon: 'time-outline', gradient: colors.gradients.purple, moduleKey: 'availability' },
  { label: 'Mis Pacientes', route: 'NutritionistPatients', icon: 'medkit-outline', gradient: colors.gradients.green, moduleKey: 'patients' },
  { label: 'Planes y Recetas', route: 'NutritionistContentLibrary', icon: 'bookmarks-outline', gradient: colors.gradients.indigo, moduleKey: 'content_library' },
  { label: 'Material educativo', route: 'NutritionistEducationMaterials', icon: 'library-outline', gradient: colors.gradients.teal, moduleKey: 'education_materials' },
  { label: 'Sugerencias de app', route: 'NutritionistProductFeedback', icon: 'chatbox-ellipses-outline', gradient: colors.gradients.indigo, moduleKey: 'product_feedback' },
  { label: 'Herramientas', route: 'NutritionistTools', icon: 'construct-outline', gradient: colors.gradients.purple, moduleKey: 'tools' },
  { label: 'Finanzas', route: 'NutritionistFinance', icon: 'wallet-outline', gradient: colors.gradients.green, moduleKey: 'finance' },
  { label: 'Suscripciones', route: 'NutritionistSubscription', icon: 'card-outline', gradient: colors.gradients.indigo, moduleKey: 'subscriptions' },
  { label: 'Recordatorios', route: 'NutritionistReminderSettings', icon: 'mail-open-outline', gradient: colors.gradients.teal, moduleKey: 'reminders' },
  { label: 'Consultorios', route: 'ConsultorioMarketplace', icon: 'business-outline', gradient: colors.gradients.coral, moduleKey: 'consultorio_marketplace' },
  { label: 'Mis Consultorios', route: 'ConsultorioMyListings', icon: 'storefront-outline', gradient: colors.gradients.blue, moduleKey: 'consultorio_marketplace' },
  { label: 'Insumos', route: 'Inventory', icon: 'cube-outline', gradient: colors.gradients.gold, moduleKey: 'inventory' },
  { label: 'Módulos de la app', route: 'NutritionistModules', icon: 'options-outline', gradient: colors.gradients.blue },
];

const COMMON_ITEMS = [
  { label: 'Mis Turnos', route: 'Appointments', icon: 'calendar-outline', gradient: colors.gradients.purple, moduleKey: 'appointments' },
  { label: 'Otras Apps', route: 'OtherApps', icon: 'apps-outline', gradient: ['#1e3c72', '#2a5298'] },
  { label: 'Conversaciones', route: 'Conversations', icon: 'chatbubbles-outline', gradient: colors.gradients.indigo },
  { label: 'Notificaciones', route: 'Notifications', icon: 'notifications-outline', gradient: colors.gradients.orange },
  { label: 'Mi Perfil', route: 'Profile', icon: 'person-outline', gradient: colors.gradients.blue },
  { label: 'Centro de ayuda', route: 'Help', icon: 'help-buoy-outline', gradient: colors.gradients.teal },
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

function MenuGroup({ title, items, navigation, themeColors, isDark, focusBorderColor }) {
  return (
    <View style={styles.group}>
      <Text style={[styles.groupTitle, { color: themeColors.gray }]}>{title}</Text>
      {items.map((item) => (
        <ActionPressable
          key={item.route}
          style={styles.itemPressable}
          focusBorderColor={focusBorderColor}
          onPress={() => navigation.navigate(item.route)}
          accessibilityRole="button"
          accessibilityLabel={`Ir a ${item.label}`}
        >
          <AppCard
            style={[
              styles.itemCard,
              {
                backgroundColor: themeColors.white,
                borderColor: themeColors.border,
                borderWidth: isDark ? 1 : 0,
              },
            ]}
          >
            <LinearGradient
              colors={item.gradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.itemIcon}
            >
              <Ionicons name={item.icon} size={20} color="#fff" />
            </LinearGradient>
            <Text style={[styles.itemText, { color: themeColors.dark }]}>{item.label}</Text>
            <Ionicons name="chevron-forward" size={18} color={themeColors.grayMid} />
          </AppCard>
        </ActionPressable>
      ))}
    </View>
  );
}

export default function MenuScreen({ navigation, user, onLogout }) {
  const { resolvedTheme, isDark } = useAppTheme();
  const themeColors = getThemeColors(resolvedTheme);
  const focusBorderColor = isDark ? themeColors.darkMid : '#111827';
  const isPatient = user?.userType === 'patient';
  const isNutri = user?.userType === 'nutritionist';
  const initial = (user?.name || 'U').charAt(0).toUpperCase();
  const [nutriModules, setNutriModules] = useState(DEFAULT_NUTRITIONIST_MODULES);

  useFocusEffect(
    useCallback(() => {
      let isMounted = true;
      const loadModules = async () => {
        if (!isNutri || !user?.id) return;
        try {
          const current = await getNutritionistModules(user.id);
          if (isMounted) {
            setNutriModules(current);
          }
        } catch {
          if (isMounted) {
            setNutriModules(DEFAULT_NUTRITIONIST_MODULES);
          }
        }
      };
      loadModules();
      return () => {
        isMounted = false;
      };
    }, [isNutri, user?.id])
  );

  const nutritionistItems = useMemo(
    () =>
      NUTRITIONIST_ITEMS.filter((item) =>
        item.moduleKey ? nutriModules[item.moduleKey] !== false : true
      ),
    [nutriModules]
  );

  const commonItems = useMemo(
    () =>
      COMMON_ITEMS.filter((item) =>
        isNutri && item.moduleKey ? nutriModules[item.moduleKey] !== false : true
      ),
    [isNutri, nutriModules]
  );

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: themeColors.background }]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <LinearGradient
          colors={themeColors.gradients.green}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.header}
        >
          <View style={styles.circle1} />
          <View style={styles.circle2} />
          <View style={styles.headerContent}>
            <View style={styles.avatarWrapper}>
              {user?.photoUrl ? (
                <Image source={{ uri: user.photoUrl }} style={styles.avatarPhoto} resizeMode="cover" />
              ) : (
                <View style={styles.avatarInitial}>
                  <Text style={styles.avatarInitialText}>{initial}</Text>
                </View>
              )}
            </View>
            <View style={styles.headerInfo}>
              <Text style={styles.userName}>{user?.name || 'Usuario'}</Text>
              <Text style={styles.userEmail}>{user?.email || ''}</Text>
              <View
                style={[
                  styles.roleBadge,
                  { backgroundColor: isDark ? '#111827' : '#FFFFFF', borderColor: isDark ? themeColors.border : 'transparent', borderWidth: isDark ? 1 : 0 },
                ]}
              >
                <Ionicons name={isPatient ? 'person-outline' : 'medkit-outline'} size={12} color={themeColors.primary} />
                <Text style={[styles.roleText, { color: themeColors.primary }]}>{isPatient ? 'Paciente' : 'Nutricionista'}</Text>
              </View>
            </View>
            <Image source={mascotSource} style={styles.mascot} resizeMode="contain" />
          </View>
        </LinearGradient>

        {/* Inicio rápido */}
        <PrimaryButton
          label="Ir al inicio"
          onPress={() => navigation.navigate('Dashboard')}
          icon={<Ionicons name="home-outline" size={20} color="#fff" />}
          gradient={themeColors.gradients.green}
          style={styles.homePrimaryButton}
        />

        {/* Role-specific items */}
        {isPatient && (
          <MenuGroup
            title="Para pacientes"
            items={PATIENT_ITEMS}
            navigation={navigation}
            themeColors={themeColors}
            isDark={isDark}
            focusBorderColor={focusBorderColor}
          />
        )}
        {isNutri && (
          <MenuGroup
            title="Para nutricionistas"
            items={nutritionistItems}
            navigation={navigation}
            themeColors={themeColors}
            isDark={isDark}
            focusBorderColor={focusBorderColor}
          />
        )}
        <MenuGroup
          title="General"
          items={commonItems}
          navigation={navigation}
          themeColors={themeColors}
          isDark={isDark}
          focusBorderColor={focusBorderColor}
        />

        {/* Logout */}
        <View style={styles.group}>
          <ActionPressable
            style={styles.logoutPressable}
            focusBorderColor={focusBorderColor}
            onPress={onLogout}
            accessibilityRole="button"
            accessibilityLabel="Cerrar sesión"
          >
            <AppCard
              style={[
                styles.logoutCard,
                {
                  backgroundColor: isDark ? '#3F1D1D' : '#FFF5F5',
                  borderColor: isDark ? '#7F1D1D' : '#FEE2E2',
                  borderWidth: 1.5,
                },
              ]}
            >
              <View
                style={[
                  styles.logoutIcon,
                  { backgroundColor: isDark ? '#7F1D1D' : '#FEE2E2' },
                ]}
              >
                <Ionicons name="log-out-outline" size={20} color={themeColors.error} />
              </View>
              <Text style={[styles.logoutText, { color: themeColors.error }]}>Cerrar sesión</Text>
              <Ionicons name="chevron-forward" size={18} color={themeColors.error} />
            </AppCard>
          </ActionPressable>
        </View>

        <TestifyTechFooter style={styles.footerSpacing} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  scroll: { paddingBottom: 24 },

  // Header
  header: { paddingTop: 24, paddingBottom: 36, paddingHorizontal: 24, overflow: 'hidden' },
  circle1: { position: 'absolute', width: 200, height: 200, borderRadius: 100, backgroundColor: 'rgba(255,255,255,0.07)', top: -60, right: -40 },
  circle2: { position: 'absolute', width: 130, height: 130, borderRadius: 65, backgroundColor: 'rgba(255,255,255,0.05)', bottom: -20, left: -20 },
  headerContent: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatarWrapper: { flexShrink: 0 },
  avatarPhoto: { width: 64, height: 64, borderRadius: 22, borderWidth: 3, borderColor: 'rgba(255,255,255,0.8)' },
  avatarInitial: { width: 64, height: 64, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.25)', alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: 'rgba(255,255,255,0.5)' },
  avatarInitialText: { fontSize: 28, fontWeight: '900', color: '#fff' },
  headerInfo: { flex: 1 },
  userName: { fontSize: 20, fontWeight: '900', color: '#fff' },
  userEmail: { fontSize: 12, color: 'rgba(255,255,255,0.75)', marginTop: 2 },
  roleBadge: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 6, backgroundColor: '#fff', alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.full },
  roleText: { fontSize: 12, fontWeight: '700', color: colors.primary },
  mascot: { width: 70, height: 70, flexShrink: 0 },

  // Home button
  homePrimaryButton: { marginHorizontal: 16, marginTop: 16, minHeight: 52 },

  // Groups
  group: { marginHorizontal: 16, marginTop: 20 },
  groupTitle: { fontSize: 13, fontWeight: '700', color: colors.gray, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 10, marginLeft: 2 },
  itemPressable: { marginBottom: 8 },
  itemCard: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    backgroundColor: colors.white, borderRadius: radius.xl,
    padding: 16,
  },
  itemIcon: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  itemText: { flex: 1, fontSize: 16, color: colors.dark, fontWeight: '600' },

  // Logout
  logoutPressable: {},
  logoutCard: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    backgroundColor: '#FFF5F5', borderRadius: radius.xl,
    padding: 16, borderWidth: 1.5, borderColor: '#FEE2E2',
  },
  logoutIcon: { width: 42, height: 42, borderRadius: 14, backgroundColor: '#FEE2E2', alignItems: 'center', justifyContent: 'center' },
  logoutText: { flex: 1, fontSize: 16, color: colors.error, fontWeight: '700' },

  footerSpacing: { marginTop: 8 },
});
