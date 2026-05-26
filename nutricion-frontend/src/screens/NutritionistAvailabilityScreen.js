import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, FlatList, Platform, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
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
import PrimaryButton from '../components/ui/PrimaryButton';
import ScreenErrorState from '../components/ui/ScreenErrorState';
import SectionHeader from '../components/ui/SectionHeader';

const DURATION_OPTIONS = [30, 60];
const REPEAT_MODE_OPTIONS = [
  { key: 'none', label: 'Solo este día' },
  { key: 'weekdays', label: 'Lun a Vie' },
  { key: 'custom', label: 'Días específicos' },
];
const WEEKDAY_OPTIONS = [
  { key: 1, label: 'Lun' }, { key: 2, label: 'Mar' }, { key: 3, label: 'Mié' },
  { key: 4, label: 'Jue' }, { key: 5, label: 'Vie' }, { key: 6, label: 'Sáb' }, { key: 0, label: 'Dom' },
];
const DEFAULT_WEEKLY_TEMPLATES = [
  { id: 'week-morning', isSuggested: true, name: 'Semana mañana', startTime: '09:00', endTime: '13:00', durationMinutes: 30, repeatMode: 'weekdays', repeatWeeks: '4', customWeekdays: [1, 2, 3, 4, 5] },
  { id: 'week-afternoon', isSuggested: true, name: 'Semana tarde', startTime: '14:00', endTime: '18:00', durationMinutes: 30, repeatMode: 'weekdays', repeatWeeks: '4', customWeekdays: [1, 2, 3, 4, 5] },
  { id: 'mon-wed-fri', isSuggested: true, name: 'Lun-Mié-Vie', startTime: '10:00', endTime: '13:00', durationMinutes: 60, repeatMode: 'custom', repeatWeeks: '4', customWeekdays: [1, 3, 5] },
];

const getNextDays = (daysCount = 14) => {
  const now = new Date();
  return Array.from({ length: daysCount }).map((_, index) => {
    const date = new Date(now);
    date.setDate(now.getDate() + index);
    const isoDate = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    const label = date.toLocaleDateString('es-AR', { weekday: 'short', day: 'numeric', month: 'short' });
    return { isoDate, label };
  });
};

const parseTimeToMinutes = (value) => {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value.trim());
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
};

const buildIso = (dateIso, minutesFromStart) => {
  const date = new Date(`${dateIso}T00:00:00`);
  date.setHours(Math.floor(minutesFromStart / 60), minutesFromStart % 60, 0, 0);
  return date.toISOString();
};

const formatDateIso = (isoString) => {
  const date = new Date(isoString);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};

const formatHourMinute = (isoString) => {
  const date = new Date(isoString);
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
};

const DOW_LABELS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const isoDate = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const todayIso = () => isoDate(new Date());

function getWeekDays(weekOffset) {
  const now = new Date();
  const dow = now.getDay();
  const monday = new Date(now);
  monday.setDate(now.getDate() - (dow === 0 ? 6 : dow - 1) + weekOffset * 7);
  monday.setHours(0, 0, 0, 0);
  return Array.from({ length: 7 }, (_, i) => { const d = new Date(monday); d.setDate(monday.getDate() + i); return d; });
}

function getMonthGrid(monthOffset) {
  const now = new Date();
  const firstDay = new Date(now.getFullYear(), now.getMonth() + monthOffset, 1);
  const lastDay = new Date(now.getFullYear(), now.getMonth() + monthOffset + 1, 0);
  let startDow = firstDay.getDay();
  if (startDow === 0) startDow = 7;
  const cells = [];
  for (let i = startDow - 1; i > 0; i--) { const d = new Date(firstDay); d.setDate(firstDay.getDate() - i); cells.push({ date: d, current: false }); }
  for (let i = 1; i <= lastDay.getDate(); i++) cells.push({ date: new Date(firstDay.getFullYear(), firstDay.getMonth(), i), current: true });
  const rem = 42 - cells.length;
  for (let i = 1; i <= rem; i++) { const d = new Date(lastDay); d.setDate(lastDay.getDate() + i); cells.push({ date: d, current: false }); }
  return { cells, monthDate: firstDay };
}

function slotsForDate(slots, date) {
  const iso = isoDate(date);
  return slots.filter((s) => formatDateIso(s.start_time) === iso);
}

function CalNavRow({ label, onPrev, onNext, onToday, themeColors }) {
  return (
    <View style={calStyles.navRow}>
      <ActionPressable onPress={onPrev} style={calStyles.navBtn} accessibilityLabel="Anterior">
        <Ionicons name="chevron-back" size={18} color={themeColors.primary} />
      </ActionPressable>
      <ActionPressable onPress={onToday} style={calStyles.todayBtn} accessibilityLabel="Hoy">
        <Text style={[calStyles.navLabel, { color: themeColors.dark }]}>{label}</Text>
      </ActionPressable>
      <ActionPressable onPress={onNext} style={calStyles.navBtn} accessibilityLabel="Siguiente">
        <Ionicons name="chevron-forward" size={18} color={themeColors.primary} />
      </ActionPressable>
    </View>
  );
}

function WeekCalendar({ slots, weekOffset, onChangeWeek, themeColors }) {
  const days = getWeekDays(weekOffset);
  const today = todayIso();
  const weekLabel = `${days[0].toLocaleDateString('es-AR', { day: 'numeric', month: 'short' })} – ${days[6].toLocaleDateString('es-AR', { day: 'numeric', month: 'short', year: 'numeric' })}`;
  return (
    <View>
      <CalNavRow label={weekLabel} onPrev={() => onChangeWeek(-1)} onNext={() => onChangeWeek(1)} onToday={() => onChangeWeek(-weekOffset)} themeColors={themeColors} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={calStyles.weekGrid}>
        {days.map((day, i) => {
          const iso = isoDate(day);
          const daySlots = slotsForDate(slots, day);
          const isToday = iso === today;
          return (
            <View key={iso} style={calStyles.dayCol}>
              <View style={[calStyles.dayHeader, isToday && calStyles.dayHeaderToday]}>
                <Text style={[calStyles.dowLabel, isToday && calStyles.todayText]}>{DOW_LABELS[i]}</Text>
                <Text style={[calStyles.dayNum, isToday && calStyles.todayText]}>{day.getDate()}</Text>
              </View>
              {daySlots.length === 0 ? (
                <Text style={calStyles.emptyDayText}>—</Text>
              ) : (
                daySlots.map((s) => (
                  <View key={s.id} style={[calStyles.slotPill, { backgroundColor: themeColors.primaryLight, borderColor: themeColors.primary }]}>
                    <Text style={[calStyles.slotPillTime, { color: themeColors.primary }]}>{formatHourMinute(s.start_time)}</Text>
                    <Text style={[calStyles.slotPillLoc, { color: themeColors.gray }]} numberOfLines={1}>{s.location_name || 'Cons.'}</Text>
                  </View>
                ))
              )}
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

function MonthCalendar({ slots, monthOffset, onChangeMonth, themeColors, selectedDay, onSelectDay }) {
  const { cells, monthDate } = getMonthGrid(monthOffset);
  const today = todayIso();
  const monthLabel = monthDate.toLocaleDateString('es-AR', { month: 'long', year: 'numeric' });
  const selectedSlots = selectedDay ? slots.filter((s) => formatDateIso(s.start_time) === selectedDay) : [];
  return (
    <View>
      <CalNavRow
        label={monthLabel.charAt(0).toUpperCase() + monthLabel.slice(1)}
        onPrev={() => onChangeMonth(-1)}
        onNext={() => onChangeMonth(1)}
        onToday={() => onChangeMonth(-monthOffset)}
        themeColors={themeColors}
      />
      <View style={calStyles.monthGrid}>
        {DOW_LABELS.map((d) => (
          <View key={d} style={calStyles.monthHeaderCell}>
            <Text style={[calStyles.monthDowLabel, { color: themeColors.gray }]}>{d}</Text>
          </View>
        ))}
        {cells.map(({ date, current }, idx) => {
          const iso = isoDate(date);
          const daySlots = slotsForDate(slots, date);
          const isToday = iso === today;
          const isSelected = iso === selectedDay;
          return (
            <ActionPressable
              key={`${iso}-${idx}`}
              style={[calStyles.monthCell, isToday && calStyles.monthCellToday, isSelected && { backgroundColor: themeColors.primaryLight }]}
              onPress={() => onSelectDay(isSelected ? null : iso)}
              accessibilityRole="none"
            >
              <Text style={[calStyles.monthDayNum, { color: current ? themeColors.dark : themeColors.grayMid }, isToday && { color: '#fff' }]}>
                {date.getDate()}
              </Text>
              {daySlots.length > 0 ? (
                <View style={[calStyles.monthDot, { backgroundColor: isToday ? '#fff' : themeColors.primary }]}>
                  <Text style={[calStyles.monthDotCount, { color: isToday ? themeColors.primary : '#fff' }]}>{daySlots.length}</Text>
                </View>
              ) : null}
            </ActionPressable>
          );
        })}
      </View>
      {selectedDay && selectedSlots.length > 0 ? (
        <View style={calStyles.monthDetail}>
          <Text style={[calStyles.monthDetailTitle, { color: themeColors.dark }]}>
            {new Date(`${selectedDay}T12:00:00`).toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' })}
          </Text>
          {selectedSlots.map((s) => (
            <View key={s.id} style={[calStyles.monthDetailSlot, { borderColor: themeColors.border }]}>
              <Ionicons name="time-outline" size={13} color={themeColors.primary} />
              <Text style={[calStyles.monthDetailTime, { color: themeColors.dark }]}>{formatHourMinute(s.start_time)} – {formatHourMinute(s.end_time)}</Text>
              <Text style={[calStyles.monthDetailLoc, { color: themeColors.gray }]}>{s.location_name || 'Consultorio'}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

function ActionPressable({ style, activeOpacity, children, accessibilityRole = 'button', ...props }) {
  const { resolvedTheme, isDark } = useAppTheme();
  const themeColors = getThemeColors(resolvedTheme);
  const focusBorderColor = isDark ? themeColors.darkMid : '#111827';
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

export default function NutritionistAvailabilityScreen({ user }) {
  const navigation = useNavigation();
  const { resolvedTheme, isDark } = useAppTheme();
  const themeColors = getThemeColors(resolvedTheme);
  const { width } = useWindowDimensions();
  const contentMaxWidth = width >= 1200 ? 1040 : width >= 992 ? 920 : '100%';
  const dayOptions = useMemo(() => getNextDays(14), []);
  const [selectedDate, setSelectedDate] = useState(dayOptions[0]?.isoDate || '');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('13:00');
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [locationName, setLocationName] = useState('');
  const [locationAddress, setLocationAddress] = useState('');
  const [myRooms, setMyRooms] = useState([]);
  const [selectedRoomId, setSelectedRoomId] = useState(null); // null = manual
  const [repeatMode, setRepeatMode] = useState('none');
  const [repeatWeeks, setRepeatWeeks] = useState('4');
  const [customWeekdays, setCustomWeekdays] = useState([1, 3, 5]);
  const [templateName, setTemplateName] = useState('');
  const [savedTemplates, setSavedTemplates] = useState([]);
  const [editingTemplateId, setEditingTemplateId] = useState(null);
  const [slots, setSlots] = useState([]);
  const [loadError, setLoadError] = useState(null);
  const [isCreating, setIsCreating] = useState(false);
  const [editingSlotId, setEditingSlotId] = useState(null);
  const [locationDropdownOpen, setLocationDropdownOpen] = useState(false);
  const hasAutoSelectedRoom = useRef(false);
  const [calView, setCalView] = useState('list');
  const [weekOffset, setWeekOffset] = useState(0);
  const [monthOffset, setMonthOffset] = useState(0);
  const [selectedMonthDay, setSelectedMonthDay] = useState(null);
  const toastError = (title, message) => showToast({ type: 'error', title, message });
  const toastSuccess = (title, message) => showToast({ type: 'success', title, message });
  const toastWarning = (title, message) => showToast({ type: 'warning', title, message });

  const resetForm = () => {
    setSelectedDate(dayOptions[0]?.isoDate || ''); setStartTime('09:00'); setEndTime('13:00');
    setDurationMinutes(30); setRepeatMode('none'); setRepeatWeeks('4'); setCustomWeekdays([1, 3, 5]);
    setTemplateName(''); setEditingTemplateId(null); setEditingSlotId(null);
    setLocationDropdownOpen(false);
    if (myRooms.length > 0) {
      const last = myRooms[myRooms.length - 1];
      setSelectedRoomId(last.id);
      setLocationName(last.title || '');
      setLocationAddress(last.address || '');
    } else {
      setSelectedRoomId(null);
      setLocationName('');
      setLocationAddress('');
    }
  };

  const loadSlots = async () => {
    try {
      setLoadError(null);
      const data = await apiRequest(`/nutritionists/${user.id}/availability`);
      setSlots(data.slots || []);
    } catch (error) {
      setLoadError(getHttpErrorState(error, 'No se pudo cargar disponibilidad'));
      toastError('No se pudo cargar disponibilidad', error instanceof Error ? error.message : 'Intentá nuevamente.');
    }
  };

  const normalizeTemplate = (template) => ({
    id: template.id, name: template.name,
    startTime: template.start_time || template.startTime,
    endTime: template.end_time || template.endTime,
    durationMinutes: template.duration_minutes || template.durationMinutes,
    repeatMode: template.repeat_mode || template.repeatMode,
    repeatWeeks: String(template.repeat_weeks || template.repeatWeeks || 4),
    customWeekdays: Array.isArray(template.custom_weekdays) ? template.custom_weekdays : Array.isArray(template.customWeekdays) ? template.customWeekdays : [],
    isSuggested: Boolean(template.isSuggested),
  });

  const loadTemplates = async () => {
    try {
      const data = await apiRequest(`/nutritionists/${user.id}/availability-templates`);
      setSavedTemplates((data.templates || []).map(normalizeTemplate));
    } catch (error) {
      toastError('No se pudieron cargar plantillas', error instanceof Error ? error.message : 'Intentá nuevamente.');
    }
  };

  const templates = useMemo(() => [...savedTemplates, ...DEFAULT_WEEKLY_TEMPLATES.map(normalizeTemplate)], [savedTemplates]);

  const loadMyRooms = async () => {
    try {
      const data = await apiRequest(`/consultorio-rooms/mine?nutritionist_id=${user.id}`);
      setMyRooms(data.rooms || []);
    } catch {
      // non-critical
    }
  };

  useFocusEffect(useCallback(() => { Promise.all([loadSlots(), loadTemplates(), loadMyRooms()]); }, [user.id]));

  // Auto-select last created room on first load
  useEffect(() => {
    if (myRooms.length > 0 && !hasAutoSelectedRoom.current) {
      hasAutoSelectedRoom.current = true;
      const last = myRooms[myRooms.length - 1];
      setSelectedRoomId(last.id);
      setLocationName(last.title || '');
      setLocationAddress(last.address || '');
    }
  }, [myRooms]);

  const slotsPreviewCount = useMemo(() => {
    const start = parseTimeToMinutes(startTime);
    const end = parseTimeToMinutes(endTime);
    if (start === null || end === null || end <= start) return 0;
    return Math.floor((end - start) / durationMinutes);
  }, [startTime, endTime, durationMinutes]);

  const targetDates = useMemo(() => {
    if (!selectedDate) return [];
    if (repeatMode === 'none') return [selectedDate];
    const weeks = Math.max(1, Math.min(12, Number(repeatWeeks || 0)));
    if (!Number.isFinite(weeks)) return [selectedDate];
    const start = new Date(`${selectedDate}T00:00:00`);
    const dates = [];
    for (let i = 0; i < weeks * 7; i += 1) {
      const cur = new Date(start);
      cur.setDate(start.getDate() + i);
      const weekday = cur.getDay();
      if (repeatMode === 'weekdays' && (weekday === 0 || weekday === 6)) continue;
      if (repeatMode === 'custom' && !customWeekdays.includes(weekday)) continue;
      dates.push(`${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '0')}-${String(cur.getDate()).padStart(2, '0')}`);
    }
    return dates;
  }, [selectedDate, repeatMode, repeatWeeks, customWeekdays]);

  const totalBlocksPreview = slotsPreviewCount * targetDates.length;

  const updateSingleSlot = async () => {
    const startMinutes = parseTimeToMinutes(startTime);
    const endMinutes = parseTimeToMinutes(endTime);
    if (!editingSlotId || !selectedDate || startMinutes === null || endMinutes === null) {
      toastWarning('Completá fecha y horarios válidos', 'Usá formato HH:mm.');
      return;
    }
    if (endMinutes <= startMinutes) {
      toastWarning('Horario inválido', 'La hora de fin debe ser posterior a la hora de inicio.');
      return;
    }
    const nextStartIso = buildIso(selectedDate, startMinutes);
    if (new Date(nextStartIso).getTime() <= Date.now()) {
      toastWarning('Horario inválido', 'La hora de inicio debe ser futura.');
      return;
    }
    setIsCreating(true);
    try {
      await apiRequest(`/nutritionists/${user.id}/availability/${editingSlotId}`, {
        method: 'PATCH',
        body: JSON.stringify({ requesterId: user.id, startTime: nextStartIso, endTime: buildIso(selectedDate, endMinutes), locationName: locationName.trim() || null, locationAddress: locationAddress.trim() || null }),
      });
      await loadSlots();
      resetForm();
      toastSuccess('Bloque actualizado', 'Los cambios ya se guardaron.');
    } catch (error) {
      toastError('No se pudo actualizar bloque', error instanceof Error ? error.message : 'Intentá nuevamente.');
    } finally { setIsCreating(false); }
  };

  const createSlotsForDay = async () => {
    const startMinutes = parseTimeToMinutes(startTime);
    const endMinutes = parseTimeToMinutes(endTime);
    if (!selectedDate || startMinutes === null || endMinutes === null) {
      toastWarning('Elegí fecha y horarios válidos', 'Usá formato HH:mm.');
      return;
    }
    if (endMinutes <= startMinutes) {
      toastWarning('Horario inválido', 'La hora de fin debe ser posterior a la hora de inicio.');
      return;
    }
    if (slotsPreviewCount <= 0) {
      toastWarning('Rango inválido', 'Ese rango no genera bloques con la duración elegida.');
      return;
    }
    if (targetDates.length === 0) {
      toastWarning('Sin fechas válidas', 'Revisá la configuración de repetición.');
      return;
    }
    setIsCreating(true);
    let created = 0; let failed = 0; let skippedPast = 0;
    try {
      for (const dateIso of targetDates) {
        for (let blockStart = startMinutes; blockStart + durationMinutes <= endMinutes; blockStart += durationMinutes) {
          const slotStartIso = buildIso(dateIso, blockStart);
          const slotEndIso = buildIso(dateIso, blockStart + durationMinutes);
          if (new Date(slotStartIso).getTime() <= Date.now()) {
            skippedPast += 1;
            continue;
          }
          try {
            await apiRequest(`/nutritionists/${user.id}/availability`, {
              method: 'POST',
              body: JSON.stringify({ requesterId: user.id, startTime: slotStartIso, endTime: slotEndIso, locationName: locationName.trim() || null, locationAddress: locationAddress.trim() || null }),
            });
            created += 1;
          } catch { failed += 1; }
        }
      }
      await loadSlots();
      toastSuccess(
        'Disponibilidad actualizada',
        `Bloques creados: ${created}${skippedPast ? ` · Omitidos por estar en pasado: ${skippedPast}` : ''}${failed ? ` · Con error: ${failed}` : ''}`
      );
    } finally { setIsCreating(false); }
  };

  const handleSubmit = async () => { if (editingSlotId) { await updateSingleSlot(); return; } await createSlotsForDay(); };

  const handleEditSlot = (slot) => {
    setEditingSlotId(slot.id); setSelectedDate(formatDateIso(slot.start_time));
    setStartTime(formatHourMinute(slot.start_time)); setEndTime(formatHourMinute(slot.end_time));
    setLocationName(slot.location_name || ''); setLocationAddress(slot.location_address || '');
  };

  const handleDeleteSlot = (slot) => {
    Alert.alert('Eliminar bloque', '¿Seguro que querés eliminar este bloque?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: async () => {
        try {
          await apiRequest(`/nutritionists/${user.id}/availability/${slot.id}`, { method: 'DELETE', body: JSON.stringify({ requesterId: user.id }) });
          if (editingSlotId === slot.id) resetForm();
          await loadSlots();
          toastSuccess('Bloque eliminado', 'Se quitó de tu disponibilidad.');
        } catch (error) {
          toastError('No se pudo eliminar bloque', error instanceof Error ? error.message : 'Intentá nuevamente.');
        }
      }},
    ]);
  };

  const applyTemplate = (template) => { setStartTime(template.startTime); setEndTime(template.endTime); setDurationMinutes(template.durationMinutes); setRepeatMode(template.repeatMode); setRepeatWeeks(template.repeatWeeks); setCustomWeekdays(template.customWeekdays); };
  const handleEditTemplate = (template) => { setEditingTemplateId(template.id); setTemplateName(template.name); applyTemplate(template); };
  const cancelTemplateEdit = () => { setEditingTemplateId(null); setTemplateName(''); };

  const saveCurrentAsTemplate = () => {
    const tname = templateName.trim();
    if (!tname) {
      toastWarning('Plantilla', 'Escribí un nombre para la plantilla.');
      return;
    }
    if (!/^\d{2}:\d{2}$/.test(startTime) || !/^\d{2}:\d{2}$/.test(endTime)) {
      toastWarning('Plantilla', 'Start/End deben estar en formato HH:mm.');
      return;
    }
    const persist = async () => {
      try {
        const isEditing = Boolean(editingTemplateId);
        const url = isEditing ? `/nutritionists/${user.id}/availability-templates/${editingTemplateId}` : `/nutritionists/${user.id}/availability-templates`;
        await apiRequest(url, { method: isEditing ? 'PATCH' : 'POST', body: JSON.stringify({ requesterId: user.id, name: tname, startTime, endTime, durationMinutes, repeatMode, repeatWeeks: Number(repeatWeeks || 4), customWeekdays, isDefault: false }) });
        setTemplateName(''); setEditingTemplateId(null);
        await loadTemplates();
        toastSuccess('Plantilla', isEditing ? 'Plantilla actualizada' : 'Plantilla guardada');
      } catch (error) {
        toastError('No se pudo guardar plantilla', error instanceof Error ? error.message : 'Intentá nuevamente.');
      }
    };
    persist();
  };

  const deleteTemplate = (templateId) => {
    const remove = async () => {
      try {
        await apiRequest(`/nutritionists/${user.id}/availability-templates/${templateId}`, { method: 'DELETE', body: JSON.stringify({ requesterId: user.id }) });
        if (editingTemplateId === templateId) cancelTemplateEdit();
        await loadTemplates();
        toastSuccess('Plantilla eliminada', 'Se eliminó correctamente.');
      } catch (error) {
        toastError('No se pudo eliminar plantilla', error instanceof Error ? error.message : 'Intentá nuevamente.');
      }
    };
    remove();
  };

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: themeColors.background }]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={[styles.contentWrap, { maxWidth: contentMaxWidth }]}>
        <LinearGradient colors={themeColors.gradients.teal} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.header}>
          <Ionicons name="time-outline" size={28} color="#fff" />
          <Text style={styles.headerTitle}>Mi Disponibilidad</Text>
          <Text style={styles.headerSub}>{slots.length} bloque{slots.length !== 1 ? 's' : ''} creado{slots.length !== 1 ? 's' : ''}</Text>
          <View style={styles.flowHint}>
            <Ionicons name="trail-sign-outline" size={12} color="rgba(255,255,255,0.9)" />
            <Text style={styles.flowHintText}>Paso 1 de 2: definí y publicá horarios</Text>
          </View>
          <Text style={styles.backHint}>Tus pacientes verán estos bloques al agendar turnos.</Text>
        </LinearGradient>

        {editingSlotId ? (
          <View
            style={[
              styles.editBanner,
              {
                backgroundColor: isDark ? '#3F3415' : '#FFFBEB',
                borderColor: isDark ? '#A16207' : '#FCD34D',
              },
            ]}
          >
            <Ionicons name="pencil-outline" size={14} color={isDark ? '#FACC15' : '#92400E'} />
            <Text style={[styles.editBannerText, { color: isDark ? '#FCD34D' : '#92400E' }]}>Editando un bloque existente</Text>
            <ActionPressable onPress={resetForm} activeOpacity={0.85}>
              <Text style={[styles.editCancelText, { color: themeColors.primary }]}>Cancelar</Text>
            </ActionPressable>
          </View>
        ) : null}

        <AppCard style={[styles.card, { backgroundColor: themeColors.white, borderColor: themeColors.border, borderWidth: isDark ? 1 : 0 }]}>
          <Text style={[styles.sectionTitle, { color: themeColors.dark }]}>1) Día</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dayRow}>
            {dayOptions.map((day) => {
              const isSelected = day.isoDate === selectedDate;
              return (
                <ActionPressable
                  key={day.isoDate}
                  style={[
                    styles.dayChip,
                    {
                      borderColor: themeColors.border,
                      backgroundColor: themeColors.background,
                    },
                    isSelected && { backgroundColor: themeColors.primary, borderColor: themeColors.primary },
                  ]}
                  onPress={() => setSelectedDate(day.isoDate)}
                  activeOpacity={0.85}
                >
                  <Text style={[styles.dayChipText, { color: themeColors.darkMid }, isSelected && styles.dayChipTextActive]}>{day.label}</Text>
                </ActionPressable>
              );
            })}
          </ScrollView>
        </AppCard>

        <AppCard style={[styles.card, { backgroundColor: themeColors.white, borderColor: themeColors.border, borderWidth: isDark ? 1 : 0 }]}>
          <Text style={[styles.sectionTitle, { color: themeColors.dark }]}>2) Horario</Text>
          <View style={styles.row}>
            <View style={styles.timeBox}>
              <Text style={[styles.label, { color: themeColors.gray }]}>Desde (HH:mm)</Text>
              <TextInput
                style={[styles.input, { borderColor: themeColors.border, backgroundColor: themeColors.background, color: themeColors.dark }]}
                value={startTime}
                onChangeText={setStartTime}
                placeholder="09:00"
                placeholderTextColor={themeColors.grayMid}
              />
            </View>
            <View style={styles.timeBox}>
              <Text style={[styles.label, { color: themeColors.gray }]}>Hasta (HH:mm)</Text>
              <TextInput
                style={[styles.input, { borderColor: themeColors.border, backgroundColor: themeColors.background, color: themeColors.dark }]}
                value={endTime}
                onChangeText={setEndTime}
                placeholder="13:00"
                placeholderTextColor={themeColors.grayMid}
              />
            </View>
          </View>

          <Text style={[styles.sectionTitle, { color: themeColors.dark }]}>3) Duración del turno</Text>
          <View style={styles.row}>
            {DURATION_OPTIONS.map((minutes) => {
              const active = durationMinutes === minutes;
              return (
                <ActionPressable
                  key={minutes}
                  style={[
                    styles.durationChip,
                    {
                      borderColor: themeColors.border,
                      backgroundColor: themeColors.background,
                    },
                    active && { backgroundColor: themeColors.primaryLight, borderColor: themeColors.primary },
                  ]}
                  onPress={() => setDurationMinutes(minutes)}
                  disabled={Boolean(editingSlotId)}
                  activeOpacity={0.85}
                >
                  <Text style={[styles.durationChipText, { color: themeColors.darkMid }, active && { color: themeColors.primary }]}>{minutes} min</Text>
                </ActionPressable>
              );
            })}
          </View>
        </AppCard>

        {!editingSlotId ? (
          <AppCard style={[styles.card, { backgroundColor: themeColors.white, borderColor: themeColors.border, borderWidth: isDark ? 1 : 0 }]}>
            <Text style={[styles.sectionTitle, { color: themeColors.dark }]}>4) Plantillas semanales</Text>
            <View style={styles.templateCreateRow}>
              <TextInput
                style={[
                  styles.input,
                  styles.templateInput,
                  { borderColor: themeColors.border, backgroundColor: themeColors.background, color: themeColors.dark },
                ]}
                placeholder="Nombre plantilla"
                placeholderTextColor={themeColors.grayMid}
                value={templateName}
                onChangeText={setTemplateName}
              />
              <PrimaryButton
                label={editingTemplateId ? 'Actualizar' : 'Guardar'}
                onPress={saveCurrentAsTemplate}
                gradient={themeColors.gradients.teal}
                style={styles.templateSaveButton}
              />
            </View>
            {editingTemplateId ? (
              <ActionPressable onPress={cancelTemplateEdit} activeOpacity={0.85}>
                <Text style={[styles.templateCancelEdit, { color: themeColors.primary }]}>Cancelar edición de plantilla</Text>
              </ActionPressable>
            ) : null}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.templatesRow}>
              {templates.map((template) => (
                <View key={template.id} style={[styles.templateCard, { borderColor: themeColors.border, backgroundColor: themeColors.background }]}>
                  <ActionPressable onPress={() => applyTemplate(template)} activeOpacity={0.85}>
                    <Text style={[styles.templateTitle, { color: themeColors.dark }]}>{template.name}</Text>
                    <Text style={[styles.templateMeta, { color: themeColors.gray }]}>{template.startTime} a {template.endTime} · {template.durationMinutes} min</Text>
                  </ActionPressable>
                  {!template.isSuggested ? (
                    <View style={styles.templateActionsRow}>
                      <ActionPressable onPress={() => handleEditTemplate(template)} activeOpacity={0.85}>
                        <Text style={[styles.templateEdit, { color: themeColors.primary }]}>Editar</Text>
                      </ActionPressable>
                      <ActionPressable onPress={() => deleteTemplate(template.id)} activeOpacity={0.85}>
                        <Text style={[styles.templateDelete, { color: themeColors.error }]}>Eliminar</Text>
                      </ActionPressable>
                    </View>
                  ) : null}
                </View>
              ))}
            </ScrollView>

            <Text style={[styles.sectionTitle, { color: themeColors.dark }]}>5) Repetición</Text>
            <View style={styles.row}>
              {REPEAT_MODE_OPTIONS.map((option) => {
                const active = repeatMode === option.key;
                return (
                  <ActionPressable
                    key={option.key}
                    style={[
                      styles.durationChip,
                      {
                        borderColor: themeColors.border,
                        backgroundColor: themeColors.background,
                      },
                      active && { backgroundColor: themeColors.primaryLight, borderColor: themeColors.primary },
                    ]}
                    onPress={() => setRepeatMode(option.key)}
                    activeOpacity={0.85}
                  >
                    <Text style={[styles.durationChipText, { color: themeColors.darkMid }, active && { color: themeColors.primary }]}>{option.label}</Text>
                  </ActionPressable>
                );
              })}
            </View>
            {repeatMode !== 'none' ? (
              <>
                <Text style={[styles.label, { color: themeColors.gray }]}>Semanas a repetir (1-12)</Text>
                <TextInput
                  style={[styles.input, { borderColor: themeColors.border, backgroundColor: themeColors.background, color: themeColors.dark }]}
                  value={repeatWeeks}
                  onChangeText={setRepeatWeeks}
                  keyboardType="numeric"
                  placeholder="4"
                  placeholderTextColor={themeColors.grayMid}
                />
              </>
            ) : null}
            {repeatMode === 'custom' ? (
              <>
                <Text style={[styles.label, { color: themeColors.gray }]}>Días seleccionados</Text>
                <View style={styles.weekdaysRow}>
                  {WEEKDAY_OPTIONS.map((day) => {
                    const selected = customWeekdays.includes(day.key);
                    return (
                      <ActionPressable
                        key={day.key}
                        style={[
                          styles.weekdayChip,
                          { borderColor: themeColors.border },
                          selected && { borderColor: themeColors.primary, backgroundColor: themeColors.primaryLight },
                        ]}
                        onPress={() => setCustomWeekdays((prev) => prev.includes(day.key) ? prev.filter((d) => d !== day.key) : [...prev, day.key])}
                        activeOpacity={0.85}
                      >
                        <Text style={[styles.weekdayChipText, { color: themeColors.gray }, selected && { color: themeColors.primary, fontWeight: '700' }]}>{day.label}</Text>
                      </ActionPressable>
                    );
                  })}
                </View>
              </>
            ) : null}
          </AppCard>
        ) : null}

        <AppCard style={[styles.card, { backgroundColor: themeColors.white, borderColor: themeColors.border, borderWidth: isDark ? 1 : 0 }]}>
          <Text style={[styles.sectionTitle, { color: themeColors.dark }]}>{editingSlotId ? '4) Lugar de atención' : '6) Lugar de atención'}</Text>

          {/* Dropdown — shown when the nutritionist has saved rooms */}
          {myRooms.length > 0 ? (
            <View style={styles.locDropdownWrap}>
              <ActionPressable
                style={[styles.locDropdownTrigger, { borderColor: locationDropdownOpen ? themeColors.primary : themeColors.border, backgroundColor: themeColors.background }]}
                onPress={() => setLocationDropdownOpen((o) => !o)}
                accessibilityLabel="Seleccionar lugar de atención"
              >
                <Ionicons name={selectedRoomId === null ? 'create-outline' : 'business-outline'} size={16} color={themeColors.primary} />
                <Text style={[styles.locDropdownTriggerText, { color: themeColors.dark }]} numberOfLines={1}>
                  {selectedRoomId === null ? 'Ingresar manualmente' : (locationName || 'Consultorio')}
                </Text>
                <Ionicons name={locationDropdownOpen ? 'chevron-up' : 'chevron-down'} size={16} color={themeColors.gray} />
              </ActionPressable>

              {locationDropdownOpen ? (
                <View style={[styles.locDropdownList, { borderColor: themeColors.border, backgroundColor: themeColors.white }]}>
                  {myRooms.map((r) => {
                    const active = selectedRoomId === r.id;
                    return (
                      <ActionPressable
                        key={r.id}
                        style={[styles.locDropdownItem, { borderBottomColor: themeColors.border }, active && { backgroundColor: themeColors.primaryLight }]}
                        onPress={() => {
                          setSelectedRoomId(r.id);
                          setLocationName(r.title || '');
                          setLocationAddress(r.address || '');
                          setLocationDropdownOpen(false);
                        }}
                      >
                        <View style={[styles.locDropdownItemIcon, { backgroundColor: active ? themeColors.primaryLight : themeColors.background }]}>
                          <Ionicons name="business-outline" size={14} color={active ? themeColors.primary : themeColors.gray} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.locDropdownItemLabel, { color: active ? themeColors.primary : themeColors.dark }]}>{r.title || 'Sin nombre'}</Text>
                          {r.address ? <Text style={[styles.locDropdownItemSub, { color: themeColors.gray }]} numberOfLines={1}>{r.address}</Text> : null}
                        </View>
                        {active ? <Ionicons name="checkmark" size={16} color={themeColors.primary} /> : null}
                      </ActionPressable>
                    );
                  })}
                  <ActionPressable
                    style={[styles.locDropdownItem, selectedRoomId === null && { backgroundColor: themeColors.primaryLight }]}
                    onPress={() => {
                      setSelectedRoomId(null);
                      setLocationName('');
                      setLocationAddress('');
                      setLocationDropdownOpen(false);
                    }}
                  >
                    <View style={[styles.locDropdownItemIcon, { backgroundColor: selectedRoomId === null ? themeColors.primaryLight : themeColors.background }]}>
                      <Ionicons name="create-outline" size={14} color={selectedRoomId === null ? themeColors.primary : themeColors.gray} />
                    </View>
                    <Text style={[styles.locDropdownItemLabel, { color: selectedRoomId === null ? themeColors.primary : themeColors.dark }]}>Ingresar manualmente</Text>
                    {selectedRoomId === null ? <Ionicons name="checkmark" size={16} color={themeColors.primary} /> : null}
                  </ActionPressable>
                </View>
              ) : null}

              {/* Address hint when a room is selected */}
              {!locationDropdownOpen && selectedRoomId !== null && locationAddress ? (
                <View style={[styles.locAddressHint, { borderColor: themeColors.border }]}>
                  <Ionicons name="location-outline" size={12} color={themeColors.gray} />
                  <Text style={[styles.locAddressHintText, { color: themeColors.gray }]}>{locationAddress}</Text>
                </View>
              ) : null}
            </View>
          ) : null}

          {/* Manual inputs — shown when manual is selected or no rooms exist */}
          {(selectedRoomId === null || myRooms.length === 0) ? (
            <>
              <TextInput
                style={[styles.input, { borderColor: themeColors.border, backgroundColor: themeColors.background, color: themeColors.dark }]}
                placeholder="Nombre del lugar (ej: Consultorio Recoleta)"
                placeholderTextColor={themeColors.grayMid}
                value={locationName}
                onChangeText={setLocationName}
              />
              <TextInput
                style={[styles.input, { borderColor: themeColors.border, backgroundColor: themeColors.background, color: themeColors.dark }]}
                placeholder="Dirección (opcional)"
                placeholderTextColor={themeColors.grayMid}
                value={locationAddress}
                onChangeText={setLocationAddress}
              />
            </>
          ) : null}
        </AppCard>

        <View
          style={[
            styles.previewCard,
            {
              backgroundColor: themeColors.primaryLight,
              borderColor: themeColors.primary,
              borderWidth: isDark ? 1 : 0,
            },
          ]}
        >
          <Ionicons name="eye-outline" size={16} color={themeColors.primary} />
          <Text style={[styles.previewText, { color: themeColors.dark }]}>
            {editingSlotId ? 'Se actualizará 1 bloque de disponibilidad.' : `Se crearán ${totalBlocksPreview} bloques en ${targetDates.length} día(s).`}
          </Text>
        </View>

        <PrimaryButton
          label={isCreating ? (editingSlotId ? 'Guardando...' : 'Creando bloques...') : (editingSlotId ? 'Guardar cambios del bloque' : 'Crear bloques de disponibilidad')}
          icon={<Ionicons name={editingSlotId ? 'checkmark-outline' : 'add-circle-outline'} size={18} color="#fff" />}
          onPress={handleSubmit}
          disabled={isCreating}
          gradient={themeColors.gradients.teal}
          style={styles.createBtnWrap}
        />

        {loadError ? (
          <ScreenErrorState
            title={loadError.title}
            description={loadError.description}
            icon={loadError.icon}
            retryLabel={loadError.retryLabel}
            onRetry={loadSlots}
            secondaryLabel="Volver al inicio"
            onSecondary={() => navigation.navigate('Dashboard')}
          />
        ) : (
          <>
            <View style={[styles.calToggleRow, { borderColor: themeColors.border }]}>
              <SectionHeader
                title={`Bloques futuros (${slots.length})`}
                subtitle={slots.length === 0 ? 'Todavía no publicaste horarios' : 'Editá o eliminá bloques según tu agenda'}
                style={styles.slotListHeader}
              />
              <View style={[styles.calToggleBtns, { backgroundColor: themeColors.background, borderColor: themeColors.border }]}>
                {[{ key: 'list', icon: 'list-outline' }, { key: 'week', icon: 'calendar-outline' }, { key: 'month', icon: 'grid-outline' }].map(({ key, icon }) => (
                  <ActionPressable
                    key={key}
                    style={[styles.calToggleBtn, calView === key && { backgroundColor: themeColors.primary }]}
                    onPress={() => setCalView(key)}
                    accessibilityLabel={key}
                  >
                    <Ionicons name={icon} size={16} color={calView === key ? '#fff' : themeColors.gray} />
                  </ActionPressable>
                ))}
              </View>
            </View>

            {calView === 'week' ? (
              <AppCard style={[styles.calCard, { backgroundColor: themeColors.white, borderColor: themeColors.border, borderWidth: isDark ? 1 : 0 }]}>
                <WeekCalendar
                  slots={slots}
                  weekOffset={weekOffset}
                  onChangeWeek={(delta) => setWeekOffset((p) => p + delta)}
                  themeColors={themeColors}
                />
              </AppCard>
            ) : calView === 'month' ? (
              <AppCard style={[styles.calCard, { backgroundColor: themeColors.white, borderColor: themeColors.border, borderWidth: isDark ? 1 : 0 }]}>
                <MonthCalendar
                  slots={slots}
                  monthOffset={monthOffset}
                  onChangeMonth={(delta) => setMonthOffset((p) => p + delta)}
                  themeColors={themeColors}
                  selectedDay={selectedMonthDay}
                  onSelectDay={setSelectedMonthDay}
                />
              </AppCard>
            ) : (
              <FlatList
                data={slots}
                keyExtractor={(item) => item.id}
                scrollEnabled={false}
                renderItem={({ item }) => (
                  <AppCard
                    style={[
                      styles.slotCard,
                      {
                        backgroundColor: themeColors.white,
                        borderColor: themeColors.border,
                        borderWidth: isDark ? 1 : 0,
                      },
                    ]}
                  >
                    <View style={styles.slotInfo}>
                      <Text style={[styles.slotDate, { color: themeColors.dark }]}>{new Date(item.start_time).toLocaleDateString('es-AR')}</Text>
                      <Text style={[styles.slotTime, { color: themeColors.primary }]}>
                        {new Date(item.start_time).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })} a {new Date(item.end_time).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })}
                      </Text>
                      <View style={styles.slotLocRow}>
                        <Ionicons name="location-outline" size={12} color={themeColors.gray} />
                        <Text style={[styles.slotMeta, { color: themeColors.gray }]}>{item.location_name || 'Consultorio'} · {item.location_address || 'Sin dirección'}</Text>
                      </View>
                    </View>
                    <View style={styles.slotActions}>
                      <ActionPressable style={[styles.slotEditBtn, { backgroundColor: themeColors.primaryLight }]} onPress={() => handleEditSlot(item)} activeOpacity={0.85}>
                        <Ionicons name="pencil-outline" size={14} color={themeColors.primary} />
                      </ActionPressable>
                      <ActionPressable style={[styles.slotDeleteBtn, { backgroundColor: isDark ? '#3F1D1D' : '#FEF2F2' }]} onPress={() => handleDeleteSlot(item)} activeOpacity={0.85}>
                        <Ionicons name="trash-outline" size={14} color={themeColors.error} />
                      </ActionPressable>
                    </View>
                  </AppCard>
                )}
                ListEmptyComponent={
                  <EmptyState
                    icon="calendar-outline"
                    title="Todavía no publicaste disponibilidad"
                    description="Aplicá una plantilla sugerida para crear tus primeros bloques más rápido."
                    ctaLabel="Aplicar plantilla sugerida"
                    onCta={() => applyTemplate(DEFAULT_WEEKLY_TEMPLATES[0])}
                    secondaryLabel="Recargar"
                    onSecondary={loadSlots}
                  />
                }
                contentContainerStyle={{ paddingBottom: 8 }}
              />
            )}
          </>
        )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  webCursor: Platform.OS === 'web' ? { cursor: 'pointer' } : {},
  interactiveHover: { opacity: 0.96 },
  interactiveFocus: { borderWidth: 2, borderColor: '#111827' },
  interactivePressed: { opacity: 0.9, transform: [{ scale: 0.985 }] },
  root: { flex: 1, backgroundColor: colors.background },
  content: { paddingBottom: 32 },
  contentWrap: { width: '100%', alignSelf: 'center' },
  header: { paddingTop: 24, paddingBottom: 36, paddingHorizontal: 24, alignItems: 'center', gap: 6 },
  headerTitle: { fontSize: 22, fontWeight: '900', color: '#fff' },
  headerSub: { fontSize: 14, color: 'rgba(255,255,255,0.85)' },
  flowHint: { marginTop: 6, flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: radius.full, paddingHorizontal: 10, paddingVertical: 5 },
  flowHintText: { color: 'rgba(255,255,255,0.92)', fontSize: 11, fontWeight: '700' },
  backHint: { marginTop: 6, fontSize: 12, color: 'rgba(255,255,255,0.9)' },
  editBanner: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#FFFBEB', borderWidth: 1, borderColor: '#FCD34D', borderRadius: radius.lg, padding: 12, marginHorizontal: 16, marginTop: 12 },
  editBannerText: { flex: 1, color: '#92400E', fontWeight: '700', fontSize: 13 },
  editCancelText: { color: colors.primary, fontWeight: '700', fontSize: 13 },
  card: { backgroundColor: colors.white, borderRadius: radius.xl, marginHorizontal: 16, marginTop: 12, padding: 14, ...shadows.sm },
  sectionTitle: { fontSize: 14, fontWeight: '800', color: colors.dark, marginBottom: 10 },
  dayRow: { gap: 8, paddingBottom: 4 },
  dayChip: { borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.full, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: colors.background },
  dayChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  dayChipText: { color: colors.darkMid, fontWeight: '600', fontSize: 12 },
  dayChipTextActive: { color: '#fff' },
  row: { flexDirection: 'row', gap: 8, marginBottom: 4 },
  timeBox: { flex: 1 },
  label: { color: colors.gray, marginBottom: 6, fontSize: 12, fontWeight: '600' },
  input: { borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.md, padding: 11, marginBottom: 8, backgroundColor: colors.background, color: colors.dark, fontSize: 13 },
  durationChip: { flex: 1, borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.md, paddingVertical: 10, alignItems: 'center', backgroundColor: colors.background },
  durationChipActive: { backgroundColor: colors.primaryLight, borderColor: colors.primary },
  durationChipText: { color: colors.darkMid, fontWeight: '700', fontSize: 13 },
  durationChipTextActive: { color: colors.primary },
  templateCreateRow: { flexDirection: 'row', gap: 8, alignItems: 'center', marginBottom: 8 },
  templateInput: { flex: 1, marginBottom: 0 },
  templateSaveButton: { minWidth: 110 },
  templateCancelEdit: { color: colors.primary, marginTop: 4, marginBottom: 6, fontWeight: '600', fontSize: 13 },
  templatesRow: { gap: 8, paddingBottom: 4 },
  templateCard: { borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.lg, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: colors.background, minWidth: 160 },
  templateTitle: { color: colors.dark, fontWeight: '700', fontSize: 13 },
  templateMeta: { marginTop: 3, color: colors.gray, fontSize: 11 },
  templateActionsRow: { marginTop: 8, flexDirection: 'row', justifyContent: 'space-between' },
  templateEdit: { color: colors.primary, fontWeight: '700', fontSize: 12 },
  templateDelete: { color: colors.error, fontWeight: '700', fontSize: 12 },
  weekdaysRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  weekdayChip: { borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.full, paddingHorizontal: 12, paddingVertical: 7 },
  weekdayChipActive: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  weekdayChipText: { color: colors.gray, fontSize: 13 },
  weekdayChipTextActive: { color: colors.primary, fontWeight: '700' },
  previewCard: { flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 16, marginTop: 12, backgroundColor: colors.primaryLight, borderRadius: radius.lg, padding: 12 },
  previewText: { flex: 1, color: colors.dark, fontSize: 13, fontWeight: '600' },
  createBtnWrap: { marginHorizontal: 16, marginTop: 12 },
  disabled: { opacity: 0.6 },
  slotListHeader: { marginHorizontal: 16, marginTop: 20, marginBottom: 8 },
  slotCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.white, borderRadius: radius.xl, marginHorizontal: 16, marginBottom: 8, padding: 14, ...shadows.sm },
  slotInfo: { flex: 1 },
  slotDate: { fontSize: 13, fontWeight: '800', color: colors.dark },
  slotTime: { fontSize: 13, color: colors.primary, fontWeight: '700', marginTop: 2 },
  slotLocRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  slotMeta: { color: colors.gray, fontSize: 12 },
  slotActions: { flexDirection: 'row', gap: 8 },
  slotEditBtn: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  slotDeleteBtn: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#FEF2F2', alignItems: 'center', justifyContent: 'center' },
  empty: { alignItems: 'center', paddingVertical: 20, gap: 8 },
  emptyText: { color: colors.gray, fontSize: 14 },

  calToggleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 8 },
  calToggleBtns: { flexDirection: 'row', borderWidth: 1, borderRadius: radius.md, overflow: 'hidden' },
  calToggleBtn: { paddingHorizontal: 10, paddingVertical: 7 },
  calCard: { backgroundColor: colors.white, borderRadius: radius.xl, marginHorizontal: 16, marginTop: 8, padding: 12, ...shadows.sm },
  slotListHeader: { flex: 1 },
});

const calStyles = StyleSheet.create({
  navRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  navBtn: { padding: 6 },
  todayBtn: { flex: 1, alignItems: 'center' },
  navLabel: { fontSize: 14, fontWeight: '800', textAlign: 'center' },

  // Week view
  weekGrid: { gap: 6, paddingBottom: 4, paddingTop: 2 },
  dayCol: { width: 88, gap: 4 },
  dayHeader: { alignItems: 'center', paddingVertical: 6, borderRadius: 8, marginBottom: 2 },
  dayHeaderToday: { backgroundColor: colors.primary },
  dowLabel: { fontSize: 11, fontWeight: '700', color: colors.gray, textTransform: 'uppercase' },
  dayNum: { fontSize: 18, fontWeight: '900', color: colors.dark },
  todayText: { color: '#fff' },
  emptyDayText: { textAlign: 'center', color: colors.grayMid, fontSize: 16, marginTop: 4 },
  slotPill: { borderWidth: 1, borderRadius: radius.md, paddingHorizontal: 6, paddingVertical: 5, gap: 1 },
  slotPillTime: { fontSize: 12, fontWeight: '800' },
  slotPillLoc: { fontSize: 10, fontWeight: '600' },

  // Month view
  monthGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  monthHeaderCell: { width: `${100 / 7}%`, alignItems: 'center', paddingBottom: 6 },
  monthDowLabel: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase' },
  monthCell: { width: `${100 / 7}%`, aspectRatio: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 8 },
  monthCellToday: { backgroundColor: colors.primary },
  monthDayNum: { fontSize: 13, fontWeight: '700' },
  monthDot: { width: 18, height: 10, borderRadius: 5, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  monthDotCount: { fontSize: 8, fontWeight: '900' },

  // Month day detail
  monthDetail: { marginTop: 10, gap: 6 },
  monthDetailTitle: { fontSize: 13, fontWeight: '800', marginBottom: 2 },
  monthDetailSlot: { flexDirection: 'row', alignItems: 'center', gap: 8, borderTopWidth: 1, paddingTop: 6 },
  monthDetailTime: { fontSize: 13, fontWeight: '700', flex: 1 },
  monthDetailLoc: { fontSize: 12 },

  // Location dropdown
  locDropdownWrap: { marginBottom: 8 },
  locDropdownTrigger: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1.5, borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 11, marginBottom: 4 },
  locDropdownTriggerText: { flex: 1, fontSize: 13, fontWeight: '600' },
  locDropdownList: { borderWidth: 1.5, borderRadius: radius.md, marginBottom: 4, overflow: 'hidden' },
  locDropdownItem: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingVertical: 11, borderBottomWidth: 1 },
  locDropdownItemIcon: { width: 28, height: 28, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  locDropdownItemLabel: { fontSize: 13, fontWeight: '700' },
  locDropdownItemSub: { fontSize: 11, marginTop: 2 },
  locAddressHint: { flexDirection: 'row', alignItems: 'center', gap: 5, borderTopWidth: 1, paddingTop: 6, marginTop: 2 },
  locAddressHintText: { fontSize: 12 },
});
