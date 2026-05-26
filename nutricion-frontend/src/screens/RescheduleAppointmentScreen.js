import { useEffect, useMemo, useState } from 'react';
import { Platform, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { apiRequest } from '../services/api';
import { showToast } from '../services/feedback';
import { getHttpErrorState } from '../services/httpErrors';
import { colors, getThemeColors, radius, shadows } from '../theme';
import { useAppTheme } from '../components/theme/AppThemeProvider';
import EmptyState from '../components/ui/EmptyState';
import ScreenErrorState from '../components/ui/ScreenErrorState';
import { SkeletonCard } from '../components/ui/Skeleton';

// ─── Helpers ────────────────────────────────────────────────────────────────

const DAY_NAMES = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const MONTH_NAMES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

function isSameDay(a, b) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function startOfWeek(date) {
  const d = new Date(date);
  d.setDate(d.getDate() - d.getDay());
  d.setHours(0, 0, 0, 0);
  return d;
}

function formatSlotTime(iso) {
  const d = new Date(iso);
  return d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
}

function formatSlotFull(iso) {
  return new Date(iso).toLocaleString('es-AR', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

function ActionPressable({ style, children, accessibilityRole = 'button', disabled, ...props }) {
  const { resolvedTheme, isDark } = useAppTheme();
  const themeColors = getThemeColors(resolvedTheme);
  const focusBorderColor = isDark ? themeColors.darkMid : '#111827';
  return (
    <Pressable
      {...props}
      disabled={disabled}
      accessibilityRole={accessibilityRole}
      style={({ hovered, focused, pressed }) => [
        style,
        Platform.OS === 'web' ? { cursor: disabled ? 'default' : 'pointer' } : null,
        hovered && !disabled ? { opacity: 0.96 } : null,
        focused ? { borderWidth: 2, borderColor: focusBorderColor } : null,
        pressed && !disabled ? { opacity: 0.9, transform: [{ scale: 0.985 }] } : null,
      ]}
    >
      {children}
    </Pressable>
  );
}

// ─── Slot card ───────────────────────────────────────────────────────────────

function SlotCard({ slot, reschedulingSlotId, onReschedule, themeColors }) {
  const isRescheduling = reschedulingSlotId === slot.id;
  const isDisabled = Boolean(reschedulingSlotId);
  return (
    <ActionPressable
      style={styles.slotWrap}
      onPress={() => onReschedule(slot.id)}
      disabled={isDisabled}
      accessibilityLabel={`Reprogramar para ${formatSlotFull(slot.start_time)}`}
    >
      <LinearGradient
        colors={isRescheduling ? ['#9CA3AF', '#6B7280'] : themeColors.gradients.blue}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.slotBtn}
      >
        <View style={styles.slotInner}>
          <View>
            <Text style={styles.slotTime}>{isRescheduling ? 'Confirmando...' : formatSlotTime(slot.start_time)}</Text>
            <View style={styles.slotLocRow}>
              <Ionicons name="location-outline" size={12} color="rgba(255,255,255,0.8)" />
              <Text style={styles.slotLoc}>{slot.location_name || 'Consultorio'} · {slot.location_address || 'Sin dirección'}</Text>
            </View>
          </View>
          <Ionicons name={isRescheduling ? 'hourglass-outline' : 'checkmark-circle-outline'} size={22} color="#fff" />
        </View>
      </LinearGradient>
    </ActionPressable>
  );
}

// ─── Calendar view ───────────────────────────────────────────────────────────

function SlotCalendarView({ slots, reschedulingSlotId, onReschedule, weekOffset, onPrevWeek, onNextWeek, themeColors, focusBorderColor }) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const baseDate = new Date();
  baseDate.setDate(baseDate.getDate() + weekOffset * 7);
  const weekStart = startOfWeek(baseDate);

  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart);
    d.setDate(weekStart.getDate() + i);
    return d;
  });

  const defaultDay = weekDays.find((d) => isSameDay(d, today)) || weekDays[1];
  const [selectedDay, setSelectedDay] = useState(defaultDay);

  const weekStartKey = weekStart.toDateString();
  useEffect(() => {
    const d = weekDays.find((w) => isSameDay(w, today)) || weekDays[1];
    setSelectedDay(d);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [weekStartKey]);

  const daySlots = slots.filter((s) => isSameDay(new Date(s.start_time), selectedDay));
  const countPerDay = weekDays.map((d) => slots.filter((s) => isSameDay(new Date(s.start_time), d)).length);
  const weekLabel = `${weekDays[0].getDate()} ${MONTH_NAMES[weekDays[0].getMonth()]} – ${weekDays[6].getDate()} ${MONTH_NAMES[weekDays[6].getMonth()]}`;

  return (
    <View style={styles.calContainer}>
      <View style={styles.weekNav}>
        <Pressable
          onPress={onPrevWeek}
          style={({ hovered, focused, pressed }) => [
            styles.weekNavBtn,
            { backgroundColor: themeColors.primaryLight },
            hovered && styles.interactiveHover,
            focused && [styles.interactiveFocus, { borderColor: focusBorderColor }],
            pressed && styles.interactivePressed,
            Platform.OS === 'web' && { cursor: 'pointer' },
          ]}
        >
          <Ionicons name="chevron-back" size={20} color={themeColors.primary} />
        </Pressable>
        <Text style={[styles.weekLabel, { color: themeColors.dark }]}>{weekLabel}</Text>
        <Pressable
          onPress={onNextWeek}
          style={({ hovered, focused, pressed }) => [
            styles.weekNavBtn,
            { backgroundColor: themeColors.primaryLight },
            hovered && styles.interactiveHover,
            focused && [styles.interactiveFocus, { borderColor: focusBorderColor }],
            pressed && styles.interactivePressed,
            Platform.OS === 'web' && { cursor: 'pointer' },
          ]}
        >
          <Ionicons name="chevron-forward" size={20} color={themeColors.primary} />
        </Pressable>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.dayChipsScroll} contentContainerStyle={styles.dayChipsContent}>
        {weekDays.map((d, i) => {
          const isSelected = isSameDay(d, selectedDay);
          const isToday = isSameDay(d, today);
          const count = countPerDay[i];
          return (
            <Pressable
              key={i}
              onPress={() => setSelectedDay(d)}
              style={({ hovered, focused, pressed }) => [
                styles.dayChip,
                { backgroundColor: themeColors.white, borderColor: themeColors.border },
                isSelected && [styles.dayChipSelected, { backgroundColor: themeColors.primary, borderColor: themeColors.primary }],
                hovered && styles.interactiveHover,
                focused && [styles.interactiveFocus, { borderColor: focusBorderColor }],
                pressed && styles.interactivePressed,
                Platform.OS === 'web' && { cursor: 'pointer' },
              ]}
            >
              <Text style={[styles.dayChipName, { color: themeColors.gray }, isSelected && styles.dayChipNameSel]}>{DAY_NAMES[d.getDay()]}</Text>
              <Text style={[styles.dayChipNum, { color: themeColors.dark }, isSelected && styles.dayChipNumSel, isToday && !isSelected && { color: themeColors.primary, fontWeight: '900' }]}>
                {d.getDate()}
              </Text>
              {count > 0 ? (
                <View style={[styles.dayDot, { backgroundColor: themeColors.primary }, isSelected && { backgroundColor: '#fff' }]} />
              ) : null}
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={styles.dayHeaderRow}>
        <Text style={[styles.dayHeaderText, { color: themeColors.dark }]}>
          {DAY_NAMES[selectedDay.getDay()]}, {selectedDay.getDate()} de {MONTH_NAMES[selectedDay.getMonth()]}
        </Text>
        <View style={[styles.countChip, { backgroundColor: daySlots.length > 0 ? themeColors.primaryLight : themeColors.border }]}>
          <Text style={[styles.countChipText, { color: daySlots.length > 0 ? themeColors.primary : themeColors.gray }]}>
            {daySlots.length} bloque{daySlots.length !== 1 ? 's' : ''}
          </Text>
        </View>
      </View>

      <View style={styles.calSlotList}>
        {daySlots.length > 0 ? (
          daySlots.map((s) => (
            <SlotCard key={s.id} slot={s} reschedulingSlotId={reschedulingSlotId} onReschedule={onReschedule} themeColors={themeColors} />
          ))
        ) : (
          <View style={styles.dayEmpty}>
            <Ionicons name="calendar-outline" size={36} color={themeColors.grayMid} />
            <Text style={[styles.dayEmptyTitle, { color: themeColors.dark }]}>Sin horarios este día</Text>
            <Text style={[styles.dayEmptyText, { color: themeColors.gray }]}>No hay bloques disponibles para el {selectedDay.getDate()} de {MONTH_NAMES[selectedDay.getMonth()]}.</Text>
          </View>
        )}
      </View>
    </View>
  );
}

// ─── Main Screen ─────────────────────────────────────────────────────────────

export default function RescheduleAppointmentScreen({ route, user, navigation }) {
  const { resolvedTheme, isDark } = useAppTheme();
  const themeColors = getThemeColors(resolvedTheme);
  const focusBorderColor = isDark ? themeColors.darkMid : '#111827';
  const { width } = useWindowDimensions();
  const contentMaxWidth = width >= 1200 ? 1040 : width >= 992 ? 920 : '100%';
  const appointment = route.params?.appointment;

  const [slots, setSlots] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [reschedulingSlotId, setReschedulingSlotId] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [viewMode, setViewMode] = useState('list');
  const [weekOffset, setWeekOffset] = useState(0);
  const [selectedDate, setSelectedDate] = useState(null);

  const loadSlots = async () => {
    if (!appointment?.nutritionist_id) return;
    setIsLoading(true);
    try {
      setLoadError(null);
      const data = await apiRequest(`/nutritionists/${appointment.nutritionist_id}/availability`);
      setSlots(data.slots || []);
    } catch (error) {
      setLoadError(getHttpErrorState(error, 'No se pudieron cargar horarios'));
      showToast({
        type: 'error',
        title: 'No se pudieron cargar horarios',
        message: error instanceof Error ? error.message : 'Intentá nuevamente.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { loadSlots(); }, [appointment?.nutritionist_id]);

  const groupedSlots = useMemo(() => {
    const map = new Map();
    for (const slot of slots) {
      const day = new Date(slot.start_time).toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' });
      const key = new Date(slot.start_time).toLocaleDateString();
      if (!map.has(key)) map.set(key, { key, day, daySlots: [] });
      map.get(key).daySlots.push(slot);
    }
    return Array.from(map.values());
  }, [slots]);

  const availableDates = useMemo(() => groupedSlots.map((g) => g.key), [groupedSlots]);

  useEffect(() => {
    if (selectedDate && !availableDates.includes(selectedDate)) setSelectedDate(null);
  }, [availableDates, selectedDate]);

  const filteredGroups = selectedDate
    ? groupedSlots.filter((g) => g.key === selectedDate)
    : groupedSlots;

  const reschedule = async (newSlotId) => {
    if (reschedulingSlotId) return;
    setReschedulingSlotId(newSlotId);
    try {
      await apiRequest(`/appointments/${appointment.id}/reschedule`, {
        method: 'POST',
        body: JSON.stringify({ userId: user.id, newSlotId }),
      });
      showToast({ type: 'success', title: 'Turno reprogramado', message: 'Tu agenda fue actualizada.' });
      navigation.navigate('Appointments');
    } catch (error) {
      showToast({
        type: 'error',
        title: 'No se pudo reprogramar',
        message: error instanceof Error ? error.message : 'Intentá nuevamente.',
      });
    } finally {
      setReschedulingSlotId(null);
    }
  };

  const nutriName = appointment?.nutritionist_name || 'Nutricionista';
  const initials = nutriName.charAt(0).toUpperCase();

  const Header = (
    <View style={[styles.contentWrap, { maxWidth: contentMaxWidth }]}>
      <LinearGradient colors={themeColors.gradients.blue} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.header}>
        <View style={styles.nutriAvatar}>
          <Text style={styles.nutriAvatarText}>{initials}</Text>
        </View>
        <Text style={styles.headerTitle}>Reprogramar turno</Text>
        <Text style={styles.headerSub}>
          {isLoading ? 'Cargando horarios...' : `${slots.length} bloque${slots.length !== 1 ? 's' : ''} disponible${slots.length !== 1 ? 's' : ''}`}
        </Text>
        <View style={styles.flowHint}>
          <Ionicons name="refresh-circle-outline" size={12} color="rgba(255,255,255,0.9)" />
          <Text style={styles.flowHintText}>Elegí un nuevo horario con {nutriName}</Text>
        </View>
        <Text style={styles.backHint}>Al confirmar, volvés a Mis Turnos.</Text>
      </LinearGradient>

      {/* View toggle */}
      <View style={styles.toggleRow}>
        <Pressable
          onPress={() => setViewMode('list')}
          style={({ hovered, focused, pressed }) => [
            styles.toggleBtn,
            { backgroundColor: themeColors.white, borderColor: themeColors.border },
            viewMode === 'list' && [styles.toggleBtnActive, { backgroundColor: themeColors.primary, borderColor: themeColors.primary }],
            hovered && styles.interactiveHover,
            focused && [styles.interactiveFocus, { borderColor: focusBorderColor }],
            pressed && styles.interactivePressed,
            Platform.OS === 'web' && { cursor: 'pointer' },
          ]}
          accessibilityRole="button"
          accessibilityLabel="Ver como lista"
        >
          <Ionicons name="list-outline" size={16} color={viewMode === 'list' ? '#fff' : themeColors.gray} />
          <Text style={[styles.toggleText, { color: themeColors.gray }, viewMode === 'list' && styles.toggleTextActive]}>Lista</Text>
        </Pressable>
        <Pressable
          onPress={() => setViewMode('calendar')}
          style={({ hovered, focused, pressed }) => [
            styles.toggleBtn,
            { backgroundColor: themeColors.white, borderColor: themeColors.border },
            viewMode === 'calendar' && [styles.toggleBtnActive, { backgroundColor: themeColors.primary, borderColor: themeColors.primary }],
            hovered && styles.interactiveHover,
            focused && [styles.interactiveFocus, { borderColor: focusBorderColor }],
            pressed && styles.interactivePressed,
            Platform.OS === 'web' && { cursor: 'pointer' },
          ]}
          accessibilityRole="button"
          accessibilityLabel="Ver como calendario"
        >
          <Ionicons name="calendar-outline" size={16} color={viewMode === 'calendar' ? '#fff' : themeColors.gray} />
          <Text style={[styles.toggleText, { color: themeColors.gray }, viewMode === 'calendar' && styles.toggleTextActive]}>Calendario</Text>
        </Pressable>
      </View>

      {isLoading ? (
        <View style={styles.skeletonWrap}>
          <SkeletonCard lines={2} />
          <SkeletonCard lines={2} />
          <SkeletonCard lines={2} />
        </View>
      ) : null}

      {/* List mode: date filter chips */}
      {!isLoading && viewMode === 'list' && groupedSlots.length > 1 ? (
        <View style={styles.dateFilterWrap}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dateFilterContent}>
            <Pressable
              onPress={() => setSelectedDate(null)}
              style={({ hovered, pressed }) => [
                styles.dateChip,
                { borderColor: themeColors.border, backgroundColor: themeColors.white },
                !selectedDate && [styles.dateChipActive, { backgroundColor: themeColors.primaryLight, borderColor: themeColors.primary }],
                hovered && styles.interactiveHover,
                pressed && styles.interactivePressed,
                Platform.OS === 'web' && { cursor: 'pointer' },
              ]}
            >
              <Text style={[styles.dateChipText, { color: themeColors.gray }, !selectedDate && { color: themeColors.primary, fontWeight: '800' }]}>Todas las fechas</Text>
            </Pressable>
            {groupedSlots.map((g) => (
              <Pressable
                key={g.key}
                onPress={() => setSelectedDate(g.key)}
                style={({ hovered, pressed }) => [
                  styles.dateChip,
                  { borderColor: themeColors.border, backgroundColor: themeColors.white },
                  selectedDate === g.key && [styles.dateChipActive, { backgroundColor: themeColors.primaryLight, borderColor: themeColors.primary }],
                  hovered && styles.interactiveHover,
                  pressed && styles.interactivePressed,
                  Platform.OS === 'web' && { cursor: 'pointer' },
                ]}
              >
                <Text style={[styles.dateChipText, { color: themeColors.gray }, selectedDate === g.key && { color: themeColors.primary, fontWeight: '800' }]}>{g.day}</Text>
                <View style={[styles.dateChipBadge, { backgroundColor: selectedDate === g.key ? themeColors.primary : themeColors.border }]}>
                  <Text style={[styles.dateChipBadgeText, { color: selectedDate === g.key ? '#fff' : themeColors.gray }]}>{g.daySlots.length}</Text>
                </View>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      ) : null}

      {/* Calendar view */}
      {!isLoading && viewMode === 'calendar' && slots.length > 0 ? (
        <SlotCalendarView
          slots={slots}
          reschedulingSlotId={reschedulingSlotId}
          onReschedule={reschedule}
          weekOffset={weekOffset}
          onPrevWeek={() => setWeekOffset((w) => w - 1)}
          onNextWeek={() => setWeekOffset((w) => w + 1)}
          themeColors={themeColors}
          focusBorderColor={focusBorderColor}
        />
      ) : null}

      {!isLoading && viewMode === 'calendar' && slots.length === 0 && !loadError ? (
        <EmptyState
          icon="calendar-outline"
          title="No hay horarios disponibles"
          description="El nutricionista no tiene bloques abiertos. Volvé más tarde o hablá con él directamente."
          ctaLabel="Volver a mis turnos"
          onCta={() => navigation.navigate('Appointments')}
          secondaryLabel="Buscar otro nutri"
          onSecondary={() => navigation.navigate('Discover')}
        />
      ) : null}

      {!isLoading && viewMode === 'calendar' && loadError ? (
        <ScreenErrorState
          title={loadError.title}
          description={loadError.description}
          icon={loadError.icon}
          retryLabel={loadError.retryLabel}
          onRetry={loadSlots}
          secondaryLabel="Volver al inicio"
          onSecondary={() => navigation.navigate('Dashboard')}
        />
      ) : null}
    </View>
  );

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: themeColors.background }]}>
      <ScrollView contentContainerStyle={styles.list}>
        {Header}
        {!isLoading && viewMode === 'list' ? (
          loadError ? (
            <View style={[styles.contentWrap, { maxWidth: contentMaxWidth }]}>
              <ScreenErrorState
                title={loadError.title}
                description={loadError.description}
                icon={loadError.icon}
                retryLabel={loadError.retryLabel}
                onRetry={loadSlots}
                secondaryLabel="Volver al inicio"
                onSecondary={() => navigation.navigate('Dashboard')}
              />
            </View>
          ) : filteredGroups.length === 0 ? (
            <View style={[styles.contentWrap, { maxWidth: contentMaxWidth }]}>
              <EmptyState
                icon="calendar-outline"
                title="No hay horarios disponibles"
                description="El nutricionista no tiene bloques abiertos. Volvé más tarde o hablá con él directamente."
                ctaLabel="Volver a mis turnos"
                onCta={() => navigation.navigate('Appointments')}
                secondaryLabel="Buscar otro nutri"
                onSecondary={() => navigation.navigate('Discover')}
              />
            </View>
          ) : (
            filteredGroups.map((item) => (
              <View key={item.key} style={[styles.contentWrap, { maxWidth: contentMaxWidth }]}>
                <View style={[styles.dayBlock, { backgroundColor: themeColors.white, borderColor: themeColors.border, borderWidth: isDark ? 1 : 0 }]}>
                  <View style={styles.dayHeader}>
                    <Ionicons name="calendar-outline" size={16} color={themeColors.primary} />
                    <Text style={[styles.dayTitle, { color: themeColors.dark }]}>{item.day}</Text>
                  </View>
                  {item.daySlots.map((slot) => (
                    <SlotCard key={slot.id} slot={slot} reschedulingSlotId={reschedulingSlotId} onReschedule={reschedule} themeColors={themeColors} />
                  ))}
                </View>
              </View>
            ))
          )
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  interactiveHover: { opacity: 0.96 },
  interactiveFocus: { borderWidth: 2, borderColor: '#111827' },
  interactivePressed: { opacity: 0.9, transform: [{ scale: 0.985 }] },
  root: { flex: 1, backgroundColor: colors.background },
  list: { paddingBottom: 32 },
  contentWrap: { width: '100%', alignSelf: 'center' },

  // Header
  header: { paddingTop: 24, paddingBottom: 36, paddingHorizontal: 24, alignItems: 'center', gap: 8 },
  nutriAvatar: { width: 60, height: 60, borderRadius: 30, backgroundColor: 'rgba(255,255,255,0.25)', alignItems: 'center', justifyContent: 'center' },
  nutriAvatarText: { fontSize: 26, fontWeight: '900', color: '#fff' },
  headerTitle: { fontSize: 20, fontWeight: '900', color: '#fff' },
  headerSub: { fontSize: 13, color: 'rgba(255,255,255,0.85)' },
  flowHint: { marginTop: 6, flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: radius.full, paddingHorizontal: 10, paddingVertical: 5 },
  flowHintText: { color: 'rgba(255,255,255,0.92)', fontSize: 11, fontWeight: '700' },
  backHint: { marginTop: 6, fontSize: 12, color: 'rgba(255,255,255,0.9)' },
  skeletonWrap: { paddingHorizontal: 16, marginTop: 10 },

  // Toggle
  toggleRow: { flexDirection: 'row', marginHorizontal: 16, marginTop: 14, gap: 8 },
  toggleBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, borderRadius: radius.lg, backgroundColor: colors.white, borderWidth: 1.5, borderColor: colors.border, ...shadows.sm },
  toggleBtnActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  toggleText: { fontSize: 14, fontWeight: '700', color: colors.gray },
  toggleTextActive: { color: '#fff' },

  // Date filter chips (list mode)
  dateFilterWrap: { marginTop: 12 },
  dateFilterContent: { paddingHorizontal: 16, gap: 8 },
  dateChip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1.5, borderRadius: radius.full, paddingHorizontal: 12, paddingVertical: 7 },
  dateChipActive: {},
  dateChipText: { fontSize: 12, fontWeight: '700' },
  dateChipBadge: { borderRadius: 10, paddingHorizontal: 6, paddingVertical: 1 },
  dateChipBadgeText: { fontSize: 10, fontWeight: '800' },

  // List day block
  dayBlock: { backgroundColor: colors.white, borderRadius: radius.xl, marginHorizontal: 16, marginTop: 12, padding: 16, ...shadows.card },
  dayHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 12 },
  dayTitle: { fontSize: 15, fontWeight: '800', color: colors.dark },

  // Slot card
  slotWrap: { borderRadius: radius.lg, overflow: 'hidden', marginBottom: 8 },
  slotBtn: { paddingVertical: 12, paddingHorizontal: 16, borderRadius: radius.lg },
  slotInner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  slotTime: { color: '#fff', fontWeight: '700', fontSize: 14 },
  slotLocRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 },
  slotLoc: { color: 'rgba(255,255,255,0.8)', fontSize: 12 },

  // Calendar view
  calContainer: { marginTop: 4 },
  weekNav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginHorizontal: 16, marginTop: 16, marginBottom: 12 },
  weekNavBtn: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  weekLabel: { fontSize: 14, fontWeight: '700' },
  dayChipsScroll: { flexShrink: 0 },
  dayChipsContent: { paddingHorizontal: 16, gap: 8 },
  dayChip: { alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.lg, borderWidth: 1.5, minWidth: 52 },
  dayChipSelected: {},
  dayChipName: { fontSize: 11, fontWeight: '600', marginBottom: 3 },
  dayChipNameSel: { color: 'rgba(255,255,255,0.85)' },
  dayChipNum: { fontSize: 17, fontWeight: '900' },
  dayChipNumSel: { color: '#fff' },
  dayDot: { width: 5, height: 5, borderRadius: 3, marginTop: 3 },
  dayHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginHorizontal: 16, marginTop: 16, marginBottom: 4 },
  dayHeaderText: { fontSize: 14, fontWeight: '800' },
  countChip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.full },
  countChipText: { fontSize: 12, fontWeight: '700' },
  calSlotList: { paddingHorizontal: 16, marginTop: 8 },
  dayEmpty: { alignItems: 'center', paddingVertical: 40, paddingHorizontal: 32, gap: 10 },
  dayEmptyTitle: { fontSize: 16, fontWeight: '800' },
  dayEmptyText: { fontSize: 13, textAlign: 'center', lineHeight: 19 },
});
