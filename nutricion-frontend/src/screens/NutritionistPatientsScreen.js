import { useCallback, useState } from 'react';
import { FlatList, Platform, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { apiRequest } from '../services/api';
import { showToast } from '../services/feedback';
import { getHttpErrorState } from '../services/httpErrors';
import { colors, getThemeColors, radius } from '../theme';
import { useAppTheme } from '../components/theme/AppThemeProvider';
import AppCard from '../components/ui/AppCard';
import EmptyState from '../components/ui/EmptyState';
import PrimaryButton from '../components/ui/PrimaryButton';
import ScreenErrorState from '../components/ui/ScreenErrorState';

const AVATAR_GRADIENTS = [
  ['#00C896', '#059669'],
  ['#A855F7', '#7C3AED'],
  ['#3B82F6', '#1D4ED8'],
  ['#F97316', '#EA580C'],
  ['#EC4899', '#BE185D'],
  ['#F59E0B', '#D97706'],
];

function getAvatarGradient(name) {
  return AVATAR_GRADIENTS[(name?.codePointAt(0) || 0) % AVATAR_GRADIENTS.length];
}

function formatRelativeDate(dateStr) {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  const diffDays = Math.floor((Date.now() - d.getTime()) / 86400000);
  if (diffDays === 0) return 'Hoy';
  if (diffDays === 1) return 'Ayer';
  if (diffDays < 7) return `Hace ${diffDays} días`;
  if (diffDays < 30) return `Hace ${Math.floor(diffDays / 7)} sem.`;
  if (diffDays < 365) return `Hace ${Math.floor(diffDays / 30)} mes.`;
  return d.toLocaleDateString('es-AR', { day: 'numeric', month: 'short', year: 'numeric' });
}

function isActive(dateStr) {
  if (!dateStr) return false;
  return (new Date() - new Date(dateStr)) < 30 * 86400000;
}

function ActionPressable({ style, children, accessibilityRole = 'button', focusBorderColor = '#111827', ...props }) {
  return (
    <Pressable
      {...props}
      accessibilityRole={accessibilityRole}
      style={({ hovered, focused, pressed }) => [
        style,
        styles.webCursor,
        hovered && styles.interactiveHover,
        focused && [styles.interactiveFocus, { borderColor: focusBorderColor }],
        pressed && styles.interactivePressed,
      ]}
    >
      {children}
    </Pressable>
  );
}

function PatientCard({ item, onPress, onPressLog, onPressPlans, themeColors, isDark, focusBorderColor }) {
  const initials = (item.name || 'P').charAt(0).toUpperCase();
  const gradient = getAvatarGradient(item.name);
  const active = isActive(item.lastAppointmentDate);
  const lastAppt = formatRelativeDate(item.lastAppointmentDate);
  const lastPlan = item.lastPlanTitle || null;

  return (
    <ActionPressable
      style={styles.cardPressable}
      onPress={onPress}
      focusBorderColor={focusBorderColor}
      accessibilityRole="none"
      accessibilityLabel={`Abrir historia clínica de ${item.name || 'paciente'}`}
    >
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
        <View style={styles.cardTop}>
          {/* Avatar */}
          <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.avatar}>
            <Text style={styles.avatarText}>{initials}</Text>
          </LinearGradient>

          {/* Info */}
          <View style={styles.info}>
            <View style={styles.nameRow}>
              <Text style={[styles.name, { color: themeColors.dark }]} numberOfLines={1}>{item.name}</Text>
              {active ? (
                <View style={styles.activeBadge}>
                  <View style={styles.activeDot} />
                  <Text style={styles.activeBadgeText}>Activo</Text>
                </View>
              ) : null}
            </View>
            <Text style={[styles.email, { color: themeColors.gray }]} numberOfLines={1}>{item.email}</Text>
            <View style={styles.tagsRow}>
              {item.age ? (
                <View style={[styles.tag, { backgroundColor: themeColors.background }]}>
                  <Ionicons name="person-outline" size={10} color={themeColors.gray} />
                  <Text style={[styles.tagText, { color: themeColors.gray }]}>{item.age} años</Text>
                </View>
              ) : null}
              {item.gender ? (
                <View style={[styles.tag, { backgroundColor: themeColors.background }]}>
                  <Text style={[styles.tagText, { color: themeColors.gray }]}>{item.gender}</Text>
                </View>
              ) : null}
              {item.patientInsurance ? (
                <View style={[styles.tag, { backgroundColor: themeColors.background }]}>
                  <Ionicons name="shield-outline" size={10} color={themeColors.gray} />
                  <Text style={[styles.tagText, { color: themeColors.gray }]}>{item.patientInsurance}</Text>
                </View>
              ) : null}
            </View>
          </View>

          <Ionicons name="chevron-forward" size={18} color={themeColors.grayMid} />
        </View>

        {/* Bottom strip */}
        <View style={[styles.cardBottom, { borderTopColor: themeColors.border }]}>
          {item.searchGoal ? (
            <View style={styles.bottomItem}>
              <Ionicons name="flag-outline" size={12} color={themeColors.primary} />
              <Text style={[styles.bottomText, { color: themeColors.darkMid }]} numberOfLines={1}>{item.searchGoal}</Text>
            </View>
          ) : null}
          {lastAppt ? (
            <View style={styles.bottomItem}>
              <Ionicons name="calendar-outline" size={12} color="#7C3AED" />
              <Text style={[styles.bottomText, { color: '#7C3AED' }]}>Último turno: {lastAppt}</Text>
            </View>
          ) : null}
          {lastPlan ? (
            <View style={styles.bottomItem}>
              <Ionicons name="document-text-outline" size={12} color="#F97316" />
              <Text style={[styles.bottomText, { color: '#F97316' }]} numberOfLines={1}>Plan: {lastPlan}</Text>
            </View>
          ) : null}
          <View style={[styles.bottomItem, styles.bottomItemRight]}>
            <Ionicons name="folder-open-outline" size={12} color={themeColors.primary} />
            <Text style={[styles.bottomText, { color: themeColors.primary, fontWeight: '700' }]}>Historia clínica</Text>
          </View>
        </View>

        {/* Quick actions strip */}
        <View style={[styles.foodLogStrip, { borderTopColor: themeColors.border }]}>
          <ActionPressable
            style={[styles.foodLogBtn, { backgroundColor: themeColors.primaryLight }]}
            onPress={(e) => { e.stopPropagation?.(); onPressLog?.(); }}
            focusBorderColor={focusBorderColor}
            accessibilityRole="button"
            accessibilityLabel={`Ver registro alimentario de ${item.name || 'paciente'}`}
          >
            <Text style={styles.foodLogIcon}>🥗</Text>
            <Text style={[styles.foodLogText, { color: themeColors.primary }]}>Registro</Text>
            <Ionicons name="chevron-forward" size={13} color={themeColors.primary} style={{ marginLeft: 'auto' }} />
          </ActionPressable>
          <ActionPressable
            style={[styles.foodLogBtn, { backgroundColor: '#FFF7ED', marginLeft: 8 }]}
            onPress={(e) => { e.stopPropagation?.(); onPressPlans?.(); }}
            focusBorderColor={focusBorderColor}
            accessibilityRole="button"
            accessibilityLabel={`Ver planes y recetas de ${item.name || 'paciente'}`}
          >
            <Text style={styles.foodLogIcon}>📋</Text>
            <Text style={[styles.foodLogText, { color: '#F97316' }]}>Planes y Recetas</Text>
            <Ionicons name="chevron-forward" size={13} color="#F97316" style={{ marginLeft: 'auto' }} />
          </ActionPressable>
        </View>
      </AppCard>
    </ActionPressable>
  );
}

export default function NutritionistPatientsScreen({ user }) {
  const { resolvedTheme, isDark } = useAppTheme();
  const themeColors = getThemeColors(resolvedTheme);
  const focusBorderColor = isDark ? themeColors.darkMid : '#111827';
  const navigation = useNavigation();
  const [patients, setPatients] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [filters, setFilters] = useState({ q: '', gender: '', patientInsurance: '', searchGoal: '', minAge: '', maxAge: '' });

  const buildQuery = () => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      const normalized = typeof value === 'string' ? value.trim() : '';
      if (normalized) params.set(key, normalized);
    });
    const query = params.toString();
    return query ? `?${query}` : '';
  };

  const loadPatients = async () => {
    if (user?.userType !== 'nutritionist') return;
    setIsLoading(true);
    try {
      setLoadError(null);
      const data = await apiRequest(`/nutritionists/${user.id}/patients${buildQuery()}`);
      setPatients(data.patients || []);
    } catch (error) {
      setLoadError(getHttpErrorState(error, 'No se pudieron cargar pacientes'));
      showToast({
        type: 'error',
        title: 'No se pudieron cargar pacientes',
        message: error instanceof Error ? error.message : 'Intentá nuevamente.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadPatients();
    setRefreshing(false);
  };

  useFocusEffect(useCallback(() => { loadPatients(); }, [user?.id, user?.userType]));

  const clearFilters = () => {
    setFilters({ q: '', gender: '', patientInsurance: '', searchGoal: '', minAge: '', maxAge: '' });
    setTimeout(() => { loadPatients(); }, 0);
  };

  if (user?.userType !== 'nutritionist') {
    return (
      <SafeAreaView style={[styles.root, { backgroundColor: themeColors.background }]}>
        <EmptyState
          icon="medkit-outline"
          title="Solo para nutricionistas"
          description="Esta pantalla está disponible únicamente para cuentas profesionales."
          ctaLabel="Volver al inicio"
          onCta={() => navigation.navigate('Dashboard')}
          secondaryLabel={user?.userType === 'patient' ? 'Buscar nutricionista' : undefined}
          onSecondary={user?.userType === 'patient' ? () => navigation.navigate('Discover') : undefined}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: themeColors.background }]}>
      <FlatList
        data={patients}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshing={refreshing}
        onRefresh={onRefresh}
        ListHeaderComponent={
          <>
            <LinearGradient colors={themeColors.gradients.green} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.header}>
              <View style={styles.hCircle} />
              <View style={styles.headerInner}>
                <View style={styles.headerIconWrap}>
                  <Ionicons name="people-outline" size={24} color="#fff" />
                </View>
                <View>
                  <Text style={styles.headerTitle}>Mis Pacientes</Text>
                  <Text style={styles.headerSub}>
                    {isLoading ? 'Cargando...' : `${patients.length} paciente${patients.length === 1 ? '' : 's'}`}
                  </Text>
                </View>
              </View>
            </LinearGradient>

            <AppCard
              style={[
                styles.filtersCard,
                {
                  backgroundColor: themeColors.white,
                  borderColor: themeColors.border,
                  borderWidth: isDark ? 1 : 0,
                },
              ]}
            >
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filtersRow}>
                <TextInput style={[styles.input, styles.searchInput, { borderColor: themeColors.border, backgroundColor: themeColors.background, color: themeColors.dark }]} placeholder="Nombre o email" placeholderTextColor={themeColors.grayMid} value={filters.q} onChangeText={(v) => setFilters((p) => ({ ...p, q: v }))} />
                <TextInput style={[styles.input, styles.smallInput, { borderColor: themeColors.border, backgroundColor: themeColors.background, color: themeColors.dark }]} placeholder="Género" placeholderTextColor={themeColors.grayMid} value={filters.gender} onChangeText={(v) => setFilters((p) => ({ ...p, gender: v }))} />
                <TextInput style={[styles.input, styles.mediumInput, { borderColor: themeColors.border, backgroundColor: themeColors.background, color: themeColors.dark }]} placeholder="Obra social" placeholderTextColor={themeColors.grayMid} value={filters.patientInsurance} onChangeText={(v) => setFilters((p) => ({ ...p, patientInsurance: v }))} />
                <TextInput style={[styles.input, styles.mediumInput, { borderColor: themeColors.border, backgroundColor: themeColors.background, color: themeColors.dark }]} placeholder="Objetivo" placeholderTextColor={themeColors.grayMid} value={filters.searchGoal} onChangeText={(v) => setFilters((p) => ({ ...p, searchGoal: v }))} />
                <TextInput style={[styles.input, styles.ageInput, { borderColor: themeColors.border, backgroundColor: themeColors.background, color: themeColors.dark }]} placeholder="Edad min" placeholderTextColor={themeColors.grayMid} value={filters.minAge} onChangeText={(v) => setFilters((p) => ({ ...p, minAge: v }))} keyboardType="numeric" />
                <TextInput style={[styles.input, styles.ageInput, { borderColor: themeColors.border, backgroundColor: themeColors.background, color: themeColors.dark }]} placeholder="Edad max" placeholderTextColor={themeColors.grayMid} value={filters.maxAge} onChangeText={(v) => setFilters((p) => ({ ...p, maxAge: v }))} keyboardType="numeric" />
              </ScrollView>
              <View style={styles.actions}>
                <PrimaryButton
                  label="Buscar"
                  icon={<Ionicons name="search-outline" size={14} color="#fff" />}
                  onPress={loadPatients}
                  gradient={themeColors.gradients.green}
                  style={styles.applyButton}
                />
                <ActionPressable
                  style={[styles.clearBtn, { borderColor: themeColors.border }]}
                  onPress={clearFilters}
                  focusBorderColor={focusBorderColor}
                  accessibilityRole="button"
                  accessibilityLabel="Limpiar filtros"
                >
                  <Text style={[styles.clearText, { color: themeColors.darkMid }]}>Limpiar</Text>
                </ActionPressable>
              </View>
            </AppCard>
          </>
        }
        renderItem={({ item }) => (
          <PatientCard
            item={item}
            themeColors={themeColors}
            isDark={isDark}
            focusBorderColor={focusBorderColor}
            onPress={() => navigation.navigate('NutritionistPatientWorkspace', { patient: item })}
            onPressLog={() => navigation.navigate('PatientFoodLog', { patient: item })}
            onPressPlans={() => navigation.navigate('PatientPlansRecipes', { patient: item })}
          />
        )}
        ListEmptyComponent={
          !isLoading && loadError ? (
            <ScreenErrorState
              title={loadError.title}
              description={loadError.description}
              icon={loadError.icon}
              retryLabel={loadError.retryLabel}
              onRetry={loadPatients}
              secondaryLabel="Volver al inicio"
              onSecondary={() => navigation.navigate('Dashboard')}
            />
          ) : !isLoading ? (
            <EmptyState
              icon="people-outline"
              title="No encontramos pacientes"
              description="Probá ajustando los filtros de búsqueda."
              ctaLabel="Limpiar filtros"
              onCta={clearFilters}
              secondaryLabel="Ver invitaciones"
              onSecondary={() => navigation.navigate('Invitations')}
            />
          ) : null
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  webCursor: Platform.OS === 'web' ? { cursor: 'pointer' } : {},
  interactiveHover: { opacity: 0.96 },
  interactiveFocus: { borderWidth: 2, borderColor: '#111827' },
  interactivePressed: { opacity: 0.9, transform: [{ scale: 0.985 }] },
  root: { flex: 1, backgroundColor: colors.background },
  list: { paddingBottom: 24 },

  // Header
  header: { paddingTop: 24, paddingBottom: 32, paddingHorizontal: 24, overflow: 'hidden' },
  hCircle: { position: 'absolute', width: 180, height: 180, borderRadius: 90, backgroundColor: 'rgba(255,255,255,0.07)', top: -60, right: -40 },
  headerInner: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  headerIconWrap: { width: 52, height: 52, borderRadius: 17, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 22, fontWeight: '900', color: '#fff' },
  headerSub: { fontSize: 13, color: 'rgba(255,255,255,0.85)', marginTop: 2 },

  // Filters
  filtersCard: { backgroundColor: colors.white, marginHorizontal: 16, marginBottom: 12, borderRadius: radius.xl, padding: 14 },
  filtersRow: { gap: 8, paddingBottom: 8 },
  input: { borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: 10, paddingVertical: 8, backgroundColor: colors.white, color: colors.dark, fontSize: 13 },
  searchInput: { minWidth: 200 },
  smallInput: { minWidth: 110 },
  mediumInput: { minWidth: 150 },
  ageInput: { minWidth: 85 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 4 },
  applyButton: { flex: 1 },
  clearBtn: { flex: 1, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.md, paddingVertical: 10 },
  clearText: { color: colors.darkMid, fontWeight: '700', fontSize: 13 },

  // Patient card
  cardPressable: { marginHorizontal: 16, marginBottom: 10 },
  card: { backgroundColor: colors.white, borderRadius: radius.xl, overflow: 'hidden' },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  avatar: { width: 50, height: 50, borderRadius: 17, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  avatarText: { fontSize: 22, fontWeight: '900', color: '#fff' },
  info: { flex: 1, minWidth: 0 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 2 },
  name: { fontSize: 16, fontWeight: '800', color: colors.dark, flex: 1 },
  activeBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#DCFCE7', borderRadius: radius.full, paddingHorizontal: 8, paddingVertical: 3 },
  activeDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#16A34A' },
  activeBadgeText: { fontSize: 10, fontWeight: '700', color: '#16A34A' },
  email: { fontSize: 12, color: colors.gray, marginBottom: 6 },
  tagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: colors.background, borderRadius: radius.full, paddingHorizontal: 8, paddingVertical: 3 },
  tagText: { fontSize: 11, color: colors.gray, fontWeight: '600' },

  // Card bottom strip
  cardBottom: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 14, paddingBottom: 12, paddingTop: 4, borderTopWidth: 1, borderTopColor: colors.border },
  bottomItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  bottomItemRight: { marginLeft: 'auto' },
  bottomText: { fontSize: 12, color: colors.darkMid },

  // Food log strip
  foodLogStrip: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: colors.border, paddingHorizontal: 10, paddingBottom: 10, paddingTop: 6 },
  foodLogBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 7, borderRadius: radius.lg, paddingHorizontal: 12, paddingVertical: 8 },
  foodLogIcon: { fontSize: 14 },
  foodLogText: { fontSize: 12, fontWeight: '700' },

  // Empty
  empty: { alignItems: 'center', paddingTop: 60, gap: 12 },
  emptyText: { color: colors.gray, fontSize: 14 },
});
