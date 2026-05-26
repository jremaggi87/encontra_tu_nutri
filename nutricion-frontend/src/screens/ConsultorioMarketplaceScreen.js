import { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  Image,
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { apiRequest } from '../services/api';
import { showToast } from '../services/feedback';
import { getHttpErrorState } from '../services/httpErrors';
import { colors, getThemeColors, radius, shadows } from '../theme';
import { useAppTheme } from '../components/theme/AppThemeProvider';
import AppCard from '../components/ui/AppCard';
import EmptyState from '../components/ui/EmptyState';
import ScreenErrorState from '../components/ui/ScreenErrorState';
import { SkeletonCard } from '../components/ui/Skeleton';
import PrimaryButton from '../components/ui/PrimaryButton';

// ─── Helpers ────────────────────────────────────────────────────────────────

const PLACEHOLDER_GRADIENTS = [
  ['#6366F1', '#4338CA'],
  ['#0EA5E9', '#0369A1'],
  ['#10B981', '#047857'],
  ['#F59E0B', '#D97706'],
  ['#EC4899', '#BE185D'],
  ['#8B5CF6', '#6D28D9'],
];

function roomGradient(id) {
  const hash = (id || '').split('').reduce((acc, c) => acc + c.codePointAt(0), 0);
  return PLACEHOLDER_GRADIENTS[hash % PLACEHOLDER_GRADIENTS.length];
}

function fmtArs(value) {
  if (!value || Number(value) <= 0) return null;
  return `$${Number(value).toLocaleString('es-AR')}`;
}

const PRICE_PERIODS = [
  { key: 'modulo', label: 'Módulo', field: 'price_per_module' },
  { key: 'day', label: 'Día', field: 'price_per_day' },
  { key: 'week', label: 'Semana', field: 'price_per_week' },
];

const FILTER_OPTIONS = [
  { key: 'all', label: 'Todos' },
  { key: 'modulo', label: 'Por módulo' },
  { key: 'day', label: 'Por día' },
  { key: 'week', label: 'Por semana' },
];

const RATING_LABELS = ['', 'Muy malo', 'Malo', 'Regular', 'Bueno', 'Excelente'];

// ─── Sub-components ─────────────────────────────────────────────────────────

function ActionPressable({ style, children, accessibilityRole = 'button', focusBorderColor = '#111827', ...props }) {
  return (
    <Pressable
      {...props}
      accessibilityRole={accessibilityRole}
      style={({ hovered, focused, pressed }) => [
        style,
        styles.webCursor,
        hovered && styles.hover,
        focused && [styles.focus, { borderColor: focusBorderColor }],
        pressed && styles.pressed,
      ]}
    >
      {children}
    </Pressable>
  );
}

function PhotoStrip({ photos, roomId, title }) {
  if (!photos || photos.length === 0) {
    return (
      <LinearGradient colors={roomGradient(roomId)} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.photoPlaceholder}>
        <Ionicons name="business-outline" size={28} color="rgba(255,255,255,0.7)" />
        <Text style={styles.photoPlaceholderText} numberOfLines={2}>{title}</Text>
      </LinearGradient>
    );
  }
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.photoStrip} nestedScrollEnabled>
      {photos.map((uri, i) => (
        <Image key={i} source={{ uri }} style={styles.photo} resizeMode="cover" />
      ))}
    </ScrollView>
  );
}

function AmenityChip({ label, themeColors }) {
  return (
    <View style={[styles.amenityChip, { backgroundColor: themeColors.background, borderColor: themeColors.border }]}>
      <Text style={[styles.amenityText, { color: themeColors.darkMid }]}>{label}</Text>
    </View>
  );
}

function PriceLine({ room, themeColors }) {
  const prices = PRICE_PERIODS.map(({ key, label, field }) => {
    const val = fmtArs(room[field]);
    return val ? { key, label, val } : null;
  }).filter(Boolean);

  if (prices.length === 0) return null;

  return (
    <View style={styles.priceRow}>
      {prices.map(({ key, label, val }) => (
        <View key={key} style={[styles.priceChip, { backgroundColor: themeColors.primaryLight, borderColor: themeColors.primary }]}>
          <Text style={[styles.priceLabel, { color: themeColors.gray }]}>{label}</Text>
          <Text style={[styles.priceValue, { color: themeColors.primary }]}>{val}</Text>
        </View>
      ))}
    </View>
  );
}

function StarRow({ rating, size = 13, color = '#F59E0B' }) {
  return (
    <View style={{ flexDirection: 'row', gap: 2 }}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Ionicons key={i} name={i <= Math.round(rating) ? 'star' : 'star-outline'} size={size} color={color} />
      ))}
    </View>
  );
}

function ReviewItem({ review, themeColors }) {
  return (
    <View style={[styles.reviewItem, { borderColor: themeColors.border }]}>
      <View style={styles.reviewRow}>
        <View style={[styles.reviewAvatar, { backgroundColor: themeColors.primaryLight }]}>
          <Ionicons name="person-outline" size={13} color={themeColors.primary} />
        </View>
        <Text style={[styles.reviewerName, { color: themeColors.dark }]} numberOfLines={1}>
          {review.reviewer?.name || 'Nutricionista'}
        </Text>
        <StarRow rating={review.rating} size={12} />
      </View>
      {review.comment ? (
        <Text style={[styles.reviewComment, { color: themeColors.darkMid }]}>{review.comment}</Text>
      ) : null}
    </View>
  );
}

function RoomCard({
  room, themeColors, focusBorderColor, onMessage, onReserve, isReserving,
  isFavorited, onToggleFavorite,
  reviewData, onExpand, onLeaveReview,
}) {
  const [expanded, setExpanded] = useState(false);

  const handleToggleExpand = () => {
    const next = !expanded;
    setExpanded(next);
    if (next && !reviewData) onExpand?.();
  };

  const avgRating = reviewData?.avgRating || 0;
  const reviewCount = reviewData?.reviews?.length || 0;

  return (
    <AppCard style={[styles.roomCard, { backgroundColor: themeColors.white, borderColor: themeColors.border }]}>
      {/* Photos */}
      <ActionPressable onPress={handleToggleExpand} accessibilityRole="none" style={styles.photoWrap}>
        <PhotoStrip photos={room.photos} roomId={room.id} title={room.title} />
        {room.status === 'rented' ? (
          <View style={styles.reservedBadge}>
            <Text style={styles.reservedBadgeText}>Reservado</Text>
          </View>
        ) : (
          <View style={styles.availableBadge}>
            <Ionicons name="checkmark-circle" size={12} color="#16A34A" />
            <Text style={styles.availableBadgeText}>Disponible</Text>
          </View>
        )}
        {/* Favorite button */}
        <ActionPressable
          onPress={() => onToggleFavorite(room.id)}
          accessibilityRole="button"
          accessibilityLabel={isFavorited ? 'Quitar de favoritos' : 'Agregar a favoritos'}
          style={styles.favBtn}
        >
          <Ionicons
            name={isFavorited ? 'heart' : 'heart-outline'}
            size={18}
            color={isFavorited ? '#EF4444' : 'rgba(255,255,255,0.9)'}
          />
        </ActionPressable>
        <ActionPressable onPress={handleToggleExpand} accessibilityRole="none" style={styles.expandToggle}>
          <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={16} color="rgba(255,255,255,0.9)" />
        </ActionPressable>
      </ActionPressable>

      {/* Header info */}
      <View style={styles.roomHeader}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.roomTitle, { color: themeColors.dark }]} numberOfLines={2}>{room.title || 'Consultorio'}</Text>
          {room.neighborhood ? (
            <View style={[styles.neighborhoodBadge, { backgroundColor: themeColors.background }]}>
              <Ionicons name="location-outline" size={11} color={themeColors.primary} />
              <Text style={[styles.neighborhoodText, { color: themeColors.primary }]}>{room.neighborhood}</Text>
            </View>
          ) : null}
        </View>
        <View style={{ alignItems: 'flex-end', gap: 3 }}>
          {room.publisher?.name ? (
            <Text style={[styles.publisherName, { color: themeColors.gray }]} numberOfLines={1}>por {room.publisher.name}</Text>
          ) : null}
          {avgRating > 0 ? (
            <View style={styles.ratingBadge}>
              <Ionicons name="star" size={11} color="#F59E0B" />
              <Text style={[styles.ratingNum, { color: themeColors.dark }]}>{avgRating.toFixed(1)}</Text>
              <Text style={[styles.ratingCount, { color: themeColors.gray }]}>({reviewCount})</Text>
            </View>
          ) : null}
        </View>
      </View>

      {/* Address */}
      {room.address ? (
        <View style={[styles.addressRow, { borderTopColor: themeColors.border }]}>
          <Ionicons name="map-outline" size={13} color={themeColors.gray} />
          <Text style={[styles.addressText, { color: themeColors.darkMid }]} numberOfLines={2}>{room.address}</Text>
        </View>
      ) : null}

      {/* Prices */}
      <PriceLine room={room} themeColors={themeColors} />

      {/* Amenities */}
      {Array.isArray(room.amenities) && room.amenities.length > 0 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.amenitiesRow} nestedScrollEnabled>
          {room.amenities.map((a) => <AmenityChip key={a} label={a} themeColors={themeColors} />)}
        </ScrollView>
      ) : null}

      {/* Expanded detail */}
      {expanded ? (
        <View style={[styles.expandedSection, { borderTopColor: themeColors.border }]}>
          {room.description ? (
            <Text style={[styles.descText, { color: themeColors.darkMid }]}>{room.description}</Text>
          ) : null}
          {room.modules_per_day ? (
            <View style={styles.moduleRow}>
              <Ionicons name="time-outline" size={13} color={themeColors.gray} />
              <Text style={[styles.moduleText, { color: themeColors.gray }]}>
                {room.modules_per_day} módulos/día · {room.module_hours || 2} hs c/u
              </Text>
            </View>
          ) : null}
          {room.available_from ? (
            <View style={styles.moduleRow}>
              <Ionicons name="calendar-outline" size={13} color={themeColors.gray} />
              <Text style={[styles.moduleText, { color: themeColors.gray }]}>
                Disponible desde {new Date(room.available_from).toLocaleDateString('es-AR', { day: 'numeric', month: 'short', year: 'numeric' })}
                {room.available_to ? ` hasta ${new Date(room.available_to).toLocaleDateString('es-AR', { day: 'numeric', month: 'short', year: 'numeric' })}` : ''}
              </Text>
            </View>
          ) : null}

          {/* Reviews section */}
          <View style={[styles.reviewsSection, { borderTopColor: themeColors.border }]}>
            <View style={styles.reviewsSectionHead}>
              <Text style={[styles.reviewsSectionTitle, { color: themeColors.gray }]}>CALIFICACIONES</Text>
              {reviewData?.userCanReview ? (
                <ActionPressable
                  onPress={() => onLeaveReview(room.id, room.title)}
                  style={[styles.leaveReviewBtn, { borderColor: themeColors.primary }]}
                  focusBorderColor={focusBorderColor}
                >
                  <Ionicons name="star-outline" size={13} color={themeColors.primary} />
                  <Text style={[styles.leaveReviewBtnText, { color: themeColors.primary }]}>Dejar reseña</Text>
                </ActionPressable>
              ) : null}
            </View>

            {reviewData?.loading ? (
              <Text style={[styles.reviewsHint, { color: themeColors.gray }]}>Cargando...</Text>
            ) : !reviewData || reviewCount === 0 ? (
              <Text style={[styles.reviewsHint, { color: themeColors.grayMid }]}>Sin calificaciones aún</Text>
            ) : (
              <>
                <View style={styles.avgRatingRow}>
                  <Text style={[styles.avgRatingNum, { color: themeColors.dark }]}>{avgRating.toFixed(1)}</Text>
                  <View style={{ gap: 4 }}>
                    <StarRow rating={avgRating} size={15} />
                    <Text style={[styles.reviewCountText, { color: themeColors.gray }]}>
                      {reviewCount} reseña{reviewCount !== 1 ? 's' : ''}
                    </Text>
                  </View>
                </View>
                {reviewData.reviews.map((r) => (
                  <ReviewItem key={r.id} review={r} themeColors={themeColors} />
                ))}
              </>
            )}
          </View>
        </View>
      ) : null}

      {/* Actions */}
      <View style={[styles.actionsRow, { borderTopColor: themeColors.border }]}>
        <ActionPressable
          style={[styles.msgBtn, { borderColor: themeColors.primary }]}
          focusBorderColor={focusBorderColor}
          onPress={onMessage}
        >
          <Ionicons name="chatbubble-outline" size={15} color={themeColors.primary} />
          <Text style={[styles.msgBtnText, { color: themeColors.primary }]}>Mensaje</Text>
        </ActionPressable>
        <PrimaryButton
          label={isReserving ? 'Reservando...' : 'Reservar'}
          onPress={onReserve}
          disabled={isReserving || room.status === 'rented'}
          gradient={room.status === 'rented' ? themeColors.gradients.indigo : themeColors.gradients.green}
          icon={<Ionicons name="calendar-number-outline" size={15} color="#fff" />}
          style={styles.reserveBtn}
        />
      </View>
    </AppCard>
  );
}

// ─── Review Modal ─────────────────────────────────────────────────────────────

function ReviewModal({ visible, roomTitle, onClose, onSubmit, submitting, themeColors }) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');

  const handleClose = () => { setRating(0); setComment(''); onClose(); };
  const handleSubmit = () => {
    if (rating === 0) {
      showToast({ type: 'warning', title: 'Seleccioná una calificación', message: '' });
      return;
    }
    onSubmit(rating, comment);
    setRating(0);
    setComment('');
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={handleClose}>
      <View style={rm.overlay}>
        <View style={[rm.sheet, { backgroundColor: themeColors.white, borderColor: themeColors.border }]}>
          <View style={rm.sheetHeader}>
            <Text style={[rm.sheetTitle, { color: themeColors.dark }]}>Calificar consultorio</Text>
            <Pressable onPress={handleClose} accessibilityRole="button" accessibilityLabel="Cerrar">
              <Ionicons name="close" size={22} color={themeColors.gray} />
            </Pressable>
          </View>
          {roomTitle ? (
            <Text style={[rm.roomSubtitle, { color: themeColors.gray }]} numberOfLines={2}>{roomTitle}</Text>
          ) : null}
          <View style={rm.starRow}>
            {[1, 2, 3, 4, 5].map((i) => (
              <Pressable
                key={i}
                onPress={() => setRating(i)}
                accessibilityRole="button"
                accessibilityLabel={`${i} estrella${i !== 1 ? 's' : ''}`}
                style={({ pressed }) => [rm.starBtn, pressed && { opacity: 0.7 }]}
              >
                <Ionicons name={i <= rating ? 'star' : 'star-outline'} size={38} color="#F59E0B" />
              </Pressable>
            ))}
          </View>
          <Text style={[rm.ratingHint, { color: themeColors.gray }]}>
            {rating === 0 ? 'Tocá las estrellas para calificar' : RATING_LABELS[rating]}
          </Text>
          <TextInput
            style={[rm.commentInput, { backgroundColor: themeColors.background, borderColor: themeColors.border, color: themeColors.dark }]}
            placeholder="Comentario (opcional)..."
            placeholderTextColor={themeColors.grayMid}
            value={comment}
            onChangeText={setComment}
            multiline
            numberOfLines={3}
            maxLength={300}
          />
          <PrimaryButton
            label={submitting ? 'Enviando...' : 'Enviar calificación'}
            onPress={handleSubmit}
            disabled={submitting || rating === 0}
            gradient={themeColors.gradients.green}
            icon={<Ionicons name="star-outline" size={16} color="#fff" />}
            style={rm.submitBtn}
          />
        </View>
      </View>
    </Modal>
  );
}

// ─── Main screen ─────────────────────────────────────────────────────────────

export default function ConsultorioMarketplaceScreen({ user }) {
  const navigation = useNavigation();
  const { resolvedTheme, isDark } = useAppTheme();
  const themeColors = getThemeColors(resolvedTheme);
  const focusBorderColor = isDark ? themeColors.darkMid : '#111827';
  const { width } = useWindowDimensions();
  const contentMaxWidth = width >= 1200 ? 1040 : width >= 992 ? 920 : '100%';

  const [rooms, setRooms] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [reservingId, setReservingId] = useState(null);

  // Favorites
  const [favorites, setFavorites] = useState(new Set());

  // Reviews: roomId → { reviews, avgRating, userCanReview, loading }
  const [roomReviewData, setRoomReviewData] = useState({});

  // Review modal
  const [reviewModal, setReviewModal] = useState(null); // { roomId, roomTitle }
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadRooms = useCallback(async () => {
    setIsLoading(true);
    try {
      setLoadError(null);
      const data = await apiRequest('/consultorio-rooms');
      setRooms(data.rooms || []);
    } catch (error) {
      setLoadError(getHttpErrorState(error, 'No se pudieron cargar los consultorios'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  const loadFavorites = useCallback(async () => {
    if (!user?.id) return;
    try {
      const data = await apiRequest('/consultorio-rooms/favorites');
      setFavorites(new Set((data.rooms || []).map((r) => r.id)));
    } catch {
      // non-critical
    }
  }, [user?.id]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([loadRooms(), loadFavorites()]);
    setRefreshing(false);
  }, [loadRooms, loadFavorites]);

  useFocusEffect(useCallback(() => {
    loadRooms();
    loadFavorites();
  }, [loadRooms, loadFavorites]));

  const filteredRooms = useMemo(() => {
    let result = rooms;
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (r) => r.title?.toLowerCase().includes(q) || r.neighborhood?.toLowerCase().includes(q) || r.address?.toLowerCase().includes(q)
      );
    }
    if (activeFilter !== 'all') {
      const fieldMap = { modulo: 'price_per_module', day: 'price_per_day', week: 'price_per_week' };
      const field = fieldMap[activeFilter];
      if (field) result = result.filter((r) => r[field] && Number(r[field]) > 0);
    }
    return result;
  }, [rooms, search, activeFilter]);

  const handleMessage = useCallback(async (room) => {
    if (!user?.id) return;
    try {
      const publisherId = room.publisher?.id;
      if (!publisherId) {
        showToast({ type: 'warning', title: 'Sin contacto', message: 'Este consultorio no tiene un publicador registrado.' });
        return;
      }
      const data = await apiRequest('/conversations', {
        method: 'POST',
        body: JSON.stringify({ participantIds: [user.id, publisherId] }),
      });
      const convId = data.conversation?.id;
      if (convId) navigation.navigate('Chat', { conversationId: convId, peerName: room.publisher.name || 'Publicador' });
    } catch (error) {
      showToast({ type: 'error', title: 'No se pudo iniciar la conversación', message: error instanceof Error ? error.message : 'Intentá nuevamente.' });
    }
  }, [user?.id, navigation]);

  const handleReserve = useCallback(async (room) => {
    if (!user?.id) return;
    setReservingId(room.id);
    try {
      await apiRequest(`/consultorio-rooms/${room.id}/reserve`, {
        method: 'POST',
        body: JSON.stringify({ userId: user.id }),
      });
      showToast({ type: 'success', title: 'Reserva enviada', message: 'El publicador recibirá tu solicitud de reserva.' });
      await loadRooms();
    } catch (error) {
      showToast({ type: 'error', title: 'No se pudo reservar', message: error instanceof Error ? error.message : 'Intentá nuevamente.' });
    } finally {
      setReservingId(null);
    }
  }, [user?.id, loadRooms]);

  const handleToggleFavorite = useCallback(async (roomId) => {
    if (!user?.id) return;
    try {
      const data = await apiRequest(`/consultorio-rooms/${roomId}/favorite`, { method: 'POST' });
      setFavorites((prev) => {
        const next = new Set(prev);
        if (data.favorited) next.add(roomId);
        else next.delete(roomId);
        return next;
      });
    } catch {
      showToast({ type: 'error', title: 'No se pudo guardar', message: 'Intentá nuevamente.' });
    }
  }, [user?.id]);

  const loadReviewsForRoom = useCallback(async (roomId) => {
    setRoomReviewData((prev) => ({ ...prev, [roomId]: { ...(prev[roomId] || {}), loading: true } }));
    try {
      const data = await apiRequest(`/consultorio-rooms/${roomId}/reviews`);
      setRoomReviewData((prev) => ({
        ...prev,
        [roomId]: { reviews: data.reviews || [], avgRating: data.avgRating || 0, userCanReview: !!data.userCanReview, loading: false },
      }));
    } catch {
      setRoomReviewData((prev) => ({ ...prev, [roomId]: { reviews: [], avgRating: 0, userCanReview: false, loading: false } }));
    }
  }, []);

  const handleSubmitReview = useCallback(async (rating, comment) => {
    if (!reviewModal) return;
    setSubmittingReview(true);
    try {
      await apiRequest(`/consultorio-rooms/${reviewModal.roomId}/reviews`, {
        method: 'POST',
        body: JSON.stringify({ rating, comment }),
      });
      showToast({ type: 'success', title: 'Calificación enviada', message: '¡Gracias por tu reseña!' });
      setReviewModal(null);
      await loadReviewsForRoom(reviewModal.roomId);
    } catch (error) {
      showToast({ type: 'error', title: 'No se pudo enviar', message: error instanceof Error ? error.message : 'Intentá nuevamente.' });
    } finally {
      setSubmittingReview(false);
    }
  }, [reviewModal, loadReviewsForRoom]);

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: themeColors.background }]}>
      <FlatList
        data={filteredRooms}
        keyExtractor={(item) => item.id}
        refreshing={refreshing}
        onRefresh={onRefresh}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={[styles.headerWrap, { maxWidth: contentMaxWidth }]}>
            {/* Banner */}
            <LinearGradient colors={themeColors.gradients.teal} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.banner}>
              <View style={styles.bannerCircle} />
              <View style={styles.bannerInner}>
                <View style={styles.bannerIconWrap}>
                  <Ionicons name="business-outline" size={26} color="#fff" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.bannerTitle}>Consultorios disponibles</Text>
                  <Text style={styles.bannerSub}>
                    {isLoading ? 'Buscando...' : `${rooms.length} publicacion${rooms.length !== 1 ? 'es' : ''}`}
                  </Text>
                </View>
              </View>
            </LinearGradient>

            {/* Search */}
            <View style={[styles.searchRow, { backgroundColor: themeColors.white, borderColor: themeColors.border, borderWidth: isDark ? 1 : 0 }]}>
              <Ionicons name="search-outline" size={16} color={themeColors.gray} />
              <TextInput
                style={[styles.searchInput, { color: themeColors.dark }]}
                placeholder="Buscar por nombre, barrio o dirección..."
                placeholderTextColor={themeColors.grayMid}
                value={search}
                onChangeText={setSearch}
                returnKeyType="search"
              />
              {search.length > 0 ? (
                <Pressable onPress={() => setSearch('')} accessibilityRole="button" accessibilityLabel="Limpiar búsqueda">
                  <Ionicons name="close-circle" size={16} color={themeColors.gray} />
                </Pressable>
              ) : null}
            </View>

            {/* Filters */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
              {FILTER_OPTIONS.map(({ key, label }) => (
                <ActionPressable
                  key={key}
                  style={[
                    styles.filterChip,
                    { borderColor: themeColors.border, backgroundColor: themeColors.background },
                    activeFilter === key && { backgroundColor: themeColors.primary, borderColor: themeColors.primary },
                  ]}
                  onPress={() => setActiveFilter(key)}
                  accessibilityLabel={label}
                >
                  <Text style={[styles.filterChipText, { color: themeColors.gray }, activeFilter === key && { color: '#fff' }]}>{label}</Text>
                </ActionPressable>
              ))}
            </ScrollView>

            {/* Publicar CTA – only for nutritionists */}
            {user?.userType === 'nutritionist' ? (
              <ActionPressable
                onPress={() => navigation.navigate('ConsultorioMyListings')}
                focusBorderColor={focusBorderColor}
                style={[styles.publishCta, { backgroundColor: themeColors.primaryLight, borderColor: themeColors.primary }]}
                accessibilityLabel="Ir a Mis Consultorios"
              >
                <View style={[styles.publishCtaIcon, { backgroundColor: themeColors.primary }]}>
                  <Ionicons name="storefront-outline" size={18} color="#fff" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.publishCtaTitle, { color: themeColors.primary }]}>¿Tenés un consultorio?</Text>
                  <Text style={[styles.publishCtaSub, { color: themeColors.primaryMid }]}>Publicalo y empezá a alquilarlo</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={themeColors.primary} />
              </ActionPressable>
            ) : null}

            {isLoading ? (
              <View style={styles.skeletonWrap}>
                <SkeletonCard lines={3} />
                <SkeletonCard lines={3} />
              </View>
            ) : null}
          </View>
        }
        renderItem={({ item }) => (
          <View style={[styles.itemWrap, { maxWidth: contentMaxWidth }]}>
            <RoomCard
              room={item}
              themeColors={themeColors}
              focusBorderColor={focusBorderColor}
              isReserving={reservingId === item.id}
              onMessage={() => handleMessage(item)}
              onReserve={() => handleReserve(item)}
              isFavorited={favorites.has(item.id)}
              onToggleFavorite={handleToggleFavorite}
              reviewData={roomReviewData[item.id]}
              onExpand={() => loadReviewsForRoom(item.id)}
              onLeaveReview={(roomId, roomTitle) => setReviewModal({ roomId, roomTitle })}
            />
          </View>
        )}
        ListHeaderComponentStyle={[styles.itemWrap, { maxWidth: contentMaxWidth }]}
        ListEmptyComponent={
          isLoading ? null : loadError ? (
            <View style={[styles.itemWrap, { maxWidth: contentMaxWidth }]}>
              <ScreenErrorState
                title={loadError.title}
                description={loadError.description}
                icon={loadError.icon}
                retryLabel={loadError.retryLabel}
                onRetry={loadRooms}
                secondaryLabel="Volver al inicio"
                onSecondary={() => navigation.navigate('Dashboard')}
              />
            </View>
          ) : (
            <View style={[styles.itemWrap, { maxWidth: contentMaxWidth }]}>
              <EmptyState
                icon="business-outline"
                title="No hay consultorios disponibles"
                description={search ? 'Probá con otra búsqueda o quitá los filtros.' : 'Todavía no hay consultorios publicados en tu zona.'}
                ctaLabel={search ? 'Limpiar búsqueda' : 'Recargar'}
                onCta={search ? () => setSearch('') : loadRooms}
              />
            </View>
          )
        }
      />

      <ReviewModal
        visible={!!reviewModal}
        roomTitle={reviewModal?.roomTitle}
        onClose={() => setReviewModal(null)}
        onSubmit={handleSubmitReview}
        submitting={submittingReview}
        themeColors={themeColors}
      />
    </SafeAreaView>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  webCursor: Platform.OS === 'web' ? { cursor: 'pointer' } : {},
  hover: { opacity: 0.96 },
  focus: { borderWidth: 2 },
  pressed: { opacity: 0.9, transform: [{ scale: 0.985 }] },

  root: { flex: 1, backgroundColor: colors.background },
  list: { paddingBottom: 32 },
  headerWrap: { width: '100%', alignSelf: 'center' },
  itemWrap: { width: '100%', alignSelf: 'center' },

  // Publish CTA
  publishCta: { flexDirection: 'row', alignItems: 'center', gap: 12, marginHorizontal: 16, marginTop: 10, padding: 14, borderRadius: radius.lg, borderWidth: 1.5 },
  publishCtaIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  publishCtaTitle: { fontSize: 14, fontWeight: '800' },
  publishCtaSub: { fontSize: 12, marginTop: 1 },

  // Banner
  banner: { paddingTop: 24, paddingBottom: 32, paddingHorizontal: 20, overflow: 'hidden' },
  bannerCircle: { position: 'absolute', width: 200, height: 200, borderRadius: 100, backgroundColor: 'rgba(255,255,255,0.07)', top: -70, right: -50 },
  bannerInner: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  bannerIconWrap: { width: 52, height: 52, borderRadius: 17, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  bannerTitle: { fontSize: 22, fontWeight: '900', color: '#fff' },
  bannerSub: { fontSize: 13, color: 'rgba(255,255,255,0.85)', marginTop: 2 },

  // Search
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: 16, marginTop: 12, borderRadius: radius.xl, paddingHorizontal: 14, paddingVertical: 10, ...shadows.sm },
  searchInput: { flex: 1, fontSize: 14, padding: 0 },

  // Filters
  filterRow: { gap: 8, paddingHorizontal: 16, paddingVertical: 10 },
  filterChip: { borderWidth: 1.5, borderRadius: radius.full, paddingHorizontal: 14, paddingVertical: 7 },
  filterChipText: { fontSize: 13, fontWeight: '700' },

  skeletonWrap: { paddingHorizontal: 16, gap: 10 },

  // Room card
  roomCard: { marginHorizontal: 16, marginTop: 10, overflow: 'hidden', borderWidth: 1, ...shadows.sm },

  // Photos
  photoWrap: { position: 'relative' },
  photoStrip: { gap: 3 },
  photo: { width: 200, height: 140, borderRadius: 0 },
  photoPlaceholder: { height: 140, alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 24 },
  photoPlaceholderText: { color: 'rgba(255,255,255,0.9)', fontSize: 15, fontWeight: '800', textAlign: 'center' },
  reservedBadge: { position: 'absolute', top: 10, left: 10, backgroundColor: 'rgba(239,68,68,0.9)', borderRadius: radius.full, paddingHorizontal: 10, paddingVertical: 4 },
  reservedBadgeText: { color: '#fff', fontSize: 11, fontWeight: '800' },
  availableBadge: { position: 'absolute', top: 10, left: 10, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(22,163,74,0.9)', borderRadius: radius.full, paddingHorizontal: 10, paddingVertical: 4 },
  availableBadgeText: { color: '#fff', fontSize: 11, fontWeight: '800' },
  favBtn: { position: 'absolute', top: 8, right: 40, backgroundColor: 'rgba(0,0,0,0.3)', borderRadius: 20, padding: 6 },
  expandToggle: { position: 'absolute', bottom: 8, right: 10, backgroundColor: 'rgba(0,0,0,0.3)', borderRadius: 20, padding: 4 },

  // Room header
  roomHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingHorizontal: 14, paddingTop: 12, paddingBottom: 6 },
  roomTitle: { fontSize: 15, fontWeight: '900', lineHeight: 20, marginBottom: 4 },
  neighborhoodBadge: { flexDirection: 'row', alignItems: 'center', gap: 3, borderRadius: radius.full, paddingHorizontal: 8, paddingVertical: 3, alignSelf: 'flex-start' },
  neighborhoodText: { fontSize: 11, fontWeight: '700' },
  publisherName: { fontSize: 12, fontWeight: '600' },
  ratingBadge: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  ratingNum: { fontSize: 12, fontWeight: '800' },
  ratingCount: { fontSize: 11 },

  // Address
  addressRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderTopWidth: 1 },
  addressText: { fontSize: 12.5, flex: 1, lineHeight: 18 },

  // Prices
  priceRow: { flexDirection: 'row', gap: 8, paddingHorizontal: 14, paddingVertical: 8, flexWrap: 'wrap' },
  priceChip: { borderWidth: 1, borderRadius: radius.md, paddingHorizontal: 10, paddingVertical: 6, alignItems: 'center', minWidth: 72 },
  priceLabel: { fontSize: 10, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.3, marginBottom: 2 },
  priceValue: { fontSize: 14, fontWeight: '900' },

  // Amenities
  amenitiesRow: { gap: 6, paddingHorizontal: 14, paddingBottom: 10 },
  amenityChip: { borderWidth: 1, borderRadius: radius.full, paddingHorizontal: 10, paddingVertical: 4 },
  amenityText: { fontSize: 11.5, fontWeight: '600' },

  // Expanded
  expandedSection: { paddingHorizontal: 14, paddingTop: 10, paddingBottom: 6, borderTopWidth: 1, gap: 6 },
  descText: { fontSize: 13, lineHeight: 19 },
  moduleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  moduleText: { fontSize: 12.5 },

  // Reviews section
  reviewsSection: { borderTopWidth: 1, marginTop: 8, paddingTop: 10, gap: 8 },
  reviewsSectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  reviewsSectionTitle: { fontSize: 11, fontWeight: '800', letterSpacing: 0.8, textTransform: 'uppercase' },
  leaveReviewBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1.5, borderRadius: radius.full, paddingHorizontal: 10, paddingVertical: 5 },
  leaveReviewBtnText: { fontSize: 12, fontWeight: '700' },
  reviewsHint: { fontSize: 13, paddingVertical: 4 },
  avgRatingRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 4 },
  avgRatingNum: { fontSize: 32, fontWeight: '900', lineHeight: 36 },
  reviewCountText: { fontSize: 12 },
  reviewItem: { borderWidth: 1, borderRadius: radius.md, padding: 10, gap: 6 },
  reviewRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  reviewAvatar: { width: 28, height: 28, borderRadius: 9, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  reviewerName: { flex: 1, fontSize: 13, fontWeight: '700' },
  reviewComment: { fontSize: 12.5, lineHeight: 18 },

  // Actions
  actionsRow: { flexDirection: 'row', gap: 10, padding: 12, borderTopWidth: 1 },
  msgBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderWidth: 1.5, borderRadius: radius.md, paddingVertical: 10 },
  msgBtnText: { fontSize: 13.5, fontWeight: '700' },
  reserveBtn: { flex: 1.4 },
});

// Review Modal styles
const rm = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  sheet: { width: '100%', maxWidth: 400, borderRadius: radius.xl, borderWidth: 1, padding: 20, gap: 12 },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sheetTitle: { fontSize: 18, fontWeight: '900' },
  roomSubtitle: { fontSize: 13, lineHeight: 18 },
  starRow: { flexDirection: 'row', justifyContent: 'center', gap: 8, paddingVertical: 8 },
  starBtn: { padding: 4 },
  ratingHint: { textAlign: 'center', fontSize: 14, fontWeight: '600', minHeight: 20 },
  commentInput: { borderWidth: 1.5, borderRadius: radius.lg, padding: 12, fontSize: 14, minHeight: 80, textAlignVertical: 'top' },
  submitBtn: { marginTop: 4 },
});
