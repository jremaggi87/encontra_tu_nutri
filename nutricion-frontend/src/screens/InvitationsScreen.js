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
import MatchCelebrationModal from '../components/ui/MatchCelebrationModal';

const AVATAR_GRADIENTS = [
  ['#EC4899', '#BE185D'],
  ['#A855F7', '#7C3AED'],
  ['#3B82F6', '#1D4ED8'],
  ['#F97316', '#EA580C'],
  ['#00C896', '#059669'],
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
  return d.toLocaleDateString('es-AR', { day: 'numeric', month: 'short' });
}

function InvitationCard({ item, onAccept, onReject, themeColors, focusBorderColor }) {
  const patient = item.patient || {};
  const gradient = getAvatarGradient(patient.name);
  const initials = (patient.name || 'P').charAt(0).toUpperCase();
  const inviteDate = formatRelativeDate(item.createdAt);

  return (
    <AppCard style={styles.card}>
      {/* Card top */}
      <View style={styles.cardTop}>
        <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.avatar}>
          <Text style={styles.avatarText}>{initials}</Text>
        </LinearGradient>

        <View style={styles.info}>
          <Text style={[styles.name, { color: themeColors.dark }]} numberOfLines={1}>{patient.name || 'Paciente'}</Text>
          <Text style={[styles.email, { color: themeColors.gray }]} numberOfLines={1}>{patient.email || ''}</Text>
          <View style={styles.tagsRow}>
            {patient.age ? (
              <Badge
                label={`${patient.age} años`}
                icon={<Ionicons name="person-outline" size={10} color={themeColors.gray} />}
                backgroundColor={themeColors.background}
                color={themeColors.gray}
                style={styles.tag}
              />
            ) : null}
            {patient.gender ? (
              <Badge label={patient.gender} backgroundColor={themeColors.background} color={themeColors.gray} style={styles.tag} />
            ) : null}
            {patient.patientInsurance ? (
              <Badge
                label={patient.patientInsurance}
                icon={<Ionicons name="shield-outline" size={10} color={themeColors.gray} />}
                backgroundColor={themeColors.background}
                color={themeColors.gray}
                style={styles.tag}
              />
            ) : null}
          </View>
        </View>

        {inviteDate ? (
          <Badge
            label={inviteDate}
            icon={<Ionicons name="time-outline" size={11} color={themeColors.gray} />}
            backgroundColor={themeColors.background}
            color={themeColors.gray}
            style={styles.dateBadge}
          />
        ) : null}
      </View>

      {/* Goal row */}
      {patient.searchGoal ? (
        <View style={[styles.goalRow, { borderBottomColor: themeColors.border }]}>
          <Ionicons name="flag-outline" size={13} color={themeColors.primary} />
          <Text style={[styles.goalText, { color: themeColors.darkMid }]} numberOfLines={2}>{patient.searchGoal}</Text>
        </View>
      ) : null}

      {/* Actions */}
      <View style={styles.actions}>
        <PrimaryButton
          label="Aceptar"
          onPress={onAccept}
          icon={<Ionicons name="checkmark-outline" size={16} color="#fff" />}
          gradient={themeColors.gradients.green}
          style={styles.acceptButton}
        />
        <Pressable
          style={({ hovered, focused, pressed }) => [
            styles.rejectBtn,
            { borderColor: themeColors.error },
            styles.webCursor,
            hovered && styles.interactiveHover,
            focused && [styles.interactiveFocus, { borderColor: focusBorderColor }],
            pressed && styles.interactivePressed,
          ]}
          onPress={onReject}
          accessibilityRole="button"
          accessibilityLabel={`Rechazar invitación de ${patient.name || 'paciente'}`}
        >
          <Ionicons name="close-outline" size={16} color={themeColors.error} />
          <Text style={[styles.rejectText, { color: themeColors.error }]}>Rechazar</Text>
        </Pressable>
      </View>
    </AppCard>
  );
}

export default function InvitationsScreen({ user }) {
  const navigation = useNavigation();
  const { resolvedTheme, isDark } = useAppTheme();
  const themeColors = getThemeColors(resolvedTheme);
  const focusBorderColor = isDark ? themeColors.darkMid : '#111827';
  const { width } = useWindowDimensions();
  const contentMaxWidth = width >= 1200 ? 1040 : width >= 992 ? 920 : '100%';
  const [invitations, setInvitations] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [matchData, setMatchData] = useState(null);

  const loadInvitations = async () => {
    setIsLoading(true);
    try {
      setLoadError(null);
      const data = await apiRequest(`/matches/received/${user.id}`);
      setInvitations(data.invitations || []);
    } catch (error) {
      setLoadError(getHttpErrorState(error, 'No se pudieron cargar invitaciones'));
      showToast({
        type: 'error',
        title: 'No se pudieron cargar invitaciones',
        message: error instanceof Error ? error.message : 'Intentá nuevamente.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadInvitations();
    setRefreshing(false);
  };

  useFocusEffect(useCallback(() => { loadInvitations(); }, [user.id]));

  const respondInvitation = async (invitationId, action, item) => {
    try {
      const data = await apiRequest(`/matches/${invitationId}/respond`, {
        method: 'POST',
        body: JSON.stringify({ nutritionistId: user.id, action }),
      });
      await loadInvitations();
      if (action === 'accept') {
        const patient = item?.patient || {};
        setMatchData({
          patientName: patient.name || 'Paciente',
          patientInitials: (patient.name || 'P').charAt(0).toUpperCase(),
          gradient: getAvatarGradient(patient.name),
          conversationId: data.conversation?.id || null,
          peerName: patient.name || 'Paciente',
        });
      } else {
        showToast({ type: 'info', title: 'Match rechazado', message: 'La invitación fue rechazada.' });
      }
    } catch (error) {
      showToast({
        type: 'error',
        title: 'No se pudo responder invitación',
        message: error instanceof Error ? error.message : 'Intentá nuevamente.',
      });
    }
  };

  const invSuffix = invitations.length === 1 ? '' : 's';
  const countLabel = isLoading ? 'Cargando...' : `${invitations.length} pendiente${invSuffix}`;

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: themeColors.background }]}>
      <FlatList
        data={invitations}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshing={refreshing}
        onRefresh={onRefresh}
        ListHeaderComponent={
          <View>
            <LinearGradient colors={themeColors.gradients.coral} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.header}>
              <View style={styles.hCircle} />
              <View style={styles.headerInner}>
                <View style={styles.headerIconWrap}>
                  <Ionicons name="heart-outline" size={24} color="#fff" />
                </View>
                <View>
                  <Text style={styles.headerTitle}>Invitaciones</Text>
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
            <InvitationCard
              item={item}
              themeColors={themeColors}
              focusBorderColor={focusBorderColor}
              onAccept={() => respondInvitation(item.id, 'accept', item)}
              onReject={() => respondInvitation(item.id, 'reject', item)}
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
                onRetry={loadInvitations}
                secondaryLabel="Volver al inicio"
                onSecondary={() => navigation.navigate('Dashboard')}
              />
            </View>
          ) : (
            <View style={[styles.contentWrap, { maxWidth: contentMaxWidth }]}>
              <EmptyState
                icon="heart-dislike-outline"
                title="No tenés invitaciones pendientes"
                description="Cuando un paciente te envíe una solicitud la vas a ver acá."
                ctaLabel="Ver mis pacientes"
                onCta={() => navigation.navigate('NutritionistPatients')}
                secondaryLabel="Volver al inicio"
                onSecondary={() => navigation.navigate('Dashboard')}
              />
            </View>
          )
        }
        ListHeaderComponentStyle={[styles.contentWrap, { maxWidth: contentMaxWidth }]}
      />

      <MatchCelebrationModal
        visible={!!matchData}
        patientName={matchData?.patientName}
        patientInitials={matchData?.patientInitials}
        gradient={matchData?.gradient}
        onGoToChat={() => {
          const { conversationId, peerName } = matchData || {};
          setMatchData(null);
          if (conversationId) navigation.navigate('Chat', { conversationId, peerName });
        }}
        onClose={() => setMatchData(null)}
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
  name: { fontSize: 16, fontWeight: '800', color: colors.dark, marginBottom: 2 },
  email: { fontSize: 12, color: colors.gray, marginBottom: 6 },
  tagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tag: { flexShrink: 0 },
  dateBadge: { flexShrink: 0 },

  // Goal
  goalRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 6, paddingHorizontal: 14, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: colors.border },
  goalText: { color: colors.darkMid, fontSize: 13, flex: 1 },

  // Actions
  actions: { flexDirection: 'row', gap: 10, padding: 12, paddingTop: 10 },
  acceptButton: { flex: 1, minWidth: 120 },
  rejectBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderWidth: 1.5, borderColor: colors.error, borderRadius: radius.md, paddingVertical: 10 },
  rejectText: { color: colors.error, fontWeight: '700', fontSize: 14 },

  // Empty
  empty: { alignItems: 'center', paddingTop: 60, gap: 12 },
  emptyText: { color: colors.gray, fontSize: 14 },
});
