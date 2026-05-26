import { useEffect, useState } from 'react';
import { FlatList, Image, Pressable, SafeAreaView, StyleSheet, Text, TextInput, View, useWindowDimensions, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { apiRequest } from '../services/api';
import { INSURANCE_OPTIONS } from '../services/insuranceOptions';
import { SPECIALTY_OPTIONS } from '../services/profileOptions';
import { colors, getThemeColors, radius, shadows } from '../theme';
import { showToast } from '../services/feedback';
import EmptyState from '../components/ui/EmptyState';
import { SkeletonCard } from '../components/ui/Skeleton';
import ScreenErrorState from '../components/ui/ScreenErrorState';
import AppCard from '../components/ui/AppCard';
import Badge from '../components/ui/Badge';
import PrimaryButton from '../components/ui/PrimaryButton';
import { getHttpErrorState } from '../services/httpErrors';
import { useAppTheme } from '../components/theme/AppThemeProvider';

const mascotSource = require('../../assets/mascot-nutria.png');

function getMatchFeedbackFromError(error) {
  if (error?.status === 401) {
    return {
      title: 'Sesión vencida',
      message: 'Tu sesión expiró. Cerrá sesión y volvé a ingresar para enviar la solicitud.',
    };
  }
  if (error?.status === 409) {
    return {
      title: 'Solicitud ya enviada',
      message: 'Ya habías enviado una invitación pendiente a este nutricionista.',
    };
  }
  if (error?.status === 403) {
    return {
      title: 'Acción no permitida',
      message: 'Solo los pacientes pueden enviar solicitudes de match.',
    };
  }
  return {
    title: 'No se pudo enviar la solicitud',
    message: error instanceof Error ? error.message : 'Intentá nuevamente en unos segundos.',
  };
}

function FilterChip({ label, active, onPress, themeColors, isDark, focusBorderColor }) {
  return (
    <Pressable
      style={({ hovered, focused, pressed }) => [
        styles.chip,
        {
          borderColor: active ? (isDark ? '#A78BFA' : '#A855F7') : themeColors.border,
          backgroundColor: active ? (isDark ? '#312E81' : '#F3E8FF') : themeColors.white,
        },
        styles.webCursor,
        hovered && styles.interactiveHover,
        focused && [styles.interactiveFocus, { borderColor: focusBorderColor }],
        pressed && styles.interactivePressed,
      ]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Filtrar por ${label}`}
    >
      <Text style={[styles.chipText, { color: active ? (isDark ? '#C4B5FD' : '#7C3AED') : themeColors.gray }]}>{label}</Text>
    </Pressable>
  );
}

function NutritionistCard({ item, onMatch, onSchedule, onProfile, onMyNutris, themeColors, isDark, focusBorderColor }) {
  const initials = (item.name || 'N').charAt(0).toUpperCase();
  const hasInsurance = Array.isArray(item.insuranceOptions) && item.insuranceOptions.length > 0;
  const insuranceSuffix = hasInsurance && item.insuranceOptions.length > 2 ? '…' : '';
  const insuranceText = hasInsurance
    ? item.insuranceOptions.slice(0, 2).join(', ') + insuranceSuffix
    : 'Solo particular';

  return (
    <AppCard style={styles.card}>
      {/* Card top: avatar + info + price badge */}
      <View style={styles.cardTop}>
        <View style={styles.avatarWrap}>
          {item.photoUrl ? (
            <Image source={{ uri: item.photoUrl }} style={styles.avatarImg} resizeMode="cover" />
          ) : (
            <LinearGradient
              colors={['#A855F7', '#7C3AED']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.avatarGradient}
            >
              <Text style={styles.avatarText}>{initials}</Text>
            </LinearGradient>
          )}
        </View>

        <View style={styles.cardInfo}>
          <Text style={[styles.cardName, { color: themeColors.dark }]}>{item.name}</Text>
          {item.specialty ? (
            <View style={styles.specialtyRow}>
              <Ionicons name="medical-outline" size={13} color="#A855F7" />
              <Text style={styles.specialtyText}>{item.specialty}</Text>
            </View>
          ) : null}
          <View style={styles.badgesRow}>
            {typeof item.compatibilityScore === 'number' ? (
              <Badge
                label={`${item.compatibilityScore}%`}
                icon={<Ionicons name="flash-outline" size={11} color={themeColors.primary} />}
                backgroundColor={isDark ? '#1E3A8A' : '#EFF6FF'}
                color={themeColors.primary}
              />
            ) : null}
            {item.averageRating ? (
              <Badge
                label={`${Number(item.averageRating).toFixed(1)}${item.totalRatings ? ` (${item.totalRatings})` : ''}`}
                icon={<Ionicons name="star-outline" size={11} color="#D97706" />}
                backgroundColor={isDark ? '#3F2A17' : '#FEF3C7'}
                color="#D97706"
              />
            ) : null}
          </View>
        </View>

        {item.consultationPrice ? (
          <View style={styles.priceBadge}>
            <Text style={styles.priceCurrency}>$</Text>
            <Text style={styles.priceValue}>{item.consultationPrice}</Text>
          </View>
        ) : null}
      </View>

      {/* Meta row */}
      <View style={styles.metaGrid}>
        {item.address ? (
          <View style={styles.metaItem}>
            <Ionicons name="location-outline" size={13} color={themeColors.gray} />
            <Text style={[styles.metaText, { color: themeColors.darkMid }]} numberOfLines={1}>{item.address}</Text>
          </View>
        ) : null}
        <View style={styles.metaItem}>
          <Ionicons name="shield-checkmark-outline" size={13} color={themeColors.gray} />
          <Text style={[styles.metaText, { color: themeColors.darkMid }]} numberOfLines={1}>{insuranceText}</Text>
        </View>
      </View>

      {/* Actions */}
      <View style={styles.cardActions}>
        {item.isMatched ? (
          <>
            <View style={[styles.matchedBadge, { backgroundColor: '#D1FAE5' }]}>
              <Ionicons name="checkmark-circle" size={14} color="#059669" />
              <Text style={[styles.matchedBadgeText, { color: '#065F46' }]}>Ya estás en contacto</Text>
            </View>
            <PrimaryButton
              label="Agendar"
              onPress={() => onSchedule(item)}
              icon={<Ionicons name="calendar-outline" size={15} color="#fff" />}
              gradient={colors.gradients.blue}
              style={styles.actionPrimaryButton}
            />
            <PrimaryButton
              label="Mis Nutris"
              onPress={onMyNutris}
              icon={<Ionicons name="people-outline" size={15} color="#fff" />}
              gradient={colors.gradients.green}
              style={styles.actionPrimaryButton}
            />
          </>
        ) : (
          <PrimaryButton
            label="Invitar"
            onPress={() => onMatch(item.id)}
            icon={<Ionicons name="heart-outline" size={15} color="#fff" />}
            gradient={colors.gradients.coral}
            style={styles.actionPrimaryButton}
          />
        )}

        <Pressable
            style={({ hovered, focused, pressed }) => [
              styles.profileWrap,
              styles.webCursor,
              hovered && styles.interactiveHover,
              focused && [styles.interactiveFocus, { borderColor: focusBorderColor }],
              pressed && styles.interactivePressed,
            ]}
          onPress={() => onProfile(item)}
          accessibilityRole="button"
          accessibilityLabel={`Ver perfil de ${item.name}`}
        >
          <View style={[styles.profileBtn, { borderColor: isDark ? '#A78BFA' : '#A855F7' }]}>
            <Ionicons name="person-outline" size={15} color="#7C3AED" />
            <Text style={styles.profileBtnText}>Ver perfil</Text>
          </View>
        </Pressable>
      </View>
    </AppCard>
  );
}

export default function DiscoverScreen({ user, navigation }) {
  const { resolvedTheme, isDark } = useAppTheme();
  const themeColors = getThemeColors(resolvedTheme);
  const focusBorderColor = isDark ? themeColors.darkMid : '#111827';
  const { width } = useWindowDimensions();
  const contentMaxWidth = width >= 1200 ? 1040 : width >= 992 ? 920 : '100%';
  const [location, setLocation] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [receivesInsurance, setReceivesInsurance] = useState('any');
  const [insuranceProvider, setInsuranceProvider] = useState('any');
  const [sortBy, setSortBy] = useState('compatibility');
  const [nutritionists, setNutritionists] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [loadError, setLoadError] = useState(null);

  const loadNutritionists = async () => {
    setIsLoading(true);
    try {
      setLoadError(null);
      const params = new URLSearchParams();
      if (location.trim()) params.set('location', location.trim());
      if (specialty) params.set('specialty', specialty);
      if (maxPrice.trim()) params.set('maxPrice', maxPrice.trim());
      if (receivesInsurance !== 'any') params.set('receivesInsurance', receivesInsurance);
      if (insuranceProvider !== 'any') params.set('insuranceProvider', insuranceProvider);
      if (sortBy) params.set('sortBy', sortBy);
      if (user?.userType === 'patient' && user?.id) params.set('patientId', user.id);
      const query = params.toString() ? `?${params.toString()}` : '';
      const data = await apiRequest(`/nutritionists/search${query}`);
      setNutritionists(data.nutritionists || []);
    } catch (error) {
      setLoadError(getHttpErrorState(error, 'No se pudo buscar nutricionistas'));
      showToast({
        type: 'error',
        title: 'No se pudo buscar',
        message: error instanceof Error ? error.message : 'Intentá nuevamente.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadNutritionists();
    setRefreshing(false);
  };

  useEffect(() => { loadNutritionists(); }, []);

  const handleMatch = async (nutritionistId) => {
    try {
      await apiRequest('/matches/invite', {
        method: 'POST',
        body: JSON.stringify({ patientId: user.id, nutritionistId }),
      });
      showToast({
        type: 'success',
        title: 'Solicitud enviada',
        message: 'Te avisaremos cuando el nutricionista la acepte.',
      });
    } catch (error) {
      const feedback = getMatchFeedbackFromError(error);
      showToast({ type: 'error', title: feedback.title, message: feedback.message });
    }
  };

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: themeColors.background }]}>
      <FlatList
        data={nutritionists}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        refreshing={refreshing}
        onRefresh={onRefresh}
        ListHeaderComponent={
          <View>
            {/* Header */}
            <LinearGradient
              colors={isDark ? ['#6D28D9', '#4C1D95'] : ['#A855F7', '#7C3AED']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.header}
            >
              <View style={styles.hCircle1} />
              <View style={styles.hCircle2} />
              <View style={styles.headerRow}>
                <View style={styles.headerText}>
                  <Text style={styles.headerTitle}>Buscar nutricionista</Text>
                  <Text style={styles.headerSub}>
                    {isLoading ? 'Buscando...' : `${nutritionists.length} perfil${nutritionists.length === 1 ? '' : 'es'} disponibles`}
                  </Text>
                </View>
                <Image source={mascotSource} style={styles.mascot} resizeMode="contain" />
              </View>

              {/* Quick search bar */}
              <View
                style={[
                  styles.searchBar,
                  {
                    backgroundColor: themeColors.white,
                    borderColor: themeColors.border,
                    borderWidth: isDark ? 1 : 0,
                  },
                ]}
              >
                <Ionicons name="search-outline" size={16} color={themeColors.gray} style={{ marginRight: 8 }} />
                <TextInput
                  style={[styles.searchInput, { color: themeColors.dark }]}
                  placeholder="Ubicación o especialidad..."
                  value={location}
                  onChangeText={setLocation}
                  placeholderTextColor={themeColors.grayMid}
                  onSubmitEditing={loadNutritionists}
                  returnKeyType="search"
                />
                <Pressable
                  onPress={() => setShowFilters((v) => !v)}
                  style={({ hovered, focused, pressed }) => [
                    styles.filterToggle,
                    styles.webCursor,
                    hovered && styles.interactiveHover,
                    focused && [styles.interactiveFocus, { borderColor: focusBorderColor }],
                    pressed && styles.interactivePressed,
                  ]}
                >
                  <Ionicons name={showFilters ? 'options' : 'options-outline'} size={18} color={isDark ? '#A78BFA' : '#7C3AED'} />
                </Pressable>
              </View>
            </LinearGradient>

            {/* Expanded filters */}
            {showFilters ? (
              <View style={[styles.filtersPanel, { backgroundColor: themeColors.white, borderColor: themeColors.border, borderWidth: isDark ? 1 : 0 }]}>
                <Text style={[styles.filterPanelTitle, { color: themeColors.dark }]}>Filtros</Text>

                <Text style={[styles.filterLabel, { color: themeColors.darkMid }]}>Especialidad</Text>
                <View style={styles.chipsRow}>
                  <FilterChip
                    label="Cualquiera"
                    active={specialty === ''}
                    onPress={() => setSpecialty('')}
                    themeColors={themeColors}
                    isDark={isDark}
                    focusBorderColor={focusBorderColor}
                  />
                  {SPECIALTY_OPTIONS.map((opt) => (
                    <FilterChip
                      key={opt}
                      label={opt}
                      active={specialty === opt}
                      onPress={() => setSpecialty(specialty === opt ? '' : opt)}
                      themeColors={themeColors}
                      isDark={isDark}
                      focusBorderColor={focusBorderColor}
                    />
                  ))}
                </View>

                <View style={[styles.inputWrapper, { borderColor: themeColors.border, backgroundColor: themeColors.background }]}>
                  <Ionicons name="cash-outline" size={16} color={themeColors.gray} style={styles.inputIcon} />
                  <TextInput style={[styles.input, { color: themeColors.dark }]} placeholder="Precio máximo" value={maxPrice} onChangeText={setMaxPrice} keyboardType="decimal-pad" placeholderTextColor={themeColors.grayMid} />
                </View>

                <Text style={[styles.filterLabel, { color: themeColors.darkMid }]}>Ordenar por</Text>
                <View style={styles.chipsRow}>
                  {[
                    { key: 'compatibility', label: '% Compatibilidad' },
                    { key: 'price_asc', label: 'Precio ↑' },
                    { key: 'price_desc', label: 'Precio ↓' },
                    { key: 'distance', label: 'Más cercano' },
                  ].map((opt) => (
                    <FilterChip
                      key={opt.key}
                      label={opt.label}
                      active={sortBy === opt.key}
                      onPress={() => setSortBy(opt.key)}
                      themeColors={themeColors}
                      isDark={isDark}
                      focusBorderColor={focusBorderColor}
                    />
                  ))}
                </View>

                <Text style={[styles.filterLabel, { color: themeColors.darkMid }]}>¿Recibe obra social?</Text>
                <View style={styles.chipsRow}>
                  {[{ key: 'any', label: 'Cualquiera' }, { key: 'true', label: 'Sí' }, { key: 'false', label: 'No' }].map((opt) => (
                    <FilterChip
                      key={opt.key}
                      label={opt.label}
                      active={receivesInsurance === opt.key}
                      onPress={() => setReceivesInsurance(opt.key)}
                      themeColors={themeColors}
                      isDark={isDark}
                      focusBorderColor={focusBorderColor}
                    />
                  ))}
                </View>

                <Text style={[styles.filterLabel, { color: themeColors.darkMid }]}>Obra social específica</Text>
                <View style={styles.chipsRow}>
                  <FilterChip
                    label="Cualquiera"
                    active={insuranceProvider === 'any'}
                    onPress={() => setInsuranceProvider('any')}
                    themeColors={themeColors}
                    isDark={isDark}
                    focusBorderColor={focusBorderColor}
                  />
                  {INSURANCE_OPTIONS.map((opt) => (
                    <FilterChip
                      key={opt}
                      label={opt}
                      active={insuranceProvider === opt}
                      onPress={() => setInsuranceProvider(opt)}
                      themeColors={themeColors}
                      isDark={isDark}
                      focusBorderColor={focusBorderColor}
                    />
                  ))}
                </View>
              </View>
            ) : null}

            {/* Action buttons row */}
            <View style={styles.actionRow}>
              <PrimaryButton
                label={isLoading ? 'Buscando...' : 'Buscar'}
                onPress={loadNutritionists}
                disabled={isLoading}
                icon={<Ionicons name="search-outline" size={16} color="#fff" />}
                gradient={['#A855F7', '#7C3AED']}
                style={styles.searchPrimaryButton}
              />

              <Pressable
                style={({ hovered, focused, pressed }) => [
                  styles.mapBtn,
                  { borderColor: isDark ? '#A78BFA' : '#A855F7' },
                  styles.webCursor,
                  hovered && styles.interactiveHover,
                  focused && [styles.interactiveFocus, { borderColor: focusBorderColor }],
                  pressed && styles.interactivePressed,
                ]}
                onPress={() => navigation.navigate('NutritionistsMap')}
                accessibilityRole="button"
                accessibilityLabel="Ver nutricionistas en mapa"
              >
                <Ionicons name="map-outline" size={16} color={isDark ? '#A78BFA' : '#7C3AED'} style={{ marginRight: 6 }} />
                <Text style={[styles.mapBtnText, { color: isDark ? '#A78BFA' : '#7C3AED' }]}>Mapa</Text>
              </Pressable>

              {user?.userType === 'patient' ? (
                <Pressable
                  style={({ hovered, focused, pressed }) => [
                    styles.matchBtn,
                    { borderColor: themeColors.error },
                    styles.webCursor,
                    hovered && styles.interactiveHover,
                    focused && [styles.interactiveFocus, { borderColor: focusBorderColor }],
                    pressed && styles.interactivePressed,
                  ]}
                  onPress={() => navigation.navigate('RecommendedNutritionists')}
                  accessibilityRole="button"
                  accessibilityLabel="Ir a match ideal"
                >
                  <Ionicons name="heart-outline" size={16} color={themeColors.error} style={{ marginRight: 6 }} />
                  <Text style={[styles.matchBtnText, { color: themeColors.error }]}>Match</Text>
                </Pressable>
              ) : null}
            </View>
            {isLoading ? (
              <View style={styles.skeletonWrap}>
                <SkeletonCard lines={2} />
                <SkeletonCard lines={3} />
                <SkeletonCard lines={2} />
              </View>
            ) : null}
          </View>
        }
        renderItem={({ item }) => (
          <View style={[styles.contentWrap, { maxWidth: contentMaxWidth }]}>
            <NutritionistCard
              item={item}
              onMatch={handleMatch}
              onSchedule={(n) => navigation.navigate('ScheduleAppointment', { nutritionist: n })}
              onProfile={(n) => navigation.navigate('NutritionistDetail', { nutritionistId: n.id })}
              onMyNutris={() => navigation.navigate('MyNutritionists')}
              themeColors={themeColors}
              isDark={isDark}
              focusBorderColor={focusBorderColor}
            />
          </View>
        )}
        ListEmptyComponent={
          isLoading ? null : loadError ? (
            <View style={[styles.contentWrap, { maxWidth: contentMaxWidth }]}>
              <ScreenErrorState
                title={loadError.title}
                description={loadError.description}
                icon={loadError.icon}
                retryLabel={loadError.retryLabel}
                onRetry={loadNutritionists}
                secondaryLabel="Volver al inicio"
                onSecondary={() => navigation.navigate('Dashboard')}
              />
            </View>
          ) : (
            <View style={[styles.contentWrap, { maxWidth: contentMaxWidth }]}>
              <EmptyState
                icon="search-outline"
                title="No encontramos perfiles con esos filtros"
                description="Probá ampliar la zona o quitar filtros para ver más opciones."
                ctaLabel="Limpiar filtros"
                onCta={() => {
                  setLocation('');
                  setSpecialty('');
                  setMaxPrice('');
                  setReceivesInsurance('any');
                  setInsuranceProvider('any');
                  setSortBy('compatibility');
                  loadNutritionists();
                }}
                secondaryLabel="Ir a match ideal"
                onSecondary={() => navigation.navigate('RecommendedNutritionists')}
              />
            </View>
          )
        }
        ListHeaderComponentStyle={[styles.contentWrap, { maxWidth: contentMaxWidth }]}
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
  listContent: { paddingBottom: 32 },
  contentWrap: { width: '100%', alignSelf: 'center' },

  // Header
  header: { paddingTop: 28, paddingBottom: 24, paddingHorizontal: 20, overflow: 'hidden' },
  hCircle1: { position: 'absolute', width: 200, height: 200, borderRadius: 100, backgroundColor: 'rgba(255,255,255,0.07)', top: -60, right: -40 },
  hCircle2: { position: 'absolute', width: 130, height: 130, borderRadius: 65, backgroundColor: 'rgba(255,255,255,0.05)', bottom: -20, left: -20 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  headerText: { flex: 1 },
  headerTitle: { fontSize: 26, fontWeight: '900', color: '#fff', marginBottom: 4 },
  headerSub: { fontSize: 14, color: 'rgba(255,255,255,0.8)' },
  mascot: { width: 80, height: 80 },

  // Search bar
  searchBar: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#fff', borderRadius: radius.lg,
    paddingHorizontal: 14, paddingVertical: 4,
  },
  searchInput: { flex: 1, fontSize: 15, color: colors.dark, paddingVertical: 10 },
  filterToggle: { padding: 6 },

  // Filters panel
  filtersPanel: { margin: 16, backgroundColor: colors.white, borderRadius: radius.xl, padding: 16, ...shadows.card },
  filterPanelTitle: { fontSize: 15, fontWeight: '800', color: colors.dark, marginBottom: 12 },
  inputWrapper: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.md, backgroundColor: colors.background, paddingHorizontal: 12, marginBottom: 10 },
  inputIcon: { marginRight: 8 },
  input: { flex: 1, paddingVertical: 11, fontSize: 14, color: colors.dark },
  filterLabel: { fontSize: 12, fontWeight: '700', color: colors.darkMid, marginBottom: 8, marginTop: 4, textTransform: 'uppercase', letterSpacing: 0.5 },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 },
  chip: { borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.full, paddingHorizontal: 12, minHeight: 40, justifyContent: 'center', backgroundColor: colors.white },
  chipActive: { borderColor: '#A855F7', backgroundColor: '#F3E8FF' },
  chipText: { color: colors.gray, fontSize: 12, fontWeight: '500' },
  chipTextActive: { color: '#7C3AED', fontWeight: '700' },

  // Action row
  actionRow: { flexDirection: 'row', gap: 8, marginHorizontal: 16, marginTop: 12, marginBottom: 4 },
  skeletonWrap: { paddingHorizontal: 16, marginTop: 8 },
  searchPrimaryButton: { flex: 2 },
  mapBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: '#A855F7', borderRadius: radius.lg, minHeight: 44 },
  mapBtnText: { color: '#7C3AED', fontWeight: '700', fontSize: 14 },
  matchBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: colors.error, borderRadius: radius.lg, minHeight: 44 },
  matchBtnText: { color: colors.error, fontWeight: '700', fontSize: 14 },

  // Card
  card: { marginHorizontal: 16, marginTop: 12, padding: 16 },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginBottom: 10 },
  avatarWrap: { width: 52, height: 52, borderRadius: 18, overflow: 'hidden', flexShrink: 0 },
  avatarImg: { width: 52, height: 52 },
  avatarGradient: { width: 52, height: 52, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 22, fontWeight: '900', color: '#fff' },
  cardInfo: { flex: 1 },
  cardName: { fontSize: 17, fontWeight: '800', color: colors.dark, marginBottom: 4 },
  specialtyRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 3 },
  specialtyText: { fontSize: 13, color: '#A855F7', fontWeight: '600' },
  badgesRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  priceBadge: { flexDirection: 'row', alignItems: 'flex-end', backgroundColor: '#F3E8FF', borderRadius: radius.md, paddingHorizontal: 10, paddingVertical: 6, flexShrink: 0 },
  priceCurrency: { fontSize: 12, color: '#7C3AED', fontWeight: '700', marginBottom: 1 },
  priceValue: { fontSize: 18, color: '#7C3AED', fontWeight: '900' },
  metaGrid: { gap: 6, marginBottom: 12 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  metaText: { color: colors.darkMid, fontSize: 13, flex: 1 },

  // Matched badge
  matchedBadge: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 6, borderRadius: radius.full, alignSelf: 'center' },
  matchedBadgeText: { fontSize: 12, fontWeight: '700' },

  // Card actions
  cardActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  actionPrimaryButton: { flex: 1, minWidth: 108 },
  profileWrap: { flex: 1, minWidth: 108, borderRadius: radius.md, overflow: 'hidden' },
  profileBtn: { minHeight: 46, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8, gap: 5, borderWidth: 1.5, borderColor: '#A855F7', borderRadius: radius.md },
  profileBtnText: { color: '#7C3AED', fontWeight: '700', fontSize: 13 },

});
