import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Dimensions, Image, PanResponder, Platform, SafeAreaView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { apiRequest } from '../services/api';
import { showToast } from '../services/feedback';
import { getHttpErrorState } from '../services/httpErrors';
import { colors, getThemeColors, radius, shadows } from '../theme';
import { useAppTheme } from '../components/theme/AppThemeProvider';
import AppCard from '../components/ui/AppCard';
import Badge from '../components/ui/Badge';
import EmptyState from '../components/ui/EmptyState';
import PrimaryButton from '../components/ui/PrimaryButton';
import ScreenErrorState from '../components/ui/ScreenErrorState';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const SWIPE_THRESHOLD = SCREEN_WIDTH * 0.24;
const SWIPE_OUT_DISTANCE = SCREEN_WIDTH * 1.15;

export default function RecommendedNutritionistsScreen({ user, navigation }) {
  const { resolvedTheme, isDark } = useAppTheme();
  const themeColors = getThemeColors(resolvedTheme);
  const [recommendations, setRecommendations] = useState([]);
  const [index, setIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [isSwiping, setIsSwiping] = useState(false);
  const [matchFeedback, setMatchFeedback] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const position = useRef(new Animated.ValueXY()).current;
  const webDragRef = useRef({ active: false, startX: 0, lastDx: 0 });

  const current = useMemo(() => recommendations[index] || null, [recommendations, index]);
  const hasCards = recommendations.length > 0;

  const loadRecommendations = async () => {
    if (!user?.id || user?.userType !== 'patient') return;
    setIsLoading(true);
    try {
      setLoadError(null);
      const data = await apiRequest(`/nutritionists/recommendations/${user.id}`);
      // Filter out nutritionists the patient is already matched with
      setRecommendations((data.recommendations || []).filter((r) => !r.nutritionist?.isMatched));
      setIndex(0);
      position.setValue({ x: 0, y: 0 });
    } catch (error) {
      setLoadError(getHttpErrorState(error, 'No se pudieron cargar recomendaciones'));
      showToast({
        type: 'error',
        title: 'No se pudieron cargar recomendaciones',
        message: error instanceof Error ? error.message : 'Intentá nuevamente.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { loadRecommendations(); }, [user?.id, user?.userType]);
  useEffect(() => { position.setValue({ x: 0, y: 0 }); setIsSwiping(false); }, [index, position]);

  const getPhotoUrl = (nutritionist) => {
    if (nutritionist?.photoUrl) return nutritionist.photoUrl;
    if (nutritionist?.photo_url) return nutritionist.photo_url;
    const safeName = encodeURIComponent(nutritionist?.name || 'Nutricionista');
    return `https://ui-avatars.com/api/?name=${safeName}&background=e8f5ee&color=1f5f3f&size=512`;
  };

  const goNext = () => { if (!hasCards) return; setIndex((prev) => (prev + 1) % recommendations.length); };

  const handleMatch = async ({ silent } = { silent: false }) => {
    if (!current?.nutritionist?.id) return true;
    try {
      await apiRequest('/matches/invite', { method: 'POST', body: JSON.stringify({ patientId: user.id, nutritionistId: current.nutritionist.id }) });
      setMatchFeedback({ type: 'success', text: 'Solicitud enviada. Te avisaremos cuando sea aceptada.' });
      if (!silent) {
        showToast({
          type: 'success',
          title: 'Solicitud enviada',
          message: 'Tu solicitud fue enviada al nutricionista.',
        });
      }
      return true;
    } catch (error) {
      if (error?.status === 409) {
        setMatchFeedback({ type: 'info', text: 'Ya habías enviado una solicitud pendiente a este nutricionista.' });
        if (!silent) {
          showToast({
            type: 'info',
            title: 'Solicitud ya enviada',
            message: 'Ya habías enviado una invitación pendiente a este nutricionista.',
          });
        }
        return true;
      }
      if (error?.status === 401) {
        setMatchFeedback({ type: 'error', text: 'Sesión vencida. Cerrá sesión y volvé a ingresar.' });
        showToast({
          type: 'error',
          title: 'Sesión vencida',
          message: 'Tu sesión expiró. Cerrá sesión y volvé a ingresar.',
        });
        return false;
      }
      if (error?.status === 403) {
        setMatchFeedback({ type: 'error', text: 'Solo los pacientes pueden enviar solicitudes.' });
        showToast({
          type: 'warning',
          title: 'Acción no permitida',
          message: 'Solo los pacientes pueden enviar solicitudes de match.',
        });
        return true;
      }
      setMatchFeedback({
        type: 'error',
        text: error instanceof Error ? error.message : 'No se pudo enviar la solicitud.',
      });
      showToast({
        type: 'error',
        title: 'No se pudo enviar la solicitud',
        message: error instanceof Error ? error.message : 'Intentá nuevamente.',
      });
      return false;
    }
  };

  const resetPosition = () => {
    Animated.spring(position, { toValue: { x: 0, y: 0 }, useNativeDriver: false, friction: 6 }).start();
  };

  const runSwipe = (direction) => {
    if (!current || isSwiping) return;
    setIsSwiping(true);
    const toX = direction === 'right' ? SWIPE_OUT_DISTANCE : -SWIPE_OUT_DISTANCE;
    Animated.timing(position, { toValue: { x: toX, y: 0 }, duration: 180, useNativeDriver: false }).start(async () => {
      let canAdvance = true;
      if (direction === 'right') canAdvance = await handleMatch({ silent: true });
      if (canAdvance) { goNext(); } else { position.setValue({ x: 0, y: 0 }); setIsSwiping(false); }
    });
  };

  const extractClientX = (event) => {
    const touchX = event?.nativeEvent?.touches?.[0]?.clientX;
    if (typeof touchX === 'number') return touchX;
    const changedTouchX = event?.nativeEvent?.changedTouches?.[0]?.clientX;
    if (typeof changedTouchX === 'number') return changedTouchX;
    const mouseX = event?.nativeEvent?.clientX;
    if (typeof mouseX === 'number') return mouseX;
    return null;
  };

  const startWebDrag = (event) => {
    if (Platform.OS !== 'web' || !current || isSwiping || isLoading) return;
    const clientX = extractClientX(event);
    if (clientX == null) return;
    webDragRef.current.active = true;
    webDragRef.current.startX = clientX;
    webDragRef.current.lastDx = 0;
  };

  const moveWebDrag = (clientX) => {
    if (Platform.OS !== 'web' || !webDragRef.current.active || !current || isSwiping || isLoading) return;
    const dx = clientX - webDragRef.current.startX;
    webDragRef.current.lastDx = dx;
    position.setValue({ x: dx, y: 0 });
  };

  const endWebDrag = () => {
    if (Platform.OS !== 'web' || !webDragRef.current.active) return;
    const dx = webDragRef.current.lastDx;
    webDragRef.current.active = false;
    webDragRef.current.lastDx = 0;
    if (dx > SWIPE_THRESHOLD) { runSwipe('right'); } else if (dx < -SWIPE_THRESHOLD) { runSwipe('left'); } else { resetPosition(); }
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => !!current && !isSwiping && !isLoading,
      onStartShouldSetPanResponderCapture: () => !!current && !isSwiping && !isLoading,
      onMoveShouldSetPanResponder: (_, gesture) => !!current && !isSwiping && !isLoading && Math.abs(gesture.dx) > 6,
      onMoveShouldSetPanResponderCapture: (_, gesture) => !!current && !isSwiping && !isLoading && Math.abs(gesture.dx) > 4,
      onPanResponderGrant: () => { setIsSwiping(false); },
      onPanResponderMove: (_, gesture) => { if (!current || isSwiping || isLoading) return; position.setValue({ x: gesture.dx, y: gesture.dy * 0.08 }); },
      onPanResponderRelease: (_, gesture) => {
        if (!current || isSwiping || isLoading) return;
        if (gesture.dx > SWIPE_THRESHOLD) { runSwipe('right'); } else if (gesture.dx < -SWIPE_THRESHOLD) { runSwipe('left'); } else { resetPosition(); }
      },
      onPanResponderTerminate: () => { resetPosition(); },
    })
  ).current;

  useEffect(() => {
    if (Platform.OS !== 'web') return undefined;
    const onMouseMove = (event) => { moveWebDrag(event.clientX); };
    const onMouseUp = () => { endWebDrag(); };
    const onTouchMove = (event) => { if (webDragRef.current.active) { event.preventDefault(); } const clientX = event.touches?.[0]?.clientX; if (typeof clientX === 'number') { moveWebDrag(clientX); } };
    const onTouchEnd = () => { endWebDrag(); };
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('touchend', onTouchEnd);
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
    };
  }, [current, isLoading, isSwiping]);

  const rotate = position.x.interpolate({ inputRange: [-SCREEN_WIDTH, 0, SCREEN_WIDTH], outputRange: ['-10deg', '0deg', '10deg'], extrapolate: 'clamp' });
  const likeOpacity = position.x.interpolate({ inputRange: [0, SWIPE_THRESHOLD], outputRange: [0, 1], extrapolate: 'clamp' });
  const nopeOpacity = position.x.interpolate({ inputRange: [-SWIPE_THRESHOLD, 0], outputRange: [1, 0], extrapolate: 'clamp' });
  const cardStyle = { transform: [{ translateX: position.x }, { translateY: position.y }, { rotate }] };
  const cardPanHandlers = Platform.OS === 'web' ? {} : panResponder.panHandlers;

  if (user?.userType !== 'patient') {
    return (
      <SafeAreaView style={[styles.root, { backgroundColor: themeColors.background }]}>
        <EmptyState
          icon="compass-outline"
          title="Solo para pacientes"
          description="Esta sección está disponible únicamente para perfiles de paciente."
          ctaLabel="Volver al inicio"
          onCta={() => navigation.navigate('Dashboard')}
          secondaryLabel={user?.userType === 'nutritionist' ? 'Ver pacientes' : undefined}
          onSecondary={user?.userType === 'nutritionist' ? () => navigation.navigate('NutritionistPatients') : undefined}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: themeColors.background }]}>
      <LinearGradient colors={themeColors.gradients.coral} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.topBar}>
        <Text style={styles.topTitle}>Más Adecuado</Text>
        <Text style={styles.topSub}>{isLoading ? 'Cargando...' : 'Desliza para matchear'}</Text>
      </LinearGradient>
      {matchFeedback ? (
        <AppCard
          style={[
            styles.feedbackBox,
            matchFeedback.type === 'success'
              ? [styles.feedbackSuccess, { backgroundColor: isDark ? '#113B34' : '#ECFDF5', borderColor: isDark ? '#059669' : '#86EFAC' }]
              : matchFeedback.type === 'info'
                ? [styles.feedbackInfo, { backgroundColor: isDark ? '#1E3A54' : '#EFF6FF', borderColor: isDark ? '#2563EB' : '#93C5FD' }]
                : [styles.feedbackError, { backgroundColor: isDark ? '#3F1F1F' : '#FEF2F2', borderColor: isDark ? '#DC2626' : '#FCA5A5' }],
          ]}
        >
          <Ionicons
            name={
              matchFeedback.type === 'success'
                ? 'checkmark-circle-outline'
                : matchFeedback.type === 'info'
                  ? 'information-circle-outline'
                  : 'alert-circle-outline'
            }
            size={16}
            color={
              matchFeedback.type === 'success'
                ? '#047857'
                : matchFeedback.type === 'info'
                  ? '#1D4ED8'
                  : '#B91C1C'
            }
          />
          <Text style={[styles.feedbackText, { color: themeColors.darkMid }]}>{matchFeedback.text}</Text>
        </AppCard>
      ) : null}

      {current ? (
        <View style={styles.deck}>
            <Animated.View
            style={[
              styles.card,
              cardStyle,
              {
                backgroundColor: themeColors.white,
                borderColor: themeColors.border,
                borderWidth: isDark ? 1 : 0,
              },
            ]}
            {...cardPanHandlers}
            onMouseDown={Platform.OS === 'web' ? startWebDrag : undefined}
            onTouchStart={Platform.OS === 'web' ? startWebDrag : undefined}
          >
            <Image source={{ uri: getPhotoUrl(current.nutritionist) }} style={[styles.photo, { backgroundColor: themeColors.primaryLight }]} pointerEvents="none" draggable={false} />

            <Animated.View style={[styles.swipeBadgeLeft, { opacity: nopeOpacity }]}>
              <Ionicons name="close-outline" size={16} color="#EF4444" />
              <Text style={[styles.swipeBadgeText, { color: '#EF4444' }]}>PASAR</Text>
            </Animated.View>
            <Animated.View
              style={[
                styles.swipeBadgeRight,
                {
                  opacity: likeOpacity,
                  borderColor: themeColors.primary,
                  backgroundColor: themeColors.primaryLight,
                },
              ]}
            >
              <Ionicons name="heart-outline" size={16} color={themeColors.primary} />
              <Text style={[styles.swipeBadgeText, { color: themeColors.primary }]}>MATCH</Text>
            </Animated.View>

            <View style={styles.cardContent}>
              <View style={styles.nameRow}>
                <Text style={[styles.name, { color: themeColors.dark }]}>{current.nutritionist.name}</Text>
                <Badge
                  label={`${current.compatibilityScore}%`}
                  backgroundColor={themeColors.primaryLight}
                  color={themeColors.primary}
                  style={styles.scoreBadge}
                />
              </View>
              <Text style={[styles.detail, { color: themeColors.darkMid }]}>{current.nutritionist.specialty || 'Sin especialidad'}</Text>
              <View style={styles.detailRow}><Ionicons name="location-outline" size={13} color={themeColors.gray} /><Text style={[styles.detail, { color: themeColors.darkMid }]}>{current.nutritionist.address || 'Sin dirección'}</Text></View>
              <View style={styles.detailRow}><Ionicons name="navigate-outline" size={13} color={themeColors.gray} /><Text style={[styles.detail, { color: themeColors.darkMid }]}>{current.distanceKm ?? '-'} km</Text></View>
              <View style={styles.tagsRow}>
                <View
                  style={[
                    styles.tag,
                    current.compatibilityFactors?.acceptsPatientInsurance
                      ? styles.tagGreen
                      : [styles.tagGray, { backgroundColor: themeColors.background, borderColor: themeColors.border }],
                  ]}
                >
                  <Text style={[styles.tagText, { color: themeColors.darkMid }]}>OS: {current.compatibilityFactors?.acceptsPatientInsurance ? 'Compatible' : 'No compatible'}</Text>
                </View>
                <View
                  style={[
                    styles.tag,
                    current.compatibilityFactors?.specialtyMatch
                      ? styles.tagGreen
                      : [styles.tagGray, { backgroundColor: themeColors.background, borderColor: themeColors.border }],
                  ]}
                >
                  <Text style={[styles.tagText, { color: themeColors.darkMid }]}>Objetivo: {current.compatibilityFactors?.specialtyMatch ? 'Coincide' : 'No coincide'}</Text>
                </View>
              </View>
            </View>
          </Animated.View>
        </View>
      ) : (
        !isLoading && loadError ? (
          <ScreenErrorState
            title={loadError.title}
            description={loadError.description}
            icon={loadError.icon}
            retryLabel={loadError.retryLabel}
            onRetry={loadRecommendations}
            secondaryLabel="Buscar nutricionista"
            onSecondary={() => navigation.navigate('Discover')}
          />
        ) : !isLoading ? (
          <EmptyState
            icon="heart-dislike-outline"
            title="No hay recomendaciones"
            description="Aún no encontramos nutricionistas compatibles para mostrar."
            ctaLabel="Reintentar"
            onCta={loadRecommendations}
            secondaryLabel="Buscar nutricionista"
            onSecondary={() => navigation.navigate('Discover')}
          />
        ) : null
      )}

      <View style={styles.actions}>
        <PrimaryButton
          style={styles.actionBtn}
          label="Pasar"
          onPress={() => runSwipe('left')}
          icon={<Ionicons name="close-outline" size={20} color="#fff" />}
          gradient={['#F87171', '#EF4444']}
        />

        <PrimaryButton
          style={styles.actionBtn}
          label="Ver perfil"
          onPress={() => current && navigation.navigate('NutritionistDetail', { nutritionist: current.nutritionist })}
          disabled={!current}
          icon={<Ionicons name="information-circle-outline" size={20} color="#fff" />}
          gradient={themeColors.gradients.blue}
        />

        <PrimaryButton
          style={styles.actionBtn}
          label="Match"
          onPress={() => runSwipe('right')}
          icon={<Ionicons name="heart-outline" size={20} color="#fff" />}
          gradient={themeColors.gradients.coral}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  topBar: { paddingHorizontal: 20, paddingVertical: 16, alignItems: 'center' },
  topTitle: { fontSize: 22, fontWeight: '900', color: '#fff' },
  topSub: { fontSize: 13, color: 'rgba(255,255,255,0.85)', marginTop: 2 },
  feedbackBox: {
    marginHorizontal: 16,
    marginTop: 10,
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  feedbackSuccess: { backgroundColor: '#ECFDF5', borderColor: '#86EFAC' },
  feedbackInfo: { backgroundColor: '#EFF6FF', borderColor: '#93C5FD' },
  feedbackError: { backgroundColor: '#FEF2F2', borderColor: '#FCA5A5' },
  feedbackText: { flex: 1, fontSize: 12, fontWeight: '600', color: colors.darkMid },
  deck: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 16 },
  card: {
    width: '100%', maxWidth: 430, borderRadius: 20, overflow: 'hidden',
    backgroundColor: colors.white, ...shadows.card,
    ...(Platform.OS === 'web' ? { cursor: 'grab', userSelect: 'none' } : null),
  },
  photo: {
    width: '100%', height: 300, backgroundColor: colors.primaryLight,
    ...(Platform.OS === 'web' ? { userSelect: 'none', WebkitUserDrag: 'none' } : null),
  },
  swipeBadgeLeft: { position: 'absolute', top: 18, left: 14, flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 2, borderColor: '#EF4444', backgroundColor: '#FEF2F2', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6, transform: [{ rotate: '-14deg' }] },
  swipeBadgeRight: { position: 'absolute', top: 18, right: 14, flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 2, borderColor: colors.primary, backgroundColor: colors.primaryLight, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6, transform: [{ rotate: '14deg' }] },
  swipeBadgeText: { fontWeight: '800', fontSize: 13 },
  cardContent: { padding: 14 },
  nameRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  name: { fontSize: 22, fontWeight: '800', color: colors.dark, flex: 1, marginRight: 8 },
  scoreBadge: {},
  detailRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  detail: { color: colors.darkMid, fontSize: 13 },
  tagsRow: { marginTop: 10, flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  tag: { borderRadius: radius.full, paddingHorizontal: 10, paddingVertical: 5, borderWidth: 1 },
  tagGreen: { backgroundColor: colors.primaryLight, borderColor: '#A7F3D0' },
  tagGray: { backgroundColor: colors.background, borderColor: colors.border },
  tagText: { color: colors.darkMid, fontSize: 11, fontWeight: '700' },
  actions: { flexDirection: 'row', gap: 8, padding: 16, paddingTop: 8 },
  actionBtn: { flex: 1 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  emptyText: { color: colors.gray, fontSize: 14, textAlign: 'center' },
});
