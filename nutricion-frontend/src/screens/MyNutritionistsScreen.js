import { useCallback, useState } from 'react';
import { FlatList, Pressable, SafeAreaView, StyleSheet, Text, View, useWindowDimensions, Platform } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { apiRequest } from '../services/api';
import { colors, getThemeColors, radius } from '../theme';
import { showToast } from '../services/feedback';
import EmptyState from '../components/ui/EmptyState';
import { SkeletonCard } from '../components/ui/Skeleton';
import ScreenErrorState from '../components/ui/ScreenErrorState';
import AppCard from '../components/ui/AppCard';
import Badge from '../components/ui/Badge';
import PrimaryButton from '../components/ui/PrimaryButton';
import { getHttpErrorState } from '../services/httpErrors';
import { useAppTheme } from '../components/theme/AppThemeProvider';

const AVATAR_GRADIENTS = [
  ['#3B82F6', '#1D4ED8'],
  ['#A855F7', '#7C3AED'],
  ['#00C896', '#059669'],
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

function formatUpcomingDate(dateStr) {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  return d.toLocaleDateString('es-AR', { weekday: 'short', day: 'numeric', month: 'short' }) +
    ' ' + d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
}

function StarsMini({ rating, themeColors, size = 12 }) {
  const rounded = Math.round(rating || 0);
  return (
    <View style={styles.starsMini}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Ionicons
          key={n}
          name={n <= rounded ? 'star' : 'star-outline'}
          size={size}
          color={n <= rounded ? '#F59E0B' : themeColors.border}
        />
      ))}
    </View>
  );
}

function NutritionistCard({ item, onSchedule, onChat, onProfile, onRate, themeColors, isDark, focusBorderColor }) {
  const nutritionist = item.nutritionist;
  const gradient = getAvatarGradient(nutritionist.name);
  const initials = (nutritionist.name || 'N').charAt(0).toUpperCase();
  const nextAppt = item.upcomingAppointments?.[0] || null;
  const nextDate = formatUpcomingDate(nextAppt?.start_time);
  const lastDate = formatRelativeDate(item.lastAppointmentDate);
  const anamnesisStatus = item.anamnesisStatus;
  const hasRating = nutritionist.averageRating > 0;

  return (
    <AppCard style={styles.card}>
      {/* Card top */}
      <View style={styles.cardTop}>
        <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.avatar}>
          <Text style={styles.avatarText}>{initials}</Text>
        </LinearGradient>

        <View style={styles.info}>
          <Text style={[styles.name, { color: themeColors.dark }]} numberOfLines={1}>{nutritionist.name}</Text>
          {nutritionist.specialty ? (
            <View style={styles.specialtyRow}>
              <Ionicons name="medical-outline" size={12} color="#A855F7" />
              <Text style={[styles.specialty, { color: isDark ? '#C4B5FD' : '#7C3AED' }]}>{nutritionist.specialty}</Text>
            </View>
          ) : null}
          {hasRating ? (
            <View style={styles.ratingRow}>
              <StarsMini rating={nutritionist.averageRating} themeColors={themeColors} />
              <Text style={styles.ratingText}>
                {Number(nutritionist.averageRating).toFixed(1)}
                {nutritionist.totalRatings ? ` (${nutritionist.totalRatings})` : ''}
              </Text>
            </View>
          ) : null}
        </View>

        {anamnesisStatus ? (
          <Badge
            label={anamnesisStatus === 'completed' ? 'Anamnesis' : 'Pendiente'}
            icon={
              <Ionicons
                name={anamnesisStatus === 'completed' ? 'checkmark-circle-outline' : 'time-outline'}
                size={12}
                color={anamnesisStatus === 'completed' ? '#16A34A' : '#D97706'}
              />
            }
            backgroundColor={anamnesisStatus === 'completed' ? (isDark ? '#14532D' : '#DCFCE7') : (isDark ? '#3F2A17' : '#FEF3C7')}
            color={anamnesisStatus === 'completed' ? '#16A34A' : '#D97706'}
          />
        ) : null}
      </View>

      {/* Appointment strip */}
      <View style={[styles.apptStrip, { borderBottomColor: themeColors.border }]}>
        {nextDate ? (
          <View style={styles.apptItem}>
            <Ionicons name="calendar-outline" size={12} color="#7C3AED" />
            <Text style={[styles.apptText, { color: '#7C3AED' }]}>Próximo: {nextDate}</Text>
          </View>
        ) : (
          <View style={styles.apptItem}>
            <Ionicons name="calendar-outline" size={12} color={themeColors.gray} />
            <Text style={[styles.apptText, { color: themeColors.darkMid }]}>Sin turnos próximos</Text>
          </View>
        )}
        {lastDate ? (
          <View style={styles.apptItem}>
            <Ionicons name="time-outline" size={12} color={themeColors.gray} />
            <Text style={[styles.apptText, { color: themeColors.darkMid }]}>Último: {lastDate}</Text>
          </View>
        ) : null}
      </View>

      {/* Address */}
      {nutritionist.address ? (
        <View style={styles.addressRow}>
          <Ionicons name="location-outline" size={12} color={themeColors.gray} />
          <Text style={[styles.address, { color: themeColors.gray }]} numberOfLines={1}>{nutritionist.address}</Text>
        </View>
      ) : null}

      {/* Actions */}
      <View style={styles.actions}>
        <PrimaryButton
          label="Agendar"
          onPress={onSchedule}
          icon={<Ionicons name="calendar-outline" size={14} color="#fff" />}
          gradient={themeColors.gradients.teal}
          style={styles.actionButton}
        />

        {item.conversation?.id ? (
          <PrimaryButton
            label="Chat"
            onPress={onChat}
            icon={<Ionicons name="chatbubble-outline" size={14} color="#fff" />}
            gradient={themeColors.gradients.purple}
            style={styles.actionButton}
          />
        ) : null}

        <Pressable
          style={({ hovered, focused, pressed }) => [
            styles.outlineWrap,
            styles.webCursor,
            hovered && styles.interactiveHover,
            focused && [styles.interactiveFocus, { borderColor: focusBorderColor }],
            pressed && styles.interactivePressed,
          ]}
          onPress={onProfile}
          accessibilityRole="button"
          accessibilityLabel={`Ver perfil de ${nutritionist.name}`}
          >
            <View style={[styles.outlineBtn, { borderColor: themeColors.info }]}>
              <Ionicons name="person-outline" size={14} color={themeColors.info} />
              <Text style={[styles.outlineText, { color: themeColors.info }]}>Perfil</Text>
            </View>
        </Pressable>

        {item.canRate ? (
          <Pressable
            style={({ hovered, focused, pressed }) => [
              styles.outlineWrap,
              styles.webCursor,
              hovered && styles.interactiveHover,
              focused && [styles.interactiveFocus, { borderColor: focusBorderColor }],
              pressed && styles.interactivePressed,
            ]}
            onPress={onRate}
            accessibilityRole="button"
            accessibilityLabel={`Calificar a ${nutritionist.name}`}
          >
            <View style={[styles.outlineBtn, styles.rateBtn]}>
              <Ionicons name="star-outline" size={14} color="#D97706" />
              <Text style={styles.rateText}>Calificar</Text>
            </View>
          </Pressable>
        ) : null}
      </View>
    </AppCard>
  );
}

export default function MyNutritionistsScreen({ user }) {
  const navigation = useNavigation();
  const { resolvedTheme, isDark } = useAppTheme();
  const themeColors = getThemeColors(resolvedTheme);
  const focusBorderColor = isDark ? themeColors.darkMid : '#111827';
  const { width } = useWindowDimensions();
  const contentMaxWidth = width >= 1200 ? 1040 : width >= 992 ? 920 : '100%';
  const [items, setItems] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState(null);

  const loadNutritionists = async () => {
    if (user?.userType !== 'patient') { setItems([]); return; }
    setIsLoading(true);
    try {
      setLoadError(null);
      const data = await apiRequest(`/patients/${user.id}/nutritionists`);
      setItems(data.nutritionists || []);
    } catch (error) {
      setLoadError(getHttpErrorState(error, 'No se pudieron cargar tus nutricionistas'));
      showToast({
        type: 'error',
        title: 'No se pudieron cargar tus nutricionistas',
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

  useFocusEffect(useCallback(() => { loadNutritionists(); }, [user?.id, user?.userType]));

  if (user?.userType !== 'patient') {
    return (
      <SafeAreaView style={[styles.root, { backgroundColor: themeColors.background }]}>
        <View style={[styles.contentWrap, { maxWidth: contentMaxWidth }]}>
          <EmptyState
            icon="people-outline"
            title="Sección exclusiva para pacientes"
            description="Desde esta cuenta podés gestionar tus pacientes y su seguimiento."
            ctaLabel="Ver pacientes"
            onCta={() => navigation.navigate('NutritionistPatients')}
            secondaryLabel="Volver al inicio"
            onSecondary={() => navigation.navigate('Dashboard')}
          />
        </View>
      </SafeAreaView>
    );
  }

  const itemSuffix = items.length === 1 ? '' : 's';
  const countLabel = isLoading ? 'Cargando...' : `${items.length} vinculado${itemSuffix}`;

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: themeColors.background }]}>
      <FlatList
        data={items}
        keyExtractor={(item) => item.nutritionist.id}
        contentContainerStyle={styles.list}
        refreshing={refreshing}
        onRefresh={onRefresh}
        ListHeaderComponent={
          <View>
            <LinearGradient colors={themeColors.gradients.blue} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.header}>
              <View style={styles.hCircle} />
              <View style={styles.headerInner}>
                <View style={styles.headerIconWrap}>
                  <Ionicons name="people-outline" size={24} color="#fff" />
                </View>
                <View>
                  <Text style={styles.headerTitle}>Mis Nutricionistas</Text>
                  <Text style={styles.headerSub}>{countLabel}</Text>
                </View>
              </View>
            </LinearGradient>
            {isLoading ? (
              <View style={styles.skeletonWrap}>
                <SkeletonCard lines={2} />
                <SkeletonCard lines={2} />
              </View>
            ) : null}
          </View>
        }
        renderItem={({ item }) => (
          <View style={[styles.contentWrap, { maxWidth: contentMaxWidth }]}>
            <NutritionistCard
              item={item}
              themeColors={themeColors}
              isDark={isDark}
              focusBorderColor={focusBorderColor}
              onSchedule={() => navigation.navigate('ScheduleAppointment', { nutritionist: item.nutritionist })}
              onChat={() => navigation.navigate('Chat', { conversationId: item.conversation.id, peerName: item.nutritionist.name })}
              onProfile={() => navigation.navigate('NutritionistDetail', { nutritionistId: item.nutritionist.id })}
              onRate={() => navigation.navigate('NutritionistRating', {
                nutritionistId: item.nutritionist.id,
                nutritionistName: item.nutritionist.name,
                existingScore: item.myRating?.score,
                existingComment: item.myRating?.comment,
              })}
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
                icon="people-outline"
                title="Todavía no tenés nutricionistas vinculados"
                description="Explorá perfiles y enviá invitaciones para empezar tu seguimiento."
                ctaLabel="Buscar nutricionista"
                onCta={() => navigation.navigate('Discover')}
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
  list: { paddingBottom: 24 },
  contentWrap: { width: '100%', alignSelf: 'center' },

  // Header
  header: { paddingTop: 24, paddingBottom: 32, paddingHorizontal: 24, overflow: 'hidden' },
  hCircle: { position: 'absolute', width: 180, height: 180, borderRadius: 90, backgroundColor: 'rgba(255,255,255,0.07)', top: -60, right: -40 },
  headerInner: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  headerIconWrap: { width: 52, height: 52, borderRadius: 17, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 22, fontWeight: '900', color: '#fff' },
  headerSub: { fontSize: 13, color: 'rgba(255,255,255,0.85)', marginTop: 2 },
  skeletonWrap: { paddingHorizontal: 16, marginTop: 10 },

  // Card
  card: { marginHorizontal: 16, marginTop: 12, overflow: 'hidden' },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, padding: 14, paddingBottom: 10 },
  avatar: { width: 50, height: 50, borderRadius: 17, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  avatarText: { fontSize: 22, fontWeight: '900', color: '#fff' },
  info: { flex: 1, minWidth: 0 },
  name: { fontSize: 16, fontWeight: '800', color: colors.dark, marginBottom: 3 },
  specialtyRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 4 },
  specialty: { color: '#A855F7', fontSize: 12, fontWeight: '600' },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  starsMini: { flexDirection: 'row', gap: 2 },
  ratingText: { fontSize: 11, color: '#D97706', fontWeight: '700' },

  // Appointment strip
  apptStrip: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingHorizontal: 14, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: colors.border },
  apptItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  apptText: { fontSize: 12, color: colors.darkMid },

  // Address
  addressRow: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 14, paddingBottom: 10 },
  address: { fontSize: 12, color: colors.gray, flex: 1 },

  // Actions
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, padding: 12, paddingTop: 10 },
  actionButton: { flex: 1, minWidth: 114 },
  outlineWrap: { flex: 1, minWidth: 114, borderRadius: radius.md, overflow: 'hidden' },
  outlineBtn: { minHeight: 46, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, borderWidth: 1.5, borderColor: '#3B82F6', borderRadius: radius.md },
  outlineText: { color: '#3B82F6', fontWeight: '700', fontSize: 12 },
  rateBtn: { borderColor: '#D97706' },
  rateText: { color: '#D97706', fontWeight: '700', fontSize: 12 },

  // Empty
  empty: { alignItems: 'center', paddingTop: 60, gap: 12 },
  emptyText: { color: colors.gray, fontSize: 14, textAlign: 'center' },
});
