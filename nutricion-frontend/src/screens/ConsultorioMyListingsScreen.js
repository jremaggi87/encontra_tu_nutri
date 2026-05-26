import { useCallback, useState } from 'react';
import {
  FlatList,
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
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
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
import { SkeletonCard } from '../components/ui/Skeleton';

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

function fmtArs(v) {
  if (!v || Number(v) <= 0) return null;
  return `$${Number(v).toLocaleString('es-AR')}`;
}

function fmtDate(dateStr) {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  return d.toLocaleDateString('es-AR', { day: 'numeric', month: 'short', year: 'numeric' });
}

const STATUS_CONFIG = {
  available: { label: 'Disponible', color: '#10B981', bg: '#D1FAE5' },
  rented: { label: 'Alquilado', color: '#F59E0B', bg: '#FEF3C7' },
  paused: { label: 'Pausado', color: '#6B7280', bg: '#F3F4F6' },
};

// ─── Sub-components ─────────────────────────────────────────────────────────

function ActionPressable({ style, children, accessibilityRole = 'button', focusBorderColor = '#111827', ...props }) {
  return (
    <Pressable
      {...props}
      accessibilityRole={accessibilityRole}
      style={({ hovered, focused, pressed }) => [
        style,
        Platform.OS === 'web' ? { cursor: 'pointer' } : null,
        hovered ? { opacity: 0.95 } : null,
        focused ? { borderWidth: 2, borderColor: focusBorderColor } : null,
        pressed ? { opacity: 0.85, transform: [{ scale: 0.985 }] } : null,
      ]}
    >
      {children}
    </Pressable>
  );
}

function ReservationCard({ reservation, onAccept, onReject, themeColors }) {
  const rDate = fmtDate(reservation.created_at);
  const periodLabel = reservation.period === 'modulo' ? 'Módulo' : reservation.period === 'day' ? 'Día' : reservation.period === 'week' ? 'Semana' : reservation.period;
  return (
    <View style={[rs.resCard, { backgroundColor: themeColors.grayLight, borderColor: themeColors.border }]}>
      <View style={rs.resRow}>
        <View style={[rs.resAvatar, { backgroundColor: themeColors.primaryLight }]}>
          <Ionicons name="person-outline" size={16} color={themeColors.primary} />
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={[rs.resName, { color: themeColors.dark }]} numberOfLines={1}>{reservation.renter?.name || 'Nutricionista'}</Text>
          <Text style={[rs.resEmail, { color: themeColors.gray }]} numberOfLines={1}>{reservation.renter?.email || ''}</Text>
        </View>
        {rDate ? <Text style={[rs.resDate, { color: themeColors.grayMid }]}>{rDate}</Text> : null}
      </View>
      {periodLabel ? (
        <View style={rs.resMeta}>
          <Ionicons name="calendar-outline" size={13} color={themeColors.primary} />
          <Text style={[rs.resMetaText, { color: themeColors.darkMid }]}>Modalidad: {periodLabel}</Text>
        </View>
      ) : null}
      {reservation.message ? (
        <Text style={[rs.resMessage, { color: themeColors.darkMid }]} numberOfLines={2}>{reservation.message}</Text>
      ) : null}
      <View style={rs.resActions}>
        <PrimaryButton
          label="Aceptar"
          onPress={onAccept}
          icon={<Ionicons name="checkmark-outline" size={15} color="#fff" />}
          gradient={themeColors.gradients.green}
          style={rs.resBtn}
        />
        <Pressable
          onPress={onReject}
          style={({ pressed }) => [rs.rejectBtn, { borderColor: themeColors.error }, pressed && { opacity: 0.7 }, Platform.OS === 'web' && { cursor: 'pointer' }]}
          accessibilityRole="button"
          accessibilityLabel="Rechazar reserva"
        >
          <Ionicons name="close-outline" size={15} color={themeColors.error} />
          <Text style={[rs.rejectText, { color: themeColors.error }]}>Rechazar</Text>
        </Pressable>
      </View>
    </View>
  );
}

function ListingCard({ room, onEdit, onDelete, onToggleStatus, onToggleReservations, showReservations, reservations, loadingReservations, onAcceptReservation, onRejectReservation, onMovePurpose, themeColors, focusBorderColor }) {
  const gradient = roomGradient(room.id);
  const status = STATUS_CONFIG[room.status] || STATUS_CONFIG.available;
  const prices = [
    fmtArs(room.price_per_module) && { label: `Módulo · ${fmtArs(room.price_per_module)}` },
    fmtArs(room.price_per_day) && { label: `Día · ${fmtArs(room.price_per_day)}` },
    fmtArs(room.price_per_week) && { label: `Semana · ${fmtArs(room.price_per_week)}` },
    fmtArs(room.price_per_month) && { label: `Mes · ${fmtArs(room.price_per_month)}` },
  ].filter(Boolean);

  return (
    <AppCard style={[s.card, { borderColor: themeColors.border, borderWidth: themeColors === getThemeColors('dark') ? 1 : 0 }]}>
      {/* Color strip */}
      <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={s.colorStrip} />

      {/* Header row */}
      <View style={s.cardHead}>
        <View style={s.cardTitleWrap}>
          <Text style={[s.cardTitle, { color: themeColors.dark }]} numberOfLines={2}>{room.title}</Text>
          {room.neighborhood ? (
            <View style={s.addressRow}>
              <Ionicons name="location-outline" size={12} color={themeColors.gray} />
              <Text style={[s.addressText, { color: themeColors.gray }]} numberOfLines={1}>{room.neighborhood}</Text>
            </View>
          ) : null}
        </View>
        <Badge
          label={status.label}
          backgroundColor={status.bg}
          color={status.color}
          style={s.statusBadge}
        />
      </View>

      {/* Prices */}
      {prices.length > 0 ? (
        <View style={s.priceRow}>
          {prices.map((p) => (
            <Badge key={p.label} label={p.label} backgroundColor={themeColors.primaryLight} color={themeColors.primary} style={s.priceBadge} />
          ))}
        </View>
      ) : null}

      {/* Availability period */}
      {(room.available_from || room.available_to) ? (
        <View style={s.availRow}>
          <Ionicons name="calendar-outline" size={12} color={themeColors.gray} />
          <Text style={[s.availText, { color: themeColors.gray }]}>
            {room.available_from ? fmtDate(room.available_from) : '—'}
            {' al '}
            {room.available_to ? fmtDate(room.available_to) : '—'}
          </Text>
        </View>
      ) : null}

      {/* Action buttons */}
      <View style={s.cardActions}>
        <ActionPressable
          style={[s.iconBtn, { borderColor: themeColors.border, backgroundColor: themeColors.grayLight }]}
          focusBorderColor={focusBorderColor}
          onPress={onEdit}
          accessibilityLabel="Editar consultorio"
        >
          <Ionicons name="create-outline" size={16} color={themeColors.primary} />
          <Text style={[s.iconBtnText, { color: themeColors.primary }]}>Editar</Text>
        </ActionPressable>

        <ActionPressable
          style={[s.iconBtn, { borderColor: themeColors.border, backgroundColor: themeColors.grayLight }]}
          focusBorderColor={focusBorderColor}
          onPress={onToggleReservations}
          accessibilityLabel="Ver reservas"
        >
          <Ionicons name="calendar-outline" size={16} color={themeColors.darkMid} />
          <Text style={[s.iconBtnText, { color: themeColors.darkMid }]}>
            Reservas {showReservations ? '▲' : '▼'}
          </Text>
        </ActionPressable>

        <ActionPressable
          style={[
            s.iconBtn,
            room.status === 'available'
              ? { borderColor: themeColors.border, backgroundColor: themeColors.grayLight }
              : { borderColor: '#A7F3D0', backgroundColor: '#ECFDF5' },
          ]}
          focusBorderColor={focusBorderColor}
          onPress={onToggleStatus}
          accessibilityLabel={room.status === 'available' ? 'Pausar consultorio' : 'Re-publicar consultorio'}
        >
          <Ionicons
            name={room.status === 'available' ? 'pause-circle-outline' : 'play-circle-outline'}
            size={16}
            color={room.status === 'available' ? themeColors.darkMid : '#059669'}
          />
          <Text style={[s.iconBtnText, { color: room.status === 'available' ? themeColors.darkMid : '#059669' }]}>
            {room.status === 'available' ? 'Pausar' : 'Re-publicar'}
          </Text>
        </ActionPressable>

        <ActionPressable
          style={[
            s.iconBtn,
            room.purpose === 'own_use' || !room.purpose
              ? { borderColor: '#DBEAFE', backgroundColor: '#EFF6FF' }
              : { borderColor: '#D1FAE5', backgroundColor: '#F0FDF4' },
          ]}
          focusBorderColor={focusBorderColor}
          onPress={onMovePurpose}
          accessibilityLabel={room.purpose === 'rental' ? 'Mover a uso propio' : 'Publicar en alquiler'}
        >
          <Ionicons
            name={room.purpose === 'rental' ? 'home-outline' : 'storefront-outline'}
            size={16}
            color={room.purpose === 'rental' ? '#2563EB' : '#059669'}
          />
          <Text style={[s.iconBtnText, { color: room.purpose === 'rental' ? '#2563EB' : '#059669' }]}>
            {room.purpose === 'rental' ? 'Uso propio' : 'Alquilar'}
          </Text>
        </ActionPressable>

        <ActionPressable
          style={[s.iconBtn, { borderColor: '#FEE2E2', backgroundColor: '#FFF5F5' }]}
          focusBorderColor={focusBorderColor}
          onPress={onDelete}
          accessibilityLabel="Eliminar consultorio"
        >
          <Ionicons name="trash-outline" size={16} color={themeColors.error} />
          <Text style={[s.iconBtnText, { color: themeColors.error }]}>Eliminar</Text>
        </ActionPressable>
      </View>

      {/* Reservations section */}
      {showReservations ? (
        <View style={[s.reservationsSection, { borderTopColor: themeColors.border }]}>
          <Text style={[s.reservationsTitle, { color: themeColors.gray }]}>SOLICITUDES DE RESERVA</Text>
          {loadingReservations ? (
            <View style={{ paddingHorizontal: 4 }}>
              <SkeletonCard lines={1} />
            </View>
          ) : reservations.length === 0 ? (
            <View style={s.noReservations}>
              <Ionicons name="calendar-outline" size={22} color={themeColors.grayMid} />
              <Text style={[s.noReservationsText, { color: themeColors.grayMid }]}>Sin solicitudes pendientes</Text>
            </View>
          ) : (
            reservations.map((res) => (
              <ReservationCard
                key={res.id}
                reservation={res}
                themeColors={themeColors}
                onAccept={() => onAcceptReservation(res.id)}
                onReject={() => onRejectReservation(res.id)}
              />
            ))
          )}
        </View>
      ) : null}
    </AppCard>
  );
}

// ─── Main Screen ─────────────────────────────────────────────────────────────

export default function ConsultorioMyListingsScreen({ user }) {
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
  const [activeTab, setActiveTab] = useState('rental');

  // Modal for converting own_use → rental (needs pricing)
  const [purposeModal, setPurposeModal] = useState(null); // null | room object
  const [pmPriceModule, setPmPriceModule] = useState('');
  const [pmPriceDay, setPmPriceDay] = useState('');
  const [pmPriceWeek, setPmPriceWeek] = useState('');
  const [pmPriceMonth, setPmPriceMonth] = useState('');
  const [pmStartDate, setPmStartDate] = useState('');
  const [pmEndDate, setPmEndDate] = useState('');
  const [pmSaving, setPmSaving] = useState(false);

  // Per-room reservation state
  const [expandedRoomId, setExpandedRoomId] = useState(null);
  const [reservations, setReservations] = useState({});        // roomId → []
  const [loadingReservations, setLoadingReservations] = useState({});

  const loadRooms = async () => {
    setIsLoading(true);
    try {
      setLoadError(null);
      const data = await apiRequest(`/consultorio-rooms/mine?nutritionist_id=${user.id}`);
      setRooms(data.rooms || []);
    } catch (error) {
      setLoadError(getHttpErrorState(error, 'No se pudieron cargar los consultorios'));
    } finally {
      setIsLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadRooms();
    setRefreshing(false);
  };

  useFocusEffect(useCallback(() => { loadRooms(); }, [user.id]));

  const loadReservationsForRoom = async (roomId) => {
    setLoadingReservations((prev) => ({ ...prev, [roomId]: true }));
    try {
      const data = await apiRequest(`/consultorio-rooms/${roomId}/reservations`);
      setReservations((prev) => ({ ...prev, [roomId]: data.reservations || [] }));
    } catch {
      setReservations((prev) => ({ ...prev, [roomId]: [] }));
    } finally {
      setLoadingReservations((prev) => ({ ...prev, [roomId]: false }));
    }
  };

  const toggleReservations = (roomId) => {
    if (expandedRoomId === roomId) {
      setExpandedRoomId(null);
    } else {
      setExpandedRoomId(roomId);
      if (!reservations[roomId]) loadReservationsForRoom(roomId);
    }
  };

  const handleToggleStatus = async (room) => {
    const newStatus = room.status === 'available' ? 'paused' : 'available';
    const label = newStatus === 'available' ? 'Re-publicado' : 'Pausado';
    try {
      await apiRequest(`/consultorio-rooms/${room.id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: newStatus }),
      });
      showToast({ type: 'success', title: `Consultorio ${label}`, message: `"${room.title}" está ${newStatus === 'available' ? 'disponible' : 'pausado'}.` });
      await loadRooms();
    } catch (error) {
      showToast({ type: 'error', title: 'No se pudo actualizar', message: error instanceof Error ? error.message : 'Intentá nuevamente.' });
    }
  };

  const handleDelete = async (room) => {
    try {
      await apiRequest(`/consultorio-rooms/${room.id}`, { method: 'DELETE' });
      showToast({ type: 'success', title: 'Consultorio eliminado', message: `"${room.title}" fue eliminado.` });
      await loadRooms();
    } catch (error) {
      showToast({ type: 'error', title: 'No se pudo eliminar', message: error instanceof Error ? error.message : 'Intentá nuevamente.' });
    }
  };

  const handleRespondReservation = async (roomId, reservationId, action) => {
    try {
      await apiRequest(`/consultorio-rooms/${roomId}/reservations/${reservationId}/respond`, {
        method: 'POST',
        body: JSON.stringify({ action }),
      });
      const label = action === 'accept' ? 'aceptada' : 'rechazada';
      showToast({ type: 'success', title: `Reserva ${label}`, message: '' });
      await loadReservationsForRoom(roomId);
    } catch (error) {
      showToast({ type: 'error', title: 'Error al responder', message: error instanceof Error ? error.message : 'Intentá nuevamente.' });
    }
  };

  const handleMovePurpose = async (room, targetPurpose) => {
    if (targetPurpose === 'own_use') {
      // Direct move — no pricing required
      try {
        await apiRequest(`/consultorio-rooms/${room.id}`, {
          method: 'PUT',
          body: JSON.stringify({ purpose: 'own_use' }),
        });
        showToast({ type: 'success', title: 'Movido a uso propio', message: `"${room.title}" ya no está en alquiler.` });
        await loadRooms();
      } catch (error) {
        showToast({ type: 'error', title: 'No se pudo mover', message: error instanceof Error ? error.message : 'Intentá nuevamente.' });
      }
    } else {
      // Moving to rental — open pricing modal
      setPmPriceModule(room.price_per_module ? String(room.price_per_module) : '');
      setPmPriceDay(room.price_per_day ? String(room.price_per_day) : '');
      setPmPriceWeek(room.price_per_week ? String(room.price_per_week) : '');
      setPmPriceMonth(room.price_per_month ? String(room.price_per_month) : '');
      setPmStartDate(room.available_from ? room.available_from.slice(0, 10) : '');
      setPmEndDate(room.available_to ? room.available_to.slice(0, 10) : '');
      setPurposeModal(room);
    }
  };

  const handleConfirmRental = async () => {
    if (!purposeModal) return;
    if (!pmPriceModule && !pmPriceDay && !pmPriceWeek && !pmPriceMonth) {
      showToast({ type: 'warning', title: 'Ingresá al menos un precio', message: 'Requerido para publicar en alquiler.' });
      return;
    }
    if (pmStartDate && pmEndDate && pmStartDate > pmEndDate) {
      showToast({ type: 'warning', title: 'Fechas inválidas', message: 'La fecha de inicio debe ser anterior a la fecha de fin.' });
      return;
    }
    setPmSaving(true);
    try {
      await apiRequest(`/consultorio-rooms/${purposeModal.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          purpose: 'rental',
          price_per_module: pmPriceModule ? Number(pmPriceModule) : undefined,
          price_per_day: pmPriceDay ? Number(pmPriceDay) : undefined,
          price_per_week: pmPriceWeek ? Number(pmPriceWeek) : undefined,
          price_per_month: pmPriceMonth ? Number(pmPriceMonth) : undefined,
          available_from: pmStartDate || undefined,
          available_to: pmEndDate || undefined,
        }),
      });
      showToast({ type: 'success', title: 'Publicado en alquiler', message: `"${purposeModal.title}" ya está disponible para alquilar.` });
      setPurposeModal(null);
      await loadRooms();
    } catch (error) {
      showToast({ type: 'error', title: 'No se pudo publicar', message: error instanceof Error ? error.message : 'Intentá nuevamente.' });
    } finally {
      setPmSaving(false);
    }
  };

  const filteredRooms = rooms.filter((r) => (r.purpose || 'rental') === activeTab);
  const roomSuffix = filteredRooms.length === 1 ? '' : 's';
  const countLabel = isLoading ? 'Cargando...' : `${filteredRooms.length} consultorio${roomSuffix}`;

  return (
    <SafeAreaView style={[s.root, { backgroundColor: themeColors.background }]}>
      {/* Modal: convert own_use → rental (set pricing) */}
      <Modal visible={!!purposeModal} transparent animationType="slide" onRequestClose={() => setPurposeModal(null)}>
        <View style={pm.overlay}>
          <View style={[pm.sheet, { backgroundColor: themeColors.white }]}>
            <Text style={[pm.title, { color: themeColors.dark }]}>Publicar en alquiler</Text>
            <Text style={[pm.sub, { color: themeColors.gray }]}>Ingresá al menos un precio para "{purposeModal?.title}"</Text>
            <Text style={[pm.sectionLabel, { color: themeColors.gray }]}>PRECIOS</Text>
            <TextInput
              style={[pm.input, { borderColor: themeColors.border, backgroundColor: themeColors.background, color: themeColors.dark }]}
              placeholder="Precio por módulo ($)"
              placeholderTextColor={themeColors.grayMid}
              keyboardType="decimal-pad"
              value={pmPriceModule}
              onChangeText={setPmPriceModule}
            />
            <TextInput
              style={[pm.input, { borderColor: themeColors.border, backgroundColor: themeColors.background, color: themeColors.dark }]}
              placeholder="Precio por día ($)"
              placeholderTextColor={themeColors.grayMid}
              keyboardType="decimal-pad"
              value={pmPriceDay}
              onChangeText={setPmPriceDay}
            />
            <TextInput
              style={[pm.input, { borderColor: themeColors.border, backgroundColor: themeColors.background, color: themeColors.dark }]}
              placeholder="Precio por semana ($)"
              placeholderTextColor={themeColors.grayMid}
              keyboardType="decimal-pad"
              value={pmPriceWeek}
              onChangeText={setPmPriceWeek}
            />
            <TextInput
              style={[pm.input, { borderColor: themeColors.border, backgroundColor: themeColors.background, color: themeColors.dark }]}
              placeholder="Precio por mes ($)"
              placeholderTextColor={themeColors.grayMid}
              keyboardType="decimal-pad"
              value={pmPriceMonth}
              onChangeText={setPmPriceMonth}
            />
            <Text style={[pm.sectionLabel, { color: themeColors.gray, marginTop: 4 }]}>PERÍODO DE DISPONIBILIDAD (opcional)</Text>
            <TextInput
              style={[pm.input, { borderColor: themeColors.border, backgroundColor: themeColors.background, color: themeColors.dark }]}
              placeholder="Fecha de inicio (AAAA-MM-DD)"
              placeholderTextColor={themeColors.grayMid}
              value={pmStartDate}
              onChangeText={setPmStartDate}
            />
            <TextInput
              style={[pm.input, { borderColor: themeColors.border, backgroundColor: themeColors.background, color: themeColors.dark }]}
              placeholder="Fecha de fin (AAAA-MM-DD)"
              placeholderTextColor={themeColors.grayMid}
              value={pmEndDate}
              onChangeText={setPmEndDate}
            />
            <View style={pm.actions}>
              <Pressable style={[pm.btn, pm.btnCancel, { borderColor: themeColors.border }]} onPress={() => setPurposeModal(null)}>
                <Text style={[pm.btnText, { color: themeColors.gray }]}>Cancelar</Text>
              </Pressable>
              <Pressable style={[pm.btn, pm.btnConfirm]} onPress={handleConfirmRental} disabled={pmSaving}>
                <Text style={pm.btnTextConfirm}>{pmSaving ? 'Guardando...' : 'Publicar'}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <FlatList
        data={filteredRooms}
        keyExtractor={(item) => item.id}
        contentContainerStyle={s.list}
        refreshing={refreshing}
        onRefresh={onRefresh}
        ListHeaderComponent={
          <View>
            <LinearGradient colors={themeColors.gradients.blue} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.header}>
              <View style={s.hCircle} />
              <View style={s.headerInner}>
                <View style={s.headerIconWrap}>
                  <Ionicons name="business-outline" size={24} color="#fff" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.headerTitle}>Mis Consultorios</Text>
                  <Text style={s.headerSub}>{countLabel}</Text>
                </View>
                <Pressable
                  onPress={() => navigation.navigate('ConsultorioPublish')}
                  style={({ pressed }) => [s.publishBtn, pressed && { opacity: 0.8 }, Platform.OS === 'web' && { cursor: 'pointer' }]}
                  accessibilityRole="button"
                  accessibilityLabel="Publicar nuevo consultorio"
                >
                  <Ionicons name="add" size={20} color="#fff" />
                  <Text style={s.publishBtnText}>Publicar</Text>
                </Pressable>
              </View>
            </LinearGradient>
            {/* Tabs */}
            <View style={[s.tabRow, { borderBottomColor: themeColors.border, backgroundColor: themeColors.white }]}>
              {[
                { key: 'rental', label: 'Ofrecidos en alquiler', icon: 'storefront-outline' },
                { key: 'own_use', label: 'Uso propio', icon: 'home-outline' },
              ].map((tab) => {
                const active = activeTab === tab.key;
                const tabCount = rooms.filter((r) => (r.purpose || 'rental') === tab.key).length;
                return (
                  <Pressable
                    key={tab.key}
                    onPress={() => setActiveTab(tab.key)}
                    style={[s.tab, active && [s.tabActive, { borderBottomColor: themeColors.primary }], Platform.OS === 'web' && { cursor: 'pointer' }]}
                    accessibilityRole="button"
                  >
                    <Ionicons name={tab.icon} size={15} color={active ? themeColors.primary : themeColors.gray} />
                    <Text style={[s.tabLabel, { color: active ? themeColors.primary : themeColors.gray }]}>{tab.label}</Text>
                    {tabCount > 0 ? (
                      <View style={[s.tabBadge, { backgroundColor: active ? themeColors.primary : themeColors.border }]}>
                        <Text style={[s.tabBadgeText, { color: active ? '#fff' : themeColors.gray }]}>{tabCount}</Text>
                      </View>
                    ) : null}
                  </Pressable>
                );
              })}
            </View>

            {isLoading ? (
              <View style={s.skeletonWrap}>
                <SkeletonCard lines={2} />
                <SkeletonCard lines={2} />
              </View>
            ) : null}
          </View>
        }
        ListHeaderComponentStyle={[s.contentWrap, { maxWidth: contentMaxWidth }]}
        renderItem={({ item }) => (
          <View style={[s.contentWrap, { maxWidth: contentMaxWidth }]}>
            <ListingCard
              room={item}
              themeColors={themeColors}
              focusBorderColor={focusBorderColor}
              onEdit={() => navigation.navigate('ConsultorioPublish', { room: item })}
              onToggleStatus={() => handleToggleStatus(item)}
              onDelete={() => handleDelete(item)}
              onMovePurpose={() => handleMovePurpose(item, item.purpose === 'rental' ? 'own_use' : 'rental')}
              onToggleReservations={() => toggleReservations(item.id)}
              showReservations={expandedRoomId === item.id}
              reservations={reservations[item.id] || []}
              loadingReservations={!!loadingReservations[item.id]}
              onAcceptReservation={(resId) => handleRespondReservation(item.id, resId, 'accept')}
              onRejectReservation={(resId) => handleRespondReservation(item.id, resId, 'reject')}
            />
          </View>
        )}
        ListEmptyComponent={
          isLoading ? null : loadError ? (
            <View style={[s.contentWrap, { maxWidth: contentMaxWidth }]}>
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
            <View style={[s.contentWrap, { maxWidth: contentMaxWidth }]}>
              <EmptyState
                icon="business-outline"
                title="No publicaste consultorios"
                description="Publicá tu espacio para que otros nutricionistas puedan alquilarlo."
                ctaLabel="Publicar consultorio"
                onCta={() => navigation.navigate('ConsultorioPublish')}
                secondaryLabel="Volver al inicio"
                onSecondary={() => navigation.navigate('Dashboard')}
              />
            </View>
          )
        }
      />
    </SafeAreaView>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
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
  publishBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 12, paddingVertical: 8,
    borderRadius: radius.full,
  },
  publishBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  skeletonWrap: { paddingHorizontal: 16, marginTop: 10 },

  // Card
  card: { marginHorizontal: 16, marginTop: 12, overflow: 'hidden' },
  colorStrip: { height: 4, width: '100%' },
  cardHead: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingHorizontal: 14, paddingTop: 12, paddingBottom: 6 },
  cardTitleWrap: { flex: 1 },
  cardTitle: { fontSize: 16, fontWeight: '800', marginBottom: 4 },
  addressRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  addressText: { fontSize: 12 },
  statusBadge: { flexShrink: 0 },
  priceRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingHorizontal: 14, paddingBottom: 6 },
  priceBadge: {},
  availRow: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 14, paddingBottom: 10 },
  availText: { fontSize: 11 },

  // Actions
  cardActions: { flexDirection: 'row', gap: 8, padding: 12, paddingTop: 6, flexWrap: 'wrap' },
  iconBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 12, paddingVertical: 8,
    borderRadius: radius.md, borderWidth: 1.5,
  },
  iconBtnText: { fontSize: 13, fontWeight: '700' },

  // Tabs
  tabRow: { flexDirection: 'row', borderBottomWidth: 1, marginTop: 8 },
  tab: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingVertical: 12, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabActive: { borderBottomWidth: 2 },
  tabLabel: { fontSize: 12.5, fontWeight: '700' },
  tabBadge: { borderRadius: 10, paddingHorizontal: 6, paddingVertical: 1 },
  tabBadgeText: { fontSize: 10, fontWeight: '800' },

  // Reservations section
  reservationsSection: { borderTopWidth: 1, padding: 12, gap: 10 },
  reservationsTitle: { fontSize: 11, fontWeight: '800', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 4 },
  noReservations: { alignItems: 'center', paddingVertical: 16, gap: 6 },
  noReservationsText: { fontSize: 13 },
});

// Reservation card styles
const rs = StyleSheet.create({
  resCard: { borderRadius: radius.md, borderWidth: 1.5, padding: 12, gap: 8 },
  resRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  resAvatar: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  resName: { fontSize: 14, fontWeight: '700' },
  resEmail: { fontSize: 12, marginTop: 1 },
  resDate: { fontSize: 11, flexShrink: 0 },
  resMeta: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  resMetaText: { fontSize: 12 },
  resMessage: { fontSize: 12, lineHeight: 17 },
  resActions: { flexDirection: 'row', gap: 8 },
  resBtn: { flex: 1 },
  rejectBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 5, borderWidth: 1.5, borderRadius: radius.md, paddingVertical: 10,
  },
  rejectText: { fontWeight: '700', fontSize: 13 },
});

// Modal styles
const pm = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 24, gap: 12 },
  title: { fontSize: 17, fontWeight: '900' },
  sub: { fontSize: 13, marginBottom: 4 },
  sectionLabel: { fontSize: 10, fontWeight: '800', letterSpacing: 0.8, textTransform: 'uppercase' },
  input: { borderWidth: 1.5, borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 11, fontSize: 14 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 4 },
  btn: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 13, borderRadius: radius.md },
  btnCancel: { borderWidth: 1.5 },
  btnConfirm: { backgroundColor: '#10B981' },
  btnText: { fontSize: 14, fontWeight: '700' },
  btnTextConfirm: { fontSize: 14, fontWeight: '800', color: '#fff' },
});
