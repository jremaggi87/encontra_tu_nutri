import { useCallback, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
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
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import { apiRequest } from '../services/api';
import { colors, getThemeColors, radius, shadows } from '../theme';
import { showToast } from '../services/feedback';
import { useAppTheme } from '../components/theme/AppThemeProvider';
import AppCard from '../components/ui/AppCard';
import PrimaryButton from '../components/ui/PrimaryButton';
import { SkeletonCard } from '../components/ui/Skeleton';
import { exportSectionsToPdf } from '../utils/pdfExport';

// ─── Constants ────────────────────────────────────────────────────────────────

const MEAL_TYPES = [
  { key: 'desayuno', label: 'Desayuno', icon: '☀️' },
  { key: 'almuerzo', label: 'Almuerzo', icon: '🍽️' },
  { key: 'merienda', label: 'Merienda', icon: '🫖' },
  { key: 'colacion', label: 'Colación', icon: '🥜' },
  { key: 'cena', label: 'Cena', icon: '🌙' },
  { key: 'snack', label: 'Snack', icon: '🍎' },
];

const ACTIVITY_PRESETS = ['Caminata', 'Correr', 'Bicicleta', 'Natación', 'Gimnasio', 'Yoga', 'Pilates', 'Fútbol', 'Tenis', 'Otro'];
const INTENSITIES = [
  { key: 'leve', label: 'Leve', color: '#22C55E' },
  { key: 'moderada', label: 'Moderada', color: '#F59E0B' },
  { key: 'intensa', label: 'Intensa', color: '#EF4444' },
];
const WATER_PRESETS = [
  { ml: 200, label: '1 vaso' },
  { ml: 500, label: '½ litro' },
  { ml: 750, label: '¾ litro' },
  { ml: 1000, label: '1 litro' },
];

const ENTRY_TYPE_CONFIG = {
  food: { icon: 'nutrition-outline', emoji: '🍽️', label: 'Comida', color: '#10B981' },
  activity: { icon: 'fitness-outline', emoji: '🏃', label: 'Actividad', color: '#6366F1' },
  water: { icon: 'water-outline', emoji: '💧', label: 'Agua', color: '#0EA5E9' },
  medication: { icon: 'medical-outline', emoji: '💊', label: 'Medicamento', color: '#F43F5E' },
};

const FILTERS = [
  { key: 'all', label: 'Todo', emoji: '📋' },
  { key: 'food', label: 'Comida', emoji: '🍽️' },
  { key: 'activity', label: 'Actividad', emoji: '🏃' },
  { key: 'water', label: 'Agua', emoji: '💧' },
  { key: 'weight', label: 'Peso', emoji: '⚖️', isNav: true },
  { key: 'medication', label: 'Medicamento', emoji: '💊' },
];

const WEEKDAYS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function toDateString(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function formatDisplayDate(date) {
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  if (toDateString(date) === toDateString(today)) return 'Hoy';
  if (toDateString(date) === toDateString(yesterday)) return 'Ayer';
  return date.toLocaleDateString('es-AR', { weekday: 'short', day: 'numeric', month: 'short' });
}

function formatTime(isoString) {
  try {
    const d = new Date(isoString);
    return d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
  } catch { return ''; }
}

function getDisplayTime(entry) {
  if (entry.entry_time) return entry.entry_time.substring(0, 5);
  return formatTime(entry.created_at);
}

function formatCommentTime(isoString) {
  try {
    const d = new Date(isoString);
    return d.toLocaleDateString('es-AR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  } catch { return ''; }
}

function getMealConfig(key) {
  return MEAL_TYPES.find((m) => m.key === key) || { key, label: key, icon: '🍴' };
}

function getEntryTitle(entry) {
  if (entry.entry_type === 'food') return getMealConfig(entry.meal_type).label;
  if (entry.entry_type === 'activity') return entry.activity_type || 'Actividad';
  if (entry.entry_type === 'water') {
    const ml = entry.amount_ml;
    if (!ml) return 'Agua';
    return ml >= 1000 ? `${(ml / 1000).toFixed(1)}L` : `${ml}ml`;
  }
  if (entry.entry_type === 'medication') return entry.medication_name || 'Medicamento';
  return 'Entrada';
}

function getEntrySubtitle(entry) {
  if (entry.entry_type === 'food') return entry.food_description || '';
  if (entry.entry_type === 'activity') {
    const parts = [];
    if (entry.duration_minutes) parts.push(`${entry.duration_minutes} min`);
    if (entry.intensity) parts.push(INTENSITIES.find(i => i.key === entry.intensity)?.label || entry.intensity);
    if (entry.notes) parts.push(entry.notes);
    return parts.join(' · ');
  }
  if (entry.entry_type === 'water') return entry.notes || '';
  if (entry.entry_type === 'medication') {
    const parts = [];
    if (entry.medication_dose) parts.push(entry.medication_dose);
    if (entry.medication_time) parts.push(entry.medication_time);
    if (entry.notes) parts.push(entry.notes);
    return parts.join(' · ');
  }
  return '';
}

function getEntryIcon(entry) {
  if (entry.entry_type === 'food') return getMealConfig(entry.meal_type).icon;
  return ENTRY_TYPE_CONFIG[entry.entry_type]?.emoji || '📋';
}

function buildPdfSections(entries) {
  return entries.map((entry) => ({
    heading: `${getEntryIcon(entry)} ${getEntryTitle(entry)} — ${getDisplayTime(entry)}`,
    body: [
      getEntrySubtitle(entry) || null,
      entry.entry_date
        ? `Fecha: ${new Date(entry.entry_date + 'T12:00:00').toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' })}`
        : null,
    ].filter(Boolean).join('\n') || '-',
  }));
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function FoodLogScreen({ user, navigation }) {
  const { resolvedTheme, isDark } = useAppTheme();
  const themeColors = getThemeColors(resolvedTheme);
  const fileInputRef = useRef(null);

  // View & filter
  const [viewMode, setViewMode] = useState('list'); // 'list' | 'table' | 'calendar'
  const [filter, setFilter] = useState('all');

  // Date
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [calendarMonth, setCalendarMonth] = useState(new Date());

  // Data
  const [entries, setEntries] = useState([]);
  const [monthEntries, setMonthEntries] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [comments, setComments] = useState([]);
  const [mealPlanItems, setMealPlanItems] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [goal, setGoal] = useState(null);
  const [isSharingWeek, setIsSharingWeek] = useState(false);
  const [isCopyingYesterday, setIsCopyingYesterday] = useState(false);
  const [isSendingWeeklySummary, setIsSendingWeeklySummary] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);

  // Add/edit form
  const [addingType, setAddingType] = useState(null); // 'food'|'activity'|'water'|null
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [editingEntry, setEditingEntry] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  // Food form
  const [formMealType, setFormMealType] = useState('desayuno');
  const [formFoodDesc, setFormFoodDesc] = useState('');
  const [formPhoto, setFormPhoto] = useState(null);
  const [formNutrition, setFormNutrition] = useState(null); // { calories, protein_g, carbs_g, fat_g, fiber_g, serving_size, off_product_id }

  // Activity form
  const [formActivityType, setFormActivityType] = useState('');
  const [formDuration, setFormDuration] = useState('');
  const [formIntensity, setFormIntensity] = useState('moderada');
  const [formActivityNotes, setFormActivityNotes] = useState('');

  // Water form
  const [formAmountMl, setFormAmountMl] = useState(250);
  const [formWaterNotes, setFormWaterNotes] = useState('');

  // Medication form
  const [formMedName, setFormMedName] = useState('');
  const [formMedDose, setFormMedDose] = useState('');
  const [formMedTime, setFormMedTime] = useState('');
  const [formMedNotes, setFormMedNotes] = useState('');

  // Shared time field (food / activity / water)
  const [formEntryTime, setFormEntryTime] = useState('');

  // Comments modal
  const [commentsModalEntry, setCommentsModalEntry] = useState(null);

  // ─── Load ──────────────────────────────────────────────────────────────────

  const loadDay = useCallback(async () => {
    if (!user?.id) return;
    setIsLoading(true);
    try {
      const dateStr = toDateString(selectedDate);
      const [logData, commentsData, mealPlanData, favsData, goalData] = await Promise.all([
        apiRequest(`/patients/${user.id}/log?date=${dateStr}`),
        apiRequest(`/patients/${user.id}/log-comments`).catch(() => ({ comments: [] })),
        apiRequest(`/patients/${user.id}/meal-plan-items`).catch(() => ({ items: [] })),
        apiRequest(`/patients/${user.id}/log/favorites`).catch(() => ({ entries: [] })),
        apiRequest(`/patients/${user.id}/nutrition-goals`).catch(() => ({ goal: null })),
      ]);
      setEntries(logData.entries || []);
      setComments(commentsData.comments || []);
      setMealPlanItems(mealPlanData.items || []);
      setFavorites(favsData.entries || []);
      setGoal(goalData.goal || null);
    } catch (err) {
      showToast({ type: 'error', title: 'No se pudo cargar el registro', message: err?.message });
    } finally {
      setIsLoading(false);
    }
  }, [user?.id, selectedDate]);

  const loadMonth = useCallback(async () => {
    if (!user?.id) return;
    const y = calendarMonth.getFullYear();
    const m = String(calendarMonth.getMonth() + 1).padStart(2, '0');
    const from = `${y}-${m}-01`;
    const lastDay = new Date(y, calendarMonth.getMonth() + 1, 0).getDate();
    const to = `${y}-${m}-${String(lastDay).padStart(2, '0')}`;
    try {
      const data = await apiRequest(`/patients/${user.id}/log?from=${from}&to=${to}`);
      setMonthEntries(data.entries || []);
    } catch { /* ignore */ }
  }, [user?.id, calendarMonth]);

  useFocusEffect(useCallback(() => {
    if (viewMode === 'calendar') loadMonth();
    else loadDay();
  }, [viewMode, loadDay, loadMonth]));

  // Reload month when it changes
  const prevViewMode = useRef(viewMode);
  if (prevViewMode.current !== viewMode) {
    prevViewMode.current = viewMode;
  }

  // ─── Share week PDF ────────────────────────────────────────────────────────

  const shareWeekPdf = async () => {
    if (!user?.id || isSharingWeek) return;
    setIsSharingWeek(true);
    try {
      const today = new Date();
      const from = new Date(today);
      from.setDate(from.getDate() - 6);
      const fromStr = toDateString(from);
      const toStr = toDateString(today);
      const data = await apiRequest(`/patients/${user.id}/log?from=${fromStr}&to=${toStr}`);
      const weekEntries = data.entries || [];
      if (weekEntries.length === 0) {
        showToast({ type: 'info', title: 'Sin registros', message: 'No hay entradas en los últimos 7 días.' });
        return;
      }
      // Group by date for PDF sections
      const byDate = {};
      weekEntries.forEach((e) => {
        if (!byDate[e.entry_date]) byDate[e.entry_date] = [];
        byDate[e.entry_date].push(e);
      });
      const sections = Object.keys(byDate).sort().reverse().flatMap((date) => {
        const dateLabel = new Date(date + 'T12:00:00').toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' });
        return [
          { heading: `📅 ${dateLabel}`, body: '' },
          ...byDate[date].map((entry) => ({
            heading: `  ${getEntryIcon(entry)} ${getEntryTitle(entry)}${entry.entry_time ? ` — ${entry.entry_time.substring(0, 5)}` : ''}`,
            body: [
              getEntrySubtitle(entry) || null,
              entry.calories != null ? `Calorías: ${Math.round(entry.calories)} kcal` : null,
            ].filter(Boolean).join('\n') || '-',
          })),
        ];
      });
      await exportSectionsToPdf({
        fileName: `resumen-semanal-${fromStr}-${toStr}`,
        title: `Mi resumen semanal\n${from.toLocaleDateString('es-AR', { day: 'numeric', month: 'short' })} – ${today.toLocaleDateString('es-AR', { day: 'numeric', month: 'short', year: 'numeric' })}`,
        sections,
      });
    } catch (e) {
      showToast({ type: 'error', title: 'No se pudo exportar', message: e?.message });
    } finally {
      setIsSharingWeek(false);
    }
  };

  // ─── Copy yesterday's entries ──────────────────────────────────────────────

  const copyYesterdayEntries = async () => {
    if (!user?.id || isCopyingYesterday) return;
    const yesterday = new Date(selectedDate);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = toDateString(yesterday);
    const todayStr = toDateString(selectedDate);
    setIsCopyingYesterday(true);
    try {
      const data = await apiRequest(`/patients/${user.id}/log?from=${yesterdayStr}&to=${yesterdayStr}`);
      const prevEntries = (data.entries || []).filter((e) => e.entry_type === 'food');
      if (prevEntries.length === 0) {
        showToast({ type: 'info', title: 'Sin registros', message: 'No hay entradas de comida en el día anterior.' });
        return;
      }
      let copied = 0;
      for (const entry of prevEntries) {
        try {
          await apiRequest(`/patients/${user.id}/log`, {
            method: 'POST',
            body: JSON.stringify({
              entry_type: 'food',
              entry_date: todayStr,
              entry_time: entry.entry_time || null,
              description: entry.description,
              quantity: entry.quantity || null,
              unit: entry.unit || null,
              calories: entry.calories || null,
              protein_g: entry.protein_g || null,
              carbs_g: entry.carbs_g || null,
              fat_g: entry.fat_g || null,
              meal_type: entry.meal_type || null,
            }),
          });
          copied++;
        } catch { /* skip failed entries */ }
      }
      await loadDay();
      showToast({ type: 'success', title: `${copied} entrada${copied !== 1 ? 's' : ''} copiada${copied !== 1 ? 's' : ''}`, message: 'Entradas del día anterior copiadas.' });
    } catch (e) {
      showToast({ type: 'error', title: 'No se pudo copiar', message: e?.message });
    } finally {
      setIsCopyingYesterday(false);
    }
  };

  // ─── Weekly summary push notification ─────────────────────────────────────

  const sendWeeklySummary = async () => {
    if (!user?.id || isSendingWeeklySummary) return;
    setIsSendingWeeklySummary(true);
    try {
      await apiRequest(`/patients/${user.id}/weekly-summary-push`, { method: 'POST' });
      showToast({ type: 'success', title: 'Resumen enviado', message: 'Recibiste una notificación con tu resumen semanal.' });
    } catch (e) {
      showToast({ type: 'error', title: 'No se pudo enviar', message: e?.message });
    } finally {
      setIsSendingWeeklySummary(false);
    }
  };

  // ─── Navigation ────────────────────────────────────────────────────────────

  const goToPrev = () => {
    if (viewMode === 'calendar') {
      const d = new Date(calendarMonth);
      d.setMonth(d.getMonth() - 1);
      setCalendarMonth(d);
    } else {
      const d = new Date(selectedDate);
      d.setDate(d.getDate() - 1);
      setSelectedDate(d);
    }
    closeForm();
  };

  const goToNext = () => {
    if (viewMode === 'calendar') {
      const d = new Date(calendarMonth);
      d.setMonth(d.getMonth() + 1);
      setCalendarMonth(d);
    } else {
      const d = new Date(selectedDate);
      d.setDate(d.getDate() + 1);
      setSelectedDate(d);
    }
    closeForm();
  };

  const goToToday = () => {
    setSelectedDate(new Date());
    setCalendarMonth(new Date());
    closeForm();
  };

  // ─── Form helpers ──────────────────────────────────────────────────────────

  const openAdd = (type) => {
    setEditingEntry(null);
    setAddingType(type);
    setShowAddMenu(false);
    setFormMealType('desayuno');
    setFormFoodDesc('');
    setFormPhoto(null);
    setFormNutrition(null);
    setFormActivityType('');
    setFormDuration('');
    setFormIntensity('moderada');
    setFormActivityNotes('');
    setFormAmountMl(250);
    setFormWaterNotes('');
    setFormMedName('');
    setFormMedDose('');
    setFormMedTime('');
    setFormMedNotes('');
    setFormEntryTime('');
  };

  const openEdit = (entry) => {
    setEditingEntry(entry);
    setAddingType(entry.entry_type);
    setShowAddMenu(false);
    setFormEntryTime(entry.entry_time ? entry.entry_time.substring(0, 5) : '');
    if (entry.entry_type === 'food') {
      setFormMealType(entry.meal_type || 'desayuno');
      setFormFoodDesc(entry.food_description || '');
      setFormPhoto(entry.photo_url || null);
      setFormNutrition(
        (entry.calories != null || entry.protein_g != null || entry.carbs_g != null || entry.fat_g != null)
          ? { calories: entry.calories, protein_g: entry.protein_g, carbs_g: entry.carbs_g, fat_g: entry.fat_g, fiber_g: entry.fiber_g, serving_size: entry.serving_size, off_product_id: entry.off_product_id }
          : null
      );
    } else if (entry.entry_type === 'activity') {
      setFormActivityType(entry.activity_type || '');
      setFormDuration(entry.duration_minutes ? String(entry.duration_minutes) : '');
      setFormIntensity(entry.intensity || 'moderada');
      setFormActivityNotes(entry.notes || '');
    } else if (entry.entry_type === 'water') {
      setFormAmountMl(entry.amount_ml || 250);
      setFormWaterNotes(entry.notes || '');
    } else if (entry.entry_type === 'medication') {
      setFormMedName(entry.medication_name || '');
      setFormMedDose(entry.medication_dose || '');
      setFormMedTime(entry.medication_time || '');
      setFormMedNotes(entry.notes || '');
    }
  };

  const openDuplicate = (entry) => {
    setEditingEntry(null); // no ID → creates new
    setAddingType(entry.entry_type);
    setShowAddMenu(false);
    setFormEntryTime(entry.entry_time ? entry.entry_time.substring(0, 5) : '');
    if (entry.entry_type === 'food') {
      setFormMealType(entry.meal_type || 'desayuno');
      setFormFoodDesc(entry.food_description || '');
      setFormPhoto(null); // don't duplicate photo
      setFormNutrition(
        (entry.calories != null || entry.protein_g != null || entry.carbs_g != null || entry.fat_g != null)
          ? { calories: entry.calories, protein_g: entry.protein_g, carbs_g: entry.carbs_g, fat_g: entry.fat_g, fiber_g: entry.fiber_g, serving_size: entry.serving_size, off_product_id: entry.off_product_id }
          : null
      );
    } else if (entry.entry_type === 'activity') {
      setFormActivityType(entry.activity_type || '');
      setFormDuration(entry.duration_minutes ? String(entry.duration_minutes) : '');
      setFormIntensity(entry.intensity || 'moderada');
      setFormActivityNotes(entry.notes || '');
    } else if (entry.entry_type === 'water') {
      setFormAmountMl(entry.amount_ml || 250);
      setFormWaterNotes(entry.notes || '');
    } else if (entry.entry_type === 'medication') {
      setFormMedName(entry.medication_name || '');
      setFormMedDose(entry.medication_dose || '');
      setFormMedTime(entry.medication_time || '');
      setFormMedNotes(entry.notes || '');
    }
  };

  const closeForm = () => {
    setAddingType(null);
    setEditingEntry(null);
    setShowAddMenu(false);
  };

  // ─── Photo ─────────────────────────────────────────────────────────────────

  const handlePickPhotoWeb = () => fileInputRef.current?.click();

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => { if (evt.target?.result) setFormPhoto(evt.target.result); };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handlePickPhotoNative = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') { Alert.alert('Permiso requerido', 'Necesitamos acceso a tu galería.'); return; }
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsEditing: true, quality: 0.8 });
      if (!result.canceled && result.assets?.[0]) {
        const manipulated = await ImageManipulator.manipulateAsync(result.assets[0].uri, [{ resize: { width: 600 } }], { compress: 0.75, format: ImageManipulator.SaveFormat.JPEG, base64: true });
        if (manipulated.base64) setFormPhoto(`data:image/jpeg;base64,${manipulated.base64}`);
      }
    } catch { showToast({ type: 'error', title: 'No se pudo seleccionar la foto' }); }
  };

  const handlePickPhoto = Platform.OS === 'web' ? handlePickPhotoWeb : handlePickPhotoNative;

  // ─── Save ──────────────────────────────────────────────────────────────────

  const handleSave = async () => {
    const dateStr = toDateString(selectedDate);
    const basePayload = { entry_type: addingType, entry_date: dateStr };
    let payload = { ...basePayload };

    const entryTime = formEntryTime.trim() || null;
    if (addingType === 'food') {
      if (!formFoodDesc.trim()) { showToast({ type: 'error', title: 'Descripción requerida' }); return; }
      payload = { ...payload, meal_type: formMealType, food_description: formFoodDesc.trim(), photo_url: formPhoto, entry_time: entryTime, ...(formNutrition || {}) };
    } else if (addingType === 'activity') {
      if (!formActivityType.trim()) { showToast({ type: 'error', title: 'Tipo de actividad requerido' }); return; }
      payload = { ...payload, activity_type: formActivityType.trim(), duration_minutes: formDuration ? parseInt(formDuration, 10) : null, intensity: formIntensity, notes: formActivityNotes.trim() || null, entry_time: entryTime };
    } else if (addingType === 'water') {
      payload = { ...payload, amount_ml: formAmountMl, notes: formWaterNotes.trim() || null, entry_time: entryTime };
    } else if (addingType === 'medication') {
      if (!formMedName.trim()) { showToast({ type: 'error', title: 'Nombre del medicamento requerido' }); return; }
      payload = { ...payload, medication_name: formMedName.trim(), medication_dose: formMedDose.trim() || null, medication_time: formMedTime.trim() || null, notes: formMedNotes.trim() || null };
    }

    setIsSaving(true);
    try {
      if (editingEntry) {
        const data = await apiRequest(`/patients/${user.id}/log/${editingEntry.id}`, { method: 'PATCH', body: JSON.stringify(payload) });
        setEntries((prev) => prev.map((e) => (e.id === editingEntry.id ? data.entry : e)));
        showToast({ type: 'success', title: 'Entrada actualizada' });
      } else {
        const data = await apiRequest(`/patients/${user.id}/log`, { method: 'POST', body: JSON.stringify(payload) });
        setEntries((prev) => [...prev, data.entry]);
        const successTitles = { food: 'Comida registrada', activity: 'Actividad registrada', water: 'Agua registrada', medication: 'Medicamento registrado' };
        showToast({ type: 'success', title: successTitles[addingType] || 'Entrada registrada' });
      }
      closeForm();
    } catch (err) {
      showToast({ type: 'error', title: 'No se pudo guardar', message: err?.message });
    } finally {
      setIsSaving(false);
    }
  };

  // ─── Delete ────────────────────────────────────────────────────────────────

  const handleDelete = (entry) => {
    const doDelete = async () => {
      try {
        await apiRequest(`/patients/${user.id}/log/${entry.id}`, { method: 'DELETE' });
        setEntries((prev) => prev.filter((e) => e.id !== entry.id));
        showToast({ type: 'success', title: 'Entrada eliminada' });
      } catch { showToast({ type: 'error', title: 'No se pudo eliminar' }); }
    };
    if (Platform.OS === 'web') {
      if (window.confirm('¿Eliminar esta entrada?')) doDelete();
    } else {
      Alert.alert('Eliminar', '¿Eliminar esta entrada?', [{ text: 'Cancelar', style: 'cancel' }, { text: 'Eliminar', style: 'destructive', onPress: doDelete }]);
    }
  };

  const handleToggleFavorite = async (entry) => {
    const newVal = !entry.is_favorite;
    // Optimistic update
    setEntries((prev) => prev.map((e) => e.id === entry.id ? { ...e, is_favorite: newVal } : e));
    setFavorites((prev) =>
      newVal
        ? [{ ...entry, is_favorite: true }, ...prev.filter((f) => f.id !== entry.id)]
        : prev.filter((f) => f.id !== entry.id)
    );
    try {
      await apiRequest(`/patients/${user.id}/log/${entry.id}/favorite`, { method: 'PATCH', body: JSON.stringify({ is_favorite: newVal }) });
    } catch {
      // revert
      setEntries((prev) => prev.map((e) => e.id === entry.id ? { ...e, is_favorite: entry.is_favorite } : e));
      setFavorites((prev) =>
        entry.is_favorite
          ? [entry, ...prev.filter((f) => f.id !== entry.id)]
          : prev.filter((f) => f.id !== entry.id)
      );
    }
  };

  // ─── Comment helpers ───────────────────────────────────────────────────────

  const getEntryComments = (entryId) => comments.filter((c) => c.entry_id === entryId);
  const getEntryCommentCount = (entryId) => getEntryComments(entryId).length;
  const getGeneralComments = () => comments.filter((c) => c.comment_type === 'general');

  // ─── Derived state ─────────────────────────────────────────────────────────

  const filteredEntries = filter === 'all' ? entries : entries.filter((e) => e.entry_type === filter);

  const isToday = toDateString(selectedDate) === toDateString(new Date());
  const dateStr = toDateString(selectedDate);

  // ─── Render ────────────────────────────────────────────────────────────────

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: themeColors.background }]}>
      {Platform.OS === 'web' && (
        <input ref={fileInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleFileChange} />
      )}

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">

        {/* ── Header ── */}
        <LinearGradient colors={themeColors.gradients.teal} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.header}>
          <View style={styles.hCircle} />
          <View style={styles.headerInner}>
            <View style={styles.headerIconWrap}>
              <Ionicons name="journal-outline" size={26} color="#fff" />
            </View>
            <View style={{ flex: 1 }}>
              <View style={styles.headerTitleRow}>
                <Text style={styles.headerTitle}>Mi Registro</Text>
                <View style={styles.proBadge}>
                  <Ionicons name="star" size={10} color="#F59E0B" />
                  <Text style={styles.proBadgeText}>Pro/Studio</Text>
                </View>
              </View>
              <Text style={styles.headerSub}>Comida · Actividad · Agua</Text>
            </View>
          </View>

          {/* View mode switcher inside header */}
          <View style={styles.viewModeRow}>
            {[
              { key: 'list', icon: 'list-outline' },
              { key: 'table', icon: 'grid-outline' },
              { key: 'calendar', icon: 'calendar-outline' },
            ].map((v) => (
              <Pressable
                key={v.key}
                style={[styles.viewModeBtn, viewMode === v.key && styles.viewModeBtnActive]}
                onPress={() => setViewMode(v.key)}
                accessibilityLabel={v.key}
              >
                <Ionicons name={v.icon} size={18} color={viewMode === v.key ? themeColors.primary : 'rgba(255,255,255,0.8)'} />
              </Pressable>
            ))}
          </View>
        </LinearGradient>

        {/* ── Filter bar ── */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
          {FILTERS.map((f) => (
            <Pressable
              key={f.key}
              style={[
                styles.filterChip,
                !f.isNav && filter === f.key
                  ? { backgroundColor: themeColors.primary, borderColor: themeColors.primary }
                  : { backgroundColor: themeColors.white, borderColor: themeColors.border },
              ]}
              onPress={() => f.isNav ? navigation.navigate('WeightLog') : setFilter(f.key)}
            >
              <Text style={styles.filterEmoji}>{f.emoji}</Text>
              <Text style={[styles.filterLabel, { color: !f.isNav && filter === f.key ? '#fff' : themeColors.darkMid }]}>{f.label}</Text>
              {f.isNav && <Ionicons name="chevron-forward" size={11} color={themeColors.gray} style={{ marginLeft: 2 }} />}
            </Pressable>
          ))}
        </ScrollView>

        {/* ── Quick-access shortcuts (collapsible) ── */}
        <Pressable
          style={[styles.shortcutsToggle, { borderBottomColor: themeColors.border }]}
          onPress={() => setShowShortcuts((v) => !v)}
        >
          <Text style={[styles.shortcutsToggleLabel, { color: themeColors.gray }]}>Accesos rápidos</Text>
          <Ionicons name={showShortcuts ? 'chevron-up' : 'chevron-down'} size={14} color={themeColors.gray} />
        </Pressable>
        {showShortcuts ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.shortcutsRow}>
            <Pressable
              style={[styles.shortcutChip, { backgroundColor: themeColors.white, borderColor: themeColors.border }]}
              onPress={() => navigation.navigate('Stats')}
            >
              <Ionicons name="bar-chart-outline" size={14} color={themeColors.primary} />
              <Text style={[styles.shortcutLabel, { color: themeColors.darkMid }]}>Estadísticas</Text>
            </Pressable>
            <Pressable
              style={[styles.shortcutChip, { backgroundColor: themeColors.white, borderColor: themeColors.border, opacity: isCopyingYesterday ? 0.6 : 1 }]}
              onPress={copyYesterdayEntries}
              disabled={isCopyingYesterday}
            >
              {isCopyingYesterday
                ? <ActivityIndicator size="small" color={themeColors.primary} />
                : <Ionicons name="copy-outline" size={14} color={themeColors.primary} />
              }
              <Text style={[styles.shortcutLabel, { color: themeColors.darkMid }]}>Copiar ayer</Text>
            </Pressable>
            <Pressable
              style={[styles.shortcutChip, { backgroundColor: themeColors.white, borderColor: themeColors.border, opacity: isSharingWeek ? 0.6 : 1 }]}
              onPress={shareWeekPdf}
              disabled={isSharingWeek}
            >
              {isSharingWeek
                ? <ActivityIndicator size="small" color={themeColors.primary} />
                : <Ionicons name="share-outline" size={14} color={themeColors.primary} />
              }
              <Text style={[styles.shortcutLabel, { color: themeColors.darkMid }]}>Compartir semana</Text>
            </Pressable>
            <Pressable
              style={[styles.shortcutChip, { backgroundColor: themeColors.white, borderColor: themeColors.border, opacity: isSendingWeeklySummary ? 0.6 : 1 }]}
              onPress={sendWeeklySummary}
              disabled={isSendingWeeklySummary}
            >
              {isSendingWeeklySummary
                ? <ActivityIndicator size="small" color={themeColors.primary} />
                : <Ionicons name="notifications-outline" size={14} color={themeColors.primary} />
              }
              <Text style={[styles.shortcutLabel, { color: themeColors.darkMid }]}>Resumen semanal</Text>
            </Pressable>
          </ScrollView>
        ) : null}

        {/* ── Date / Month navigator ── */}
        {viewMode !== 'table' && (
          <AppCard style={[styles.dateCard, { backgroundColor: themeColors.white, borderColor: themeColors.border, borderWidth: isDark ? 1 : 0 }]}>
            <View style={styles.dateRow}>
              <Pressable style={[styles.dateArrow, { backgroundColor: themeColors.background }]} onPress={goToPrev}>
                <Ionicons name="chevron-back" size={20} color={themeColors.primary} />
              </Pressable>
              <Pressable style={styles.dateLabelWrap} onPress={goToToday}>
                {viewMode === 'calendar' ? (
                  <Text style={[styles.dateLabel, { color: themeColors.dark }]}>
                    {calendarMonth.toLocaleDateString('es-AR', { month: 'long', year: 'numeric' })}
                  </Text>
                ) : (
                  <>
                    <Text style={[styles.dateLabel, { color: themeColors.dark }]}>{formatDisplayDate(selectedDate)}</Text>
                    <Text style={[styles.dateSubLabel, { color: themeColors.gray }]}>
                      {selectedDate.toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' })}
                    </Text>
                  </>
                )}
              </Pressable>
              <View style={styles.dateRightGroup}>
                {!isToday && viewMode !== 'calendar' && (
                  <Pressable style={[styles.todayChip, { backgroundColor: themeColors.primaryLight }]} onPress={goToToday}>
                    <Text style={[styles.todayChipText, { color: themeColors.primary }]}>Hoy</Text>
                  </Pressable>
                )}
                <Pressable style={[styles.dateArrow, { backgroundColor: themeColors.background }]} onPress={goToNext}>
                  <Ionicons name="chevron-forward" size={20} color={themeColors.primary} />
                </Pressable>
              </View>
            </View>
          </AppCard>
        )}

        {/* ── Add buttons ── */}
        {addingType === null && viewMode !== 'calendar' && (
          <>
            <View style={styles.addRow}>
              <AddTypeButton label="Comida" emoji="🍽️" color="#10B981" onPress={() => openAdd('food')} />
              <AddTypeButton label="Actividad" emoji="🏃" color="#6366F1" onPress={() => openAdd('activity')} />
            </View>
            <View style={styles.addRow}>
              <AddTypeButton label="Agua" emoji="💧" color="#0EA5E9" onPress={() => openAdd('water')} />
              <AddTypeButton label="Medicamento" emoji="💊" color="#F43F5E" onPress={() => openAdd('medication')} />
            </View>
          </>
        )}

        {/* ── Favorites quick-fill ── */}
        {addingType !== null && favorites.filter((f) => f.entry_type === addingType).length > 0 && (
          <FavoritesBar
            favorites={favorites.filter((f) => f.entry_type === addingType)}
            themeColors={themeColors}
            onSelect={openDuplicate}
          />
        )}

        {/* ── Forms ── */}
        {addingType === 'food' && (
          <FoodForm
            editingEntry={editingEntry}
            mealType={formMealType} setMealType={setFormMealType}
            description={formFoodDesc} setDescription={setFormFoodDesc}
            photo={formPhoto} setPhoto={setFormPhoto}
            onPickPhoto={handlePickPhoto} onRemovePhoto={() => setFormPhoto(null)}
            entryTime={formEntryTime} setEntryTime={setFormEntryTime}
            nutrition={formNutrition} setNutrition={setFormNutrition}
            onSave={handleSave} onCancel={closeForm}
            isSaving={isSaving} themeColors={themeColors}
          />
        )}
        {addingType === 'activity' && (
          <ActivityForm
            editingEntry={editingEntry}
            activityType={formActivityType} setActivityType={setFormActivityType}
            duration={formDuration} setDuration={setFormDuration}
            intensity={formIntensity} setIntensity={setFormIntensity}
            notes={formActivityNotes} setNotes={setFormActivityNotes}
            entryTime={formEntryTime} setEntryTime={setFormEntryTime}
            onSave={handleSave} onCancel={closeForm}
            isSaving={isSaving} themeColors={themeColors}
          />
        )}
        {addingType === 'water' && (
          <WaterForm
            editingEntry={editingEntry}
            amountMl={formAmountMl} setAmountMl={setFormAmountMl}
            notes={formWaterNotes} setNotes={setFormWaterNotes}
            entryTime={formEntryTime} setEntryTime={setFormEntryTime}
            onSave={handleSave} onCancel={closeForm}
            isSaving={isSaving} themeColors={themeColors}
          />
        )}
        {addingType === 'medication' && (
          <MedicationForm
            editingEntry={editingEntry}
            name={formMedName} setName={setFormMedName}
            dose={formMedDose} setDose={setFormMedDose}
            time={formMedTime} setTime={setFormMedTime}
            notes={formMedNotes} setNotes={setFormMedNotes}
            onSave={handleSave} onCancel={closeForm}
            isSaving={isSaving} themeColors={themeColors}
          />
        )}

        {/* ── Content area ── */}
        {viewMode === 'list' && (
          <>
            {!isLoading && (filter === 'all' || filter === 'food') && (
              <DailyNutritionSummary entries={filteredEntries} goal={goal} themeColors={themeColors} isDark={isDark} />
            )}
            {!isLoading && filteredEntries.length > 0 && (
              <Pressable
                style={[styles.exportBtnRow, { backgroundColor: themeColors.primaryLight, borderColor: themeColors.primary }]}
                onPress={() => exportSectionsToPdf({
                  fileName: `mi-registro-${dateStr}`,
                  title: `Mi registro — ${selectedDate.toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' })}`,
                  sections: buildPdfSections(filteredEntries),
                })}
              >
                <Ionicons name="download-outline" size={14} color={themeColors.primary} />
                <Text style={[styles.exportBtnText, { color: themeColors.primary }]}>Exportar PDF</Text>
              </Pressable>
            )}
            <ListContent
              entries={filteredEntries}
              isLoading={isLoading}
              isToday={isToday}
              filter={filter}
              themeColors={themeColors}
              isDark={isDark}
              getEntryCommentCount={getEntryCommentCount}
              getEntryComments={getEntryComments}
              onEdit={openEdit}
              onDelete={handleDelete}
              onDuplicate={openDuplicate}
              onFavorite={handleToggleFavorite}
              onOpenComments={setCommentsModalEntry}
            />
            <GeneralCommentsCard comments={getGeneralComments()} themeColors={themeColors} isDark={isDark} />
            <MealPlanReferenceCard items={mealPlanItems} themeColors={themeColors} onViewAll={() => navigation.navigate('MealPlan', { patientId: user?.id })} />
          </>
        )}

        {viewMode === 'table' && (
          <TableContent
            patientId={user?.id}
            filter={filter}
            themeColors={themeColors}
            isDark={isDark}
            getEntryCommentCount={getEntryCommentCount}
            onOpenComments={setCommentsModalEntry}
            onEdit={openEdit}
            onDelete={handleDelete}
            onDuplicate={openDuplicate}
          />
        )}

        {viewMode === 'calendar' && (
          <CalendarContent
            calendarMonth={calendarMonth}
            monthEntries={monthEntries}
            selectedDate={selectedDate}
            filter={filter}
            themeColors={themeColors}
            isDark={isDark}
            onDayPress={(d) => {
              setSelectedDate(d);
              setViewMode('list');
            }}
          />
        )}

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* ── Comments modal ── */}
      <CommentsModal
        entry={commentsModalEntry}
        comments={commentsModalEntry ? getEntryComments(commentsModalEntry.id) : []}
        themeColors={themeColors}
        onClose={() => setCommentsModalEntry(null)}
      />
    </SafeAreaView>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function AddTypeButton({ label, emoji, color, onPress }) {
  return (
    <Pressable
      style={[styles.addTypeBtn, { borderColor: color + '40', backgroundColor: color + '15' }]}
      onPress={onPress}
    >
      <Text style={styles.addTypeBtnEmoji}>{emoji}</Text>
      <Text style={[styles.addTypeBtnLabel, { color }]}>{label}</Text>
    </Pressable>
  );
}

function TimeField({ value, onChange, themeColors }) {
  return (
    <>
      <Text style={[styles.fieldLabel, { color: themeColors.gray }]}>Horario (opcional)</Text>
      <TextInput
        style={[styles.singleInput, { borderColor: themeColors.border, backgroundColor: themeColors.background, color: themeColors.dark }]}
        placeholder="HH:MM  Ej: 08:30"
        placeholderTextColor={themeColors.grayMid}
        value={value}
        onChangeText={onChange}
        keyboardType="numbers-and-punctuation"
        maxLength={5}
      />
    </>
  );
}

const OFF_SEARCH_URL = 'https://world.openfoodfacts.org/cgi/search.pl';
const USDA_SEARCH_URL = 'https://api.nal.usda.gov/fdc/v1/foods/search';
const USDA_API_KEY = process.env.EXPO_PUBLIC_USDA_API_KEY || 'DEMO_KEY';
const usdaCache = {}; // In-memory cache keyed by translated query

// ─── Spanish → English dictionary for USDA (English-only database) ──────────
const ES_TO_EN = {
  // Huevos y lácteos
  huevo: 'egg', huevos: 'eggs', clara: 'egg white', yema: 'egg yolk',
  leche: 'milk', 'leche descremada': 'skim milk', 'leche entera': 'whole milk',
  queso: 'cheese', ricota: 'ricotta', yogur: 'yogurt', yogurt: 'yogurt',
  crema: 'cream', manteca: 'butter', mantequilla: 'butter',
  // Carnes
  pollo: 'chicken', pechuga: 'chicken breast', muslo: 'chicken thigh',
  carne: 'beef', vaca: 'beef', bife: 'beef steak', nalga: 'beef round',
  cerdo: 'pork', lomo: 'pork loin', chuleta: 'pork chop',
  cordero: 'lamb', pavo: 'turkey',
  // Pescados y mariscos
  pescado: 'fish', salmon: 'salmon', salmón: 'salmon', atun: 'tuna', atún: 'tuna',
  merluza: 'hake', trucha: 'trout', tilapia: 'tilapia', sardina: 'sardine',
  camaron: 'shrimp', camarón: 'shrimp', langostino: 'prawn', calamar: 'squid',
  // Frutas
  manzana: 'apple', pera: 'pear', naranja: 'orange',
  mandarina: 'mandarin', limón: 'lemon', limon: 'lemon', pomelo: 'grapefruit',
  uva: 'grape', uvas: 'grapes', frutilla: 'strawberry', fresa: 'strawberry',
  durazno: 'peach', damasco: 'apricot', ciruela: 'plum', cereza: 'cherry',
  melón: 'cantaloupe', melon: 'cantaloupe', sandia: 'watermelon', sandía: 'watermelon',
  piña: 'pineapple', ananá: 'pineapple', anana: 'pineapple', coco: 'coconut',
  palta: 'avocado', aguacate: 'avocado', higo: 'fig', dátil: 'date',
  // Verduras
  tomate: 'tomato', papa: 'potato', papas: 'potatoes', batata: 'sweet potato',
  zanahoria: 'carrot', cebolla: 'onion', ajo: 'garlic', puerro: 'leek',
  lechuga: 'lettuce', espinaca: 'spinach', acelga: 'chard', repollo: 'cabbage',
  brócoli: 'broccoli', brocoli: 'broccoli', coliflor: 'cauliflower',
  berenjena: 'eggplant', zucchini: 'zucchini', zapallo: 'squash',
  choclo: 'corn', maiz: 'corn', maíz: 'corn', arvejas: 'peas',
  pepino: 'cucumber', remolacha: 'beet', apio: 'celery', alcaucil: 'artichoke',
  pimiento: 'bell pepper', morrón: 'red pepper', morron: 'red pepper',
  champiñon: 'mushroom', champignon: 'mushroom', hongos: 'mushrooms',
  // Cereales y legumbres
  arroz: 'rice', avena: 'oats', trigo: 'wheat', harina: 'flour',
  pan: 'bread', pasta: 'pasta', fideos: 'pasta noodles',
  lentejas: 'lentils', garbanzos: 'chickpeas', poroto: 'bean', porotos: 'beans',
  soja: 'soy', quinoa: 'quinoa', quinua: 'quinoa', cebada: 'barley',
  // Frutos secos y semillas
  nuez: 'walnut', nueces: 'walnuts', almendra: 'almond', almendras: 'almonds',
  mani: 'peanut', maní: 'peanut', pistacho: 'pistachio',
  chía: 'chia seeds', chia: 'chia seeds', linaza: 'flaxseed',
  // Otros
  azúcar: 'sugar', azucar: 'sugar', miel: 'honey',
  aceite: 'oil', 'aceite de oliva': 'olive oil',
  chocolate: 'chocolate', cacao: 'cocoa',
};

function translateForUSDA(query) {
  const q = query.trim().toLowerCase();
  // Full phrase match
  if (ES_TO_EN[q]) return ES_TO_EN[q];
  // First word match (e.g. "pechuga de pollo" → "chicken breast de pollo")
  const firstWord = q.split(' ')[0];
  if (ES_TO_EN[firstWord]) return ES_TO_EN[firstWord];
  return q; // terms like "banana", "mango", "kiwi", "salmon" work as-is
}

function FoodForm({ editingEntry, mealType, setMealType, description, setDescription, photo, setPhoto, onPickPhoto, onRemovePhoto, entryTime, setEntryTime, nutrition, setNutrition, onSave, onCancel, isSaving, themeColors }) {
  const [offQuery, setOffQuery] = useState('');
  const [offResults, setOffResults] = useState([]); // each item: { _source: 'off'|'usda', ... }
  const [offLoading, setOffLoading] = useState(false);
  const offDebounceRef = useRef(null);
  const [manualMode, setManualMode] = useState(false);
  const [manualForm, setManualForm] = useState({ calories: '', protein_g: '', carbs_g: '', fat_g: '', fiber_g: '' });

  const searchOFF = (q) => {
    setOffQuery(q);
    if (offDebounceRef.current) clearTimeout(offDebounceRef.current);
    if (!q.trim()) { setOffResults([]); return; }
    offDebounceRef.current = setTimeout(async () => {
      setOffLoading(true);
      try {
        // Translate query for USDA (English-only DB)
        const usdaQuery = translateForUSDA(q);
        // Run both searches in parallel
        const usdaFetch = usdaCache[usdaQuery]
          ? Promise.resolve(usdaCache[usdaQuery])
          : fetch(`${USDA_SEARCH_URL}?query=${encodeURIComponent(usdaQuery)}&api_key=${USDA_API_KEY}&dataType=Foundation,SR%20Legacy&pageSize=6`)
              .then((r) => { if (!r.ok) return { foods: [] }; return r.json(); })
              .then((data) => { usdaCache[usdaQuery] = data; return data; });

        // On web, route through backend proxy to avoid CORS; on native, fetch directly
        const offFetch = Platform.OS === 'web'
          ? apiRequest(`/proxy/openfoodfacts?q=${encodeURIComponent(q)}`)
          : fetch(`${OFF_SEARCH_URL}?search_terms=${encodeURIComponent(q)}&json=1&page_size=6&lc=es&fields=code,product_name,brands,nutriments,serving_size`).then((r) => r.json());

        const [offRes, usdaRes] = await Promise.allSettled([offFetch, usdaFetch]);

        const offProducts = (offRes.status === 'fulfilled' ? offRes.value.products || [] : [])
          .filter((p) => p.product_name)
          .map((p) => ({ ...p, _source: 'off' }));

        const usdaFoods = (usdaRes.status === 'fulfilled' ? usdaRes.value.foods || [] : [])
          .map((f) => {
            const getNutrient = (name) => (f.foodNutrients || []).find((n) => n.nutrientName === name)?.value ?? null;
            return {
              _source: 'usda',
              _spanishQuery: q,
              code: String(f.fdcId),
              product_name: f.description,
              brands: null,
              serving_size: null,
              nutriments: {
                'energy-kcal_100g': getNutrient('Energy'),
                proteins_100g: getNutrient('Protein'),
                carbohydrates_100g: getNutrient('Carbohydrate, by difference'),
                fat_100g: getNutrient('Total lipid (fat)'),
                fiber_100g: getNutrient('Fiber, total dietary'),
              },
            };
          });

        // USDA natural foods first, then OFF products
        setOffResults([...usdaFoods, ...offProducts]);
      } catch { setOffResults([]); }
      finally { setOffLoading(false); }
    }, 600);
  };

  const selectOFFProduct = (product) => {
    const n = product.nutriments || {};
    const kcal = n['energy-kcal_100g'] ?? null;
    setNutrition({
      calories: kcal != null ? Math.round(kcal) : null,
      protein_g: n.proteins_100g != null ? Math.round(n.proteins_100g * 10) / 10 : null,
      carbs_g: n.carbohydrates_100g != null ? Math.round(n.carbohydrates_100g * 10) / 10 : null,
      fat_g: n.fat_100g != null ? Math.round(n.fat_100g * 10) / 10 : null,
      fiber_g: n.fiber_100g != null ? Math.round(n.fiber_100g * 10) / 10 : null,
      serving_size: product.serving_size || null,
      off_product_id: product._source === 'off' ? (product.code || null) : null,
    });
    if (!description) {
      const name = product._source === 'usda' && product._spanishQuery
        ? product._spanishQuery.charAt(0).toUpperCase() + product._spanishQuery.slice(1)
        : product.product_name || '';
      setDescription(name);
    }
    setOffQuery('');
    setOffResults([]);
  };

  return (
    <AppCard style={[styles.formCard, { backgroundColor: themeColors.white, borderColor: '#10B981', borderWidth: 1.5 }]}>
      <View style={styles.formTitleRow}>
        <Text style={styles.formTitleEmoji}>🍽️</Text>
        <Text style={[styles.formTitle, { color: themeColors.dark }]}>{editingEntry ? 'Editar comida' : 'Registrar comida'}</Text>
      </View>

      <Text style={[styles.fieldLabel, { color: themeColors.gray }]}>Tipo de comida</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
        {MEAL_TYPES.map((m) => {
          const sel = mealType === m.key;
          return (
            <Pressable key={m.key} style={[styles.chip, sel ? { backgroundColor: '#10B981', borderColor: '#10B981' } : { backgroundColor: themeColors.background, borderColor: themeColors.border }]} onPress={() => setMealType(m.key)}>
              <Text style={styles.chipIcon}>{m.icon}</Text>
              <Text style={[styles.chipLabel, { color: sel ? '#fff' : themeColors.darkMid }]}>{m.label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <Text style={[styles.fieldLabel, { color: themeColors.gray }]}>¿Qué comiste?</Text>
      <TextInput
        style={[styles.descInput, { borderColor: themeColors.border, backgroundColor: themeColors.background, color: themeColors.dark }]}
        placeholder="Ej: Ensalada con pollo grillado..."
        placeholderTextColor={themeColors.grayMid}
        multiline numberOfLines={3}
        value={description} onChangeText={setDescription}
        textAlignVertical="top"
      />

      {/* OpenFoodFacts search */}
      <Text style={[styles.fieldLabel, { color: themeColors.gray }]}>Buscar información nutricional (opcional)</Text>
      <View style={[styles.offSearchRow, { borderColor: themeColors.border, backgroundColor: themeColors.background }]}>
        <Ionicons name="search-outline" size={16} color={themeColors.grayMid} style={{ marginLeft: 10 }} />
        <TextInput
          style={[styles.offSearchInput, { color: themeColors.dark }]}
          placeholder="Ej: manzana, arroz integral..."
          placeholderTextColor={themeColors.grayMid}
          value={offQuery}
          onChangeText={searchOFF}
        />
        {offLoading && <ActivityIndicator size="small" color={themeColors.primary} style={{ marginRight: 10 }} />}
        {!offLoading && offQuery.length > 0 && (
          <Pressable onPress={() => { setOffQuery(''); setOffResults([]); }} style={{ marginRight: 10 }}>
            <Ionicons name="close-circle" size={16} color={themeColors.grayMid} />
          </Pressable>
        )}
      </View>
      {offResults.length > 0 && (
        <View style={[styles.offResultsList, { backgroundColor: themeColors.white, borderColor: themeColors.border }]}>
          {offResults.map((p, idx) => {
            const isNatural = p._source === 'usda';
            return (
              <Pressable
                key={`${p._source}-${p.code}-${idx}`}
                style={[styles.offResultItem, { borderBottomColor: themeColors.border }]}
                onPress={() => selectOFFProduct(p)}
              >
                <View style={styles.offResultRow}>
                  <Text style={[styles.offResultName, { color: themeColors.dark, flex: 1 }]} numberOfLines={1}>
                    {isNatural && p._spanishQuery
                      ? p._spanishQuery.charAt(0).toUpperCase() + p._spanishQuery.slice(1)
                      : p.product_name || 'Sin nombre'}
                  </Text>
                  <View style={[styles.offSourceBadge, { backgroundColor: isNatural ? '#10B98118' : '#3B82F618' }]}>
                    <Text style={[styles.offSourceText, { color: isNatural ? '#059669' : '#2563EB' }]}>
                      {isNatural ? '🥦 Natural' : '📦 Producto'}
                    </Text>
                  </View>
                </View>
                {isNatural && p.product_name ? (
                  <Text style={[styles.offResultBrand, { color: themeColors.grayMid }]} numberOfLines={1}>{p.product_name}</Text>
                ) : p.brands ? (
                  <Text style={[styles.offResultBrand, { color: themeColors.gray }]} numberOfLines={1}>{p.brands}</Text>
                ) : null}
                {p.nutriments?.['energy-kcal_100g'] != null && (
                  <Text style={[styles.offResultKcal, { color: '#F59E0B' }]}>{Math.round(p.nutriments['energy-kcal_100g'])} kcal/100g</Text>
                )}
              </Pressable>
            );
          })}
        </View>
      )}

      {/* Nutrition summary if selected */}
      {nutrition && (
        <View style={[styles.offNutritionCard, { backgroundColor: themeColors.background, borderColor: '#10B981' }]}>
          <View style={styles.offNutritionHeader}>
            <Ionicons name="nutrition-outline" size={14} color="#10B981" />
            <Text style={[styles.offNutritionTitle, { color: '#10B981' }]}>Información nutricional</Text>
            <Pressable onPress={() => setNutrition(null)} style={{ marginLeft: 'auto' }}>
              <Ionicons name="close-circle-outline" size={16} color={themeColors.grayMid} />
            </Pressable>
          </View>
          <View style={styles.offNutritionRow}>
            {nutrition.calories != null && <View style={styles.offNutriBadge}><Text style={[styles.offNutriVal, { color: '#F59E0B' }]}>{nutrition.calories}</Text><Text style={styles.offNutriLbl}>kcal</Text></View>}
            {nutrition.protein_g != null && <View style={styles.offNutriBadge}><Text style={[styles.offNutriVal, { color: '#3B82F6' }]}>{nutrition.protein_g}g</Text><Text style={styles.offNutriLbl}>Prot</Text></View>}
            {nutrition.carbs_g != null && <View style={styles.offNutriBadge}><Text style={[styles.offNutriVal, { color: '#10B981' }]}>{nutrition.carbs_g}g</Text><Text style={styles.offNutriLbl}>HC</Text></View>}
            {nutrition.fat_g != null && <View style={styles.offNutriBadge}><Text style={[styles.offNutriVal, { color: '#8B5CF6' }]}>{nutrition.fat_g}g</Text><Text style={styles.offNutriLbl}>Grasas</Text></View>}
            {nutrition.fiber_g != null && <View style={styles.offNutriBadge}><Text style={[styles.offNutriVal, { color: '#6B7280' }]}>{nutrition.fiber_g}g</Text><Text style={styles.offNutriLbl}>Fibra</Text></View>}
          </View>
          {nutrition.serving_size ? <Text style={[styles.offNutriBServingSize, { color: themeColors.grayMid }]}>Porción: {nutrition.serving_size}</Text> : null}
        </View>
      )}

      {/* Manual nutrition entry */}
      {!nutrition && (
        <Pressable
          style={[styles.manualNutriToggle, { borderColor: themeColors.border }]}
          onPress={() => setManualMode((v) => !v)}
        >
          <Ionicons name={manualMode ? 'chevron-up' : 'calculator-outline'} size={14} color={themeColors.primary} />
          <Text style={[styles.manualNutriToggleText, { color: themeColors.primary }]}>
            {manualMode ? 'Ocultar ingreso manual' : 'Ingresar nutrición manualmente'}
          </Text>
        </Pressable>
      )}
      {manualMode && !nutrition && (
        <View style={[styles.manualNutriCard, { backgroundColor: themeColors.background, borderColor: '#10B981' }]}>
          <Text style={[styles.manualNutriTitle, { color: '#10B981' }]}>Información nutricional (por porción)</Text>
          <View style={styles.manualNutriRow}>
            {[
              { key: 'calories', label: 'Calorías (kcal)', color: '#F59E0B' },
              { key: 'protein_g', label: 'Proteínas (g)', color: '#3B82F6' },
              { key: 'carbs_g', label: 'Hidratos (g)', color: '#10B981' },
              { key: 'fat_g', label: 'Grasas (g)', color: '#8B5CF6' },
              { key: 'fiber_g', label: 'Fibra (g)', color: '#6B7280' },
            ].map((f) => (
              <View key={f.key} style={styles.manualNutriField}>
                <Text style={[styles.manualNutriLabel, { color: f.color }]}>{f.label}</Text>
                <TextInput
                  style={[styles.manualNutriInput, { borderColor: themeColors.border, color: themeColors.dark, backgroundColor: themeColors.white }]}
                  placeholder="—"
                  placeholderTextColor={themeColors.grayMid}
                  keyboardType="numeric"
                  value={manualForm[f.key]}
                  onChangeText={(v) => setManualForm((prev) => ({ ...prev, [f.key]: v }))}
                />
              </View>
            ))}
          </View>
          <Pressable
            style={[styles.manualNutriSave, { backgroundColor: '#10B981' }]}
            onPress={() => {
              const n = {};
              if (manualForm.calories) n.calories = parseFloat(manualForm.calories);
              if (manualForm.protein_g) n.protein_g = parseFloat(manualForm.protein_g);
              if (manualForm.carbs_g) n.carbs_g = parseFloat(manualForm.carbs_g);
              if (manualForm.fat_g) n.fat_g = parseFloat(manualForm.fat_g);
              if (manualForm.fiber_g) n.fiber_g = parseFloat(manualForm.fiber_g);
              if (Object.keys(n).length > 0) {
                setNutrition(n);
                setManualMode(false);
              }
            }}
          >
            <Text style={styles.manualNutriSaveText}>Aplicar</Text>
          </Pressable>
        </View>
      )}

      <Text style={[styles.fieldLabel, { color: themeColors.gray }]}>Foto (opcional)</Text>
      {photo ? (
        <View style={styles.photoPreviewWrap}>
          <Image source={{ uri: photo }} style={styles.photoPreview} resizeMode="cover" />
          <Pressable style={styles.removePhotoBtn} onPress={onRemovePhoto}>
            <Ionicons name="close-circle" size={22} color={colors.error} />
          </Pressable>
        </View>
      ) : (
        <Pressable style={[styles.photoPickBtn, { borderColor: themeColors.border, backgroundColor: themeColors.background }]} onPress={onPickPhoto}>
          <Ionicons name="camera-outline" size={20} color={themeColors.gray} />
          <Text style={[styles.photoPickText, { color: themeColors.gray }]}>Agregar foto</Text>
        </Pressable>
      )}

      <TimeField value={entryTime} onChange={setEntryTime} themeColors={themeColors} />

      <FormActions onSave={onSave} onCancel={onCancel} isSaving={isSaving} themeColors={themeColors} saveLabel={editingEntry ? 'Guardar cambios' : 'Registrar'} />
    </AppCard>
  );
}

function ActivityForm({ editingEntry, activityType, setActivityType, duration, setDuration, intensity, setIntensity, notes, setNotes, entryTime, setEntryTime, onSave, onCancel, isSaving, themeColors }) {
  return (
    <AppCard style={[styles.formCard, { backgroundColor: themeColors.white, borderColor: '#6366F1', borderWidth: 1.5 }]}>
      <View style={styles.formTitleRow}>
        <Text style={styles.formTitleEmoji}>🏃</Text>
        <Text style={[styles.formTitle, { color: themeColors.dark }]}>{editingEntry ? 'Editar actividad' : 'Registrar actividad'}</Text>
      </View>

      <Text style={[styles.fieldLabel, { color: themeColors.gray }]}>Tipo de actividad</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
        {ACTIVITY_PRESETS.map((a) => {
          const sel = activityType === a;
          return (
            <Pressable key={a} style={[styles.chip, sel ? { backgroundColor: '#6366F1', borderColor: '#6366F1' } : { backgroundColor: themeColors.background, borderColor: themeColors.border }]} onPress={() => setActivityType(a)}>
              <Text style={[styles.chipLabel, { color: sel ? '#fff' : themeColors.darkMid }]}>{a}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
      <TextInput
        style={[styles.singleInput, { borderColor: themeColors.border, backgroundColor: themeColors.background, color: themeColors.dark }]}
        placeholder="O escribí otro tipo..."
        placeholderTextColor={themeColors.grayMid}
        value={activityType} onChangeText={setActivityType}
      />

      <Text style={[styles.fieldLabel, { color: themeColors.gray }]}>Duración (minutos)</Text>
      <TextInput
        style={[styles.singleInput, { borderColor: themeColors.border, backgroundColor: themeColors.background, color: themeColors.dark }]}
        placeholder="Ej: 30"
        placeholderTextColor={themeColors.grayMid}
        keyboardType="numeric" value={duration} onChangeText={setDuration}
      />

      <Text style={[styles.fieldLabel, { color: themeColors.gray }]}>Intensidad</Text>
      <View style={styles.intensityRow}>
        {INTENSITIES.map((i) => {
          const sel = intensity === i.key;
          return (
            <Pressable key={i.key} style={[styles.intensityBtn, sel ? { backgroundColor: i.color, borderColor: i.color } : { backgroundColor: themeColors.background, borderColor: themeColors.border }]} onPress={() => setIntensity(i.key)}>
              <Text style={[styles.intensityLabel, { color: sel ? '#fff' : themeColors.darkMid }]}>{i.label}</Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={[styles.fieldLabel, { color: themeColors.gray }]}>Notas (opcional)</Text>
      <TextInput
        style={[styles.descInput, { borderColor: themeColors.border, backgroundColor: themeColors.background, color: themeColors.dark }]}
        placeholder="Ej: Caminata por el parque..."
        placeholderTextColor={themeColors.grayMid}
        multiline numberOfLines={2} value={notes} onChangeText={setNotes} textAlignVertical="top"
      />

      <TimeField value={entryTime} onChange={setEntryTime} themeColors={themeColors} />

      <FormActions onSave={onSave} onCancel={onCancel} isSaving={isSaving} themeColors={themeColors} saveLabel={editingEntry ? 'Guardar cambios' : 'Registrar'} />
    </AppCard>
  );
}

function WaterForm({ editingEntry, amountMl, setAmountMl, notes, setNotes, entryTime, setEntryTime, onSave, onCancel, isSaving, themeColors }) {
  return (
    <AppCard style={[styles.formCard, { backgroundColor: themeColors.white, borderColor: '#0EA5E9', borderWidth: 1.5 }]}>
      <View style={styles.formTitleRow}>
        <Text style={styles.formTitleEmoji}>💧</Text>
        <Text style={[styles.formTitle, { color: themeColors.dark }]}>{editingEntry ? 'Editar consumo' : 'Registrar agua'}</Text>
      </View>

      <Text style={[styles.fieldLabel, { color: themeColors.gray }]}>Cantidad</Text>
      <View style={styles.waterPresetsRow}>
        {WATER_PRESETS.map((w) => {
          const sel = amountMl === w.ml;
          return (
            <Pressable key={w.ml} style={[styles.waterBtn, sel ? { backgroundColor: '#0EA5E9', borderColor: '#0EA5E9' } : { backgroundColor: themeColors.background, borderColor: themeColors.border }]} onPress={() => setAmountMl(w.ml)}>
              <Text style={[styles.waterBtnAmount, { color: sel ? '#fff' : themeColors.dark }]}>
                {w.ml >= 1000 ? `${w.ml / 1000}L` : `${w.ml}ml`}
              </Text>
              <Text style={[styles.waterBtnLabel, { color: sel ? 'rgba(255,255,255,0.85)' : themeColors.gray }]}>{w.label}</Text>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.waterCustomRow}>
        <Text style={[styles.waterCustomLabel, { color: themeColors.gray }]}>Personalizado (ml):</Text>
        <TextInput
          style={[styles.waterCustomInput, { borderColor: themeColors.border, backgroundColor: themeColors.background, color: themeColors.dark }]}
          keyboardType="numeric"
          value={String(amountMl)}
          onChangeText={(v) => { const n = parseInt(v, 10); if (!isNaN(n) && n > 0) setAmountMl(n); }}
        />
      </View>

      <Text style={[styles.fieldLabel, { color: themeColors.gray }]}>Notas (opcional)</Text>
      <TextInput
        style={[styles.singleInput, { borderColor: themeColors.border, backgroundColor: themeColors.background, color: themeColors.dark }]}
        placeholder="Ej: Después del gym..."
        placeholderTextColor={themeColors.grayMid}
        value={notes} onChangeText={setNotes}
      />

      <TimeField value={entryTime} onChange={setEntryTime} themeColors={themeColors} />

      <FormActions onSave={onSave} onCancel={onCancel} isSaving={isSaving} themeColors={themeColors} saveLabel={editingEntry ? 'Guardar cambios' : 'Registrar'} />
    </AppCard>
  );
}

function MedicationForm({ editingEntry, name, setName, dose, setDose, time, setTime, notes, setNotes, onSave, onCancel, isSaving, themeColors }) {
  return (
    <AppCard style={[styles.formCard, { backgroundColor: themeColors.white, borderColor: '#F43F5E', borderWidth: 1.5 }]}>
      <View style={styles.formTitleRow}>
        <Text style={styles.formTitleEmoji}>💊</Text>
        <Text style={[styles.formTitle, { color: themeColors.dark }]}>{editingEntry ? 'Editar medicamento' : 'Registrar medicamento'}</Text>
      </View>

      <Text style={[styles.fieldLabel, { color: themeColors.gray }]}>Nombre del medicamento *</Text>
      <TextInput
        style={[styles.singleInput, { borderColor: themeColors.border, backgroundColor: themeColors.background, color: themeColors.dark }]}
        placeholder="Ej: Ibuprofeno, Metformina..."
        placeholderTextColor={themeColors.grayMid}
        value={name} onChangeText={setName}
      />

      <Text style={[styles.fieldLabel, { color: themeColors.gray }]}>Dosis</Text>
      <TextInput
        style={[styles.singleInput, { borderColor: themeColors.border, backgroundColor: themeColors.background, color: themeColors.dark }]}
        placeholder="Ej: 500mg, 1 comprimido..."
        placeholderTextColor={themeColors.grayMid}
        value={dose} onChangeText={setDose}
      />

      <Text style={[styles.fieldLabel, { color: themeColors.gray }]}>Horario</Text>
      <TextInput
        style={[styles.singleInput, { borderColor: themeColors.border, backgroundColor: themeColors.background, color: themeColors.dark }]}
        placeholder="Ej: 08:00, con el desayuno, antes de dormir..."
        placeholderTextColor={themeColors.grayMid}
        value={time} onChangeText={setTime}
      />

      <Text style={[styles.fieldLabel, { color: themeColors.gray }]}>Notas (opcional)</Text>
      <TextInput
        style={[styles.descInput, { borderColor: themeColors.border, backgroundColor: themeColors.background, color: themeColors.dark }]}
        placeholder="Ej: con agua, con comida..."
        placeholderTextColor={themeColors.grayMid}
        multiline numberOfLines={2} value={notes} onChangeText={setNotes} textAlignVertical="top"
      />

      <FormActions onSave={onSave} onCancel={onCancel} isSaving={isSaving} themeColors={themeColors} saveLabel={editingEntry ? 'Guardar cambios' : 'Registrar'} />
    </AppCard>
  );
}

function FormActions({ onSave, onCancel, isSaving, themeColors, saveLabel }) {
  return (
    <View style={styles.formActions}>
      <PrimaryButton label={saveLabel} onPress={onSave} loading={isSaving} gradient={themeColors.gradients.teal} style={styles.saveBtn} />
      <Pressable style={[styles.cancelBtn, { borderColor: themeColors.border }]} onPress={onCancel}>
        <Text style={[styles.cancelText, { color: themeColors.darkMid }]}>Cancelar</Text>
      </Pressable>
    </View>
  );
}

// ── Favorites bar ─────────────────────────────────────────────────────────────

function DailyNutritionSummary({ entries, goal, themeColors, isDark }) {
  const foodEntries = entries.filter((e) => e.entry_type === 'food');
  const totalCal = foodEntries.reduce((s, e) => s + (e.calories || 0), 0);
  const totalProt = foodEntries.reduce((s, e) => s + (e.protein_g || 0), 0);
  const totalCarbs = foodEntries.reduce((s, e) => s + (e.carbs_g || 0), 0);
  const totalFat = foodEntries.reduce((s, e) => s + (e.fat_g || 0), 0);
  const totalFiber = foodEntries.reduce((s, e) => s + (e.fiber_g || 0), 0);
  if (totalCal === 0 && totalProt === 0 && totalCarbs === 0 && totalFat === 0) return null;

  const NUTRIENTS = [
    { label: 'kcal', total: totalCal, goalKey: 'calories_goal', color: '#F59E0B', bg: '#FEF3C7', fmt: (v) => Math.round(v) },
    { label: 'proteína', total: totalProt, goalKey: 'protein_g_goal', color: '#3B82F6', bg: '#DBEAFE', fmt: (v) => `${v.toFixed(1)}g` },
    { label: 'hidratos', total: totalCarbs, goalKey: 'carbs_g_goal', color: '#10B981', bg: '#D1FAE5', fmt: (v) => `${v.toFixed(1)}g` },
    { label: 'grasas', total: totalFat, goalKey: 'fat_g_goal', color: '#8B5CF6', bg: '#EDE9FE', fmt: (v) => `${v.toFixed(1)}g` },
    ...(totalFiber > 0 ? [{ label: 'fibra', total: totalFiber, goalKey: 'fiber_g_goal', color: '#6B7280', bg: '#F3F4F6', fmt: (v) => `${v.toFixed(1)}g` }] : []),
  ];

  return (
    <View style={[styles.dailySummaryCard, { backgroundColor: themeColors.white, borderColor: themeColors.border, borderWidth: isDark ? 1 : 0 }]}>
      <Text style={[styles.dailySummaryTitle, { color: themeColors.dark }]}>Resumen nutricional del día</Text>
      <View style={styles.dailySummaryRow}>
        {NUTRIENTS.map((n) => {
          const goalVal = goal?.[n.goalKey];
          const pct = goalVal ? Math.min(100, Math.round((n.total / goalVal) * 100)) : null;
          return (
            <View key={n.label} style={[styles.dailySummaryItem, { backgroundColor: n.bg }]}>
              <Text style={[styles.dailySummaryVal, { color: n.color }]}>{n.fmt(n.total)}</Text>
              <Text style={[styles.dailySummaryLbl, { color: n.color }]}>{n.label}</Text>
              {pct != null && (
                <>
                  <View style={[styles.dailySummaryBar, { backgroundColor: n.color + '30' }]}>
                    <View style={[styles.dailySummaryBarFill, { width: `${pct}%`, backgroundColor: n.color }]} />
                  </View>
                  <Text style={[styles.dailySummaryPct, { color: n.color }]}>{pct}%</Text>
                </>
              )}
            </View>
          );
        })}
      </View>
    </View>
  );
}

function FavoritesBar({ favorites, themeColors, onSelect }) {
  return (
    <View style={[styles.favBarWrap, { borderColor: '#F59E0B', backgroundColor: '#FFFBEB' }]}>
      <View style={styles.favBarHeader}>
        <Ionicons name="star" size={13} color="#F59E0B" />
        <Text style={styles.favBarTitle}>Favoritos — toca para completar</Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.favBarRow}>
        {favorites.map((f) => (
          <Pressable key={f.id} style={[styles.favChip, { borderColor: '#F59E0B', backgroundColor: '#FEF3C7' }]} onPress={() => onSelect(f)}>
            <Text style={styles.favChipEmoji}>{ENTRY_TYPE_CONFIG[f.entry_type]?.emoji || '📋'}</Text>
            <Text style={[styles.favChipText, { color: '#92400E' }]} numberOfLines={1}>{getEntryTitle(f)}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

// ── List view ─────────────────────────────────────────────────────────────────

function GeneralCommentsCard({ comments, themeColors, isDark }) {
  if (!comments || comments.length === 0) return null;
  return (
    <AppCard style={[styles.generalCommentsCard, { backgroundColor: themeColors.white, borderColor: '#0D9488', borderWidth: 1.5 }]}>
      <View style={styles.generalCommentsHeader}>
        <View style={[styles.generalCommentsIconWrap, { backgroundColor: '#0D948820' }]}>
          <Text style={{ fontSize: 18 }}>🩺</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.generalCommentsTitle, { color: '#0D9488' }]}>Mensajes de tu nutricionista</Text>
          <Text style={[styles.generalCommentsSub, { color: themeColors.gray }]}>{comments.length} mensaje{comments.length !== 1 ? 's' : ''}</Text>
        </View>
      </View>
      {comments.map((c) => (
        <View key={c.id} style={[styles.generalCommentBubble, { backgroundColor: isDark ? '#0D948815' : '#F0FDFA', borderColor: '#0D948830' }]}>
          <Text style={[styles.generalCommentText, { color: themeColors.dark }]}>{c.content}</Text>
          <Text style={[styles.generalCommentTime, { color: themeColors.gray }]}>{formatCommentTime(c.created_at)}</Text>
        </View>
      ))}
    </AppCard>
  );
}

const MEAL_TYPE_ICONS = { desayuno: 'sunny-outline', almuerzo: 'restaurant-outline', merienda: 'cafe-outline', colacion: 'nutrition-outline', cena: 'moon-outline', snack: 'fast-food-outline' };
const MEAL_TYPE_LABELS = { desayuno: 'Desayuno', almuerzo: 'Almuerzo', merienda: 'Merienda', colacion: 'Colación', cena: 'Cena', snack: 'Snack' };

function MealPlanReferenceCard({ items, themeColors, onViewAll }) {
  const [expanded, setExpanded] = useState(false);
  if (!items || items.length === 0) return null;
  const preview = items.slice(0, 2);
  const shown = expanded ? items : preview;
  return (
    <AppCard style={[styles.mealPlanCard, { backgroundColor: themeColors.white, borderColor: themeColors.primary, borderWidth: 1 }]}>
      <Pressable style={styles.mealPlanHeader} onPress={() => setExpanded((e) => !e)}>
        <View style={[styles.mealPlanIconWrap, { backgroundColor: themeColors.primaryLight }]}>
          <Ionicons name="restaurant-outline" size={18} color={themeColors.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.mealPlanTitle, { color: themeColors.primary }]}>Plan de comidas</Text>
          <Text style={[styles.mealPlanSub, { color: themeColors.gray }]}>{items.length} comida{items.length !== 1 ? 's' : ''} de referencia</Text>
        </View>
        <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={18} color={themeColors.gray} />
      </Pressable>
      {expanded && shown.map((item) => (
        <View key={item.id} style={[styles.mealPlanItem, { borderTopColor: themeColors.border }]}>
          <Ionicons name={MEAL_TYPE_ICONS[item.meal_type] || 'restaurant-outline'} size={14} color={themeColors.primary} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.mealPlanItemType, { color: themeColors.primary }]}>{MEAL_TYPE_LABELS[item.meal_type] || item.meal_type}</Text>
            <Text style={[styles.mealPlanItemDesc, { color: themeColors.dark }]}>{item.description}</Text>
          </View>
        </View>
      ))}
      {expanded && (
        <Pressable onPress={onViewAll} style={styles.mealPlanViewAll}>
          <Text style={[styles.mealPlanViewAllText, { color: themeColors.primary }]}>Ver plan completo →</Text>
        </Pressable>
      )}
    </AppCard>
  );
}

function ListContent({ entries, isLoading, isToday, filter, themeColors, isDark, getEntryCommentCount, getEntryComments, onEdit, onDelete, onDuplicate, onFavorite, onOpenComments }) {
  if (isLoading) {
    return <>
      <SkeletonCard style={{ marginHorizontal: 16, marginBottom: 10 }} />
      <SkeletonCard style={{ marginHorizontal: 16, marginBottom: 10 }} />
    </>;
  }
  if (entries.length === 0) {
    return (
      <AppCard style={[styles.emptyCard, { backgroundColor: themeColors.white, borderColor: themeColors.border, borderWidth: isDark ? 1 : 0 }]}>
        <Text style={styles.emptyEmoji}>{filter === 'food' ? '🥗' : filter === 'activity' ? '🏃' : filter === 'water' ? '💧' : '📋'}</Text>
        <Text style={[styles.emptyTitle, { color: themeColors.dark }]}>Sin registros</Text>
        <Text style={[styles.emptyDesc, { color: themeColors.gray }]}>
          {isToday ? '¡Empezá registrando tu primer entrada de hoy!' : 'No hay entradas para este día.'}
        </Text>
      </AppCard>
    );
  }
  return (
    <>
      {entries.map((entry) => (
        <LogEntryCard
          key={entry.id}
          entry={entry}
          commentCount={getEntryCommentCount(entry.id)}
          themeColors={themeColors}
          isDark={isDark}
          onEdit={() => onEdit(entry)}
          onDelete={() => onDelete(entry)}
          onDuplicate={() => onDuplicate(entry)}
          onFavorite={() => onFavorite(entry)}
          onOpenComments={() => onOpenComments(entry)}
        />
      ))}
    </>
  );
}

function LogEntryCard({ entry, commentCount, themeColors, isDark, onEdit, onDelete, onDuplicate, onFavorite, onOpenComments }) {
  const typeConfig = ENTRY_TYPE_CONFIG[entry.entry_type] || ENTRY_TYPE_CONFIG.food;
  const icon = getEntryIcon(entry);
  const title = getEntryTitle(entry);
  const subtitle = getEntrySubtitle(entry);

  return (
    <AppCard style={[styles.entryCard, { backgroundColor: themeColors.white, borderColor: themeColors.border, borderWidth: isDark ? 1 : 0 }]}>
      <View style={styles.entryTop}>
        <View style={[styles.entryIconWrap, { backgroundColor: typeConfig.color + '20' }]}>
          <Text style={styles.entryIcon}>{icon}</Text>
        </View>
        <View style={styles.entryInfo}>
          <View style={styles.entryTitleRow}>
            <View style={[styles.entryTypeBadge, { backgroundColor: typeConfig.color + '20' }]}>
              <Text style={[styles.entryTypeBadgeText, { color: typeConfig.color }]}>{typeConfig.label}</Text>
            </View>
            <Text style={[styles.entryTime, { color: themeColors.gray }]}>{getDisplayTime(entry)}</Text>
          </View>
          <Text style={[styles.entryTitle, { color: themeColors.dark }]}>{title}</Text>
          {!!subtitle && <Text style={[styles.entrySubtitle, { color: themeColors.gray }]} numberOfLines={2}>{subtitle}</Text>}
        </View>
        <View style={styles.entryActions}>
          <Pressable style={[styles.actionBtn, { backgroundColor: entry.is_favorite ? '#FEF3C7' : themeColors.background }]} onPress={onFavorite}>
            <Ionicons name={entry.is_favorite ? 'star' : 'star-outline'} size={15} color={entry.is_favorite ? '#F59E0B' : themeColors.grayMid} />
          </Pressable>
          <Pressable style={[styles.actionBtn, { backgroundColor: themeColors.background }]} onPress={onEdit}>
            <Ionicons name="pencil-outline" size={15} color={themeColors.primary} />
          </Pressable>
          <Pressable style={[styles.actionBtn, { backgroundColor: themeColors.primaryLight }]} onPress={onDuplicate}>
            <Ionicons name="copy-outline" size={15} color={themeColors.primary} />
          </Pressable>
          <Pressable style={[styles.actionBtn, { backgroundColor: '#FEF2F2' }]} onPress={onDelete}>
            <Ionicons name="trash-outline" size={15} color={colors.error} />
          </Pressable>
        </View>
      </View>

      {entry.entry_type === 'food' && entry.photo_url ? (
        <Image source={{ uri: entry.photo_url }} style={styles.entryPhoto} resizeMode="cover" />
      ) : null}

      {/* Comment bubble */}
      <Pressable
        style={[styles.commentsBubbleBtn, { borderTopColor: themeColors.border }]}
        onPress={onOpenComments}
      >
        <Ionicons name={commentCount > 0 ? 'chatbubble' : 'chatbubble-outline'} size={14} color={commentCount > 0 ? '#0D9488' : themeColors.grayMid} />
        <Text style={[styles.commentsBubbleBtnText, { color: commentCount > 0 ? '#0D9488' : themeColors.grayMid }]}>
          {commentCount > 0 ? `${commentCount} comentario${commentCount > 1 ? 's' : ''} de tu nutri` : 'Sin comentarios'}
        </Text>
        {commentCount > 0 && <Ionicons name="chevron-forward" size={12} color="#0D9488" />}
      </Pressable>
    </AppCard>
  );
}

// ── Table view ────────────────────────────────────────────────────────────────

const TABLE_PAGE_SIZE = 50;

function fmtDateStr(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function TableContent({ patientId, filter, themeColors, isDark, getEntryCommentCount, onOpenComments, onEdit, onDelete, onDuplicate }) {
  const [tableEntries, setTableEntries] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [searchText, setSearchText] = useState('');
  const [sortCol, setSortCol] = useState('date');
  const [sortDir, setSortDir] = useState('desc');
  const [page, setPage] = useState(1);

  useFocusEffect(useCallback(() => {
    if (!patientId) return;
    setIsLoading(true);
    const type = filter !== 'all' ? `&type=${filter}` : '';
    apiRequest(`/patients/${patientId}/log?${type}`)
      .then((d) => setTableEntries(d.entries || []))
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, [patientId, filter]));

  const toggleSort = (col) => {
    if (sortCol === col) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else { setSortCol(col); setSortDir('asc'); }
    setPage(1);
  };

  const applyPreset = (preset) => {
    const today = new Date();
    if (preset === 'week') { const f = new Date(today); f.setDate(f.getDate() - 6); setDateFrom(fmtDateStr(f)); setDateTo(fmtDateStr(today)); }
    else if (preset === 'month') { const f = new Date(today); f.setDate(f.getDate() - 29); setDateFrom(fmtDateStr(f)); setDateTo(fmtDateStr(today)); }
    else { setDateFrom(''); setDateTo(''); }
    setPage(1);
  };

  const sortIcon = (col) => sortCol === col ? (sortDir === 'asc' ? ' ↑' : ' ↓') : '';

  const filtered = useMemo(() => {
    let arr = [...tableEntries];
    if (dateFrom) arr = arr.filter((e) => e.entry_date >= dateFrom);
    if (dateTo) arr = arr.filter((e) => e.entry_date <= dateTo);
    if (searchText.trim()) {
      const q = searchText.trim().toLowerCase();
      arr = arr.filter((e) => {
        const title = getEntryTitle(e).toLowerCase();
        const sub = getEntrySubtitle(e).toLowerCase();
        return title.includes(q) || sub.includes(q);
      });
    }
    arr.sort((a, b) => {
      let cmp = 0;
      if (sortCol === 'date') cmp = a.entry_date.localeCompare(b.entry_date);
      else if (sortCol === 'type') cmp = a.entry_type.localeCompare(b.entry_type);
      else if (sortCol === 'time') cmp = (a.entry_time || '').localeCompare(b.entry_time || '');
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return arr;
  }, [tableEntries, dateFrom, dateTo, searchText, sortCol, sortDir]);

  const paginated = filtered.slice(0, page * TABLE_PAGE_SIZE);
  const hasMore = paginated.length < filtered.length;

  if (isLoading) return <SkeletonCard style={{ marginHorizontal: 16, marginTop: 8 }} />;

  return (
    <>
      {/* Date filter bar */}
      <View style={[styles.tableFilterBar, { backgroundColor: themeColors.white, borderColor: themeColors.border, borderWidth: isDark ? 1 : 0 }]}>
        <View style={styles.tableFilterRow}>
          <View style={styles.tableFilterField}>
            <Text style={[styles.tableFilterLabel, { color: themeColors.gray }]}>Desde</Text>
            <TextInput
              style={[styles.tableFilterInput, { borderColor: themeColors.border, color: themeColors.dark, backgroundColor: themeColors.background }]}
              placeholder="AAAA-MM-DD" placeholderTextColor={themeColors.grayMid}
              value={dateFrom} onChangeText={(v) => { setDateFrom(v); setPage(1); }}
            />
          </View>
          <View style={styles.tableFilterField}>
            <Text style={[styles.tableFilterLabel, { color: themeColors.gray }]}>Hasta</Text>
            <TextInput
              style={[styles.tableFilterInput, { borderColor: themeColors.border, color: themeColors.dark, backgroundColor: themeColors.background }]}
              placeholder="AAAA-MM-DD" placeholderTextColor={themeColors.grayMid}
              value={dateTo} onChangeText={(v) => { setDateTo(v); setPage(1); }}
            />
          </View>
        </View>
        <View style={styles.tablePresetRow}>
          {[['week', 'Últ. semana'], ['month', 'Últ. mes'], ['all', 'Todo']].map(([k, lbl]) => (
            <Pressable key={k} style={[styles.tablePresetChip, { borderColor: themeColors.border, backgroundColor: themeColors.background }]} onPress={() => applyPreset(k)}>
              <Text style={[styles.tablePresetText, { color: themeColors.darkMid }]}>{lbl}</Text>
            </Pressable>
          ))}
          <Text style={[styles.tableFilterCount, { color: themeColors.gray }]}>{filtered.length} registros</Text>
        </View>
        <View style={[styles.tableSearchRow, { borderColor: themeColors.border, backgroundColor: themeColors.background }]}>
          <Ionicons name="search-outline" size={15} color={themeColors.grayMid} />
          <TextInput
            style={[styles.tableSearchInput, { color: themeColors.dark }]}
            placeholder="Buscar por descripción..."
            placeholderTextColor={themeColors.grayMid}
            value={searchText}
            onChangeText={(v) => { setSearchText(v); setPage(1); }}
          />
          {searchText.length > 0 && (
            <Pressable onPress={() => { setSearchText(''); setPage(1); }}>
              <Ionicons name="close-circle" size={15} color={themeColors.grayMid} />
            </Pressable>
          )}
        </View>
      </View>

      {filtered.length === 0 ? (
        <AppCard style={[styles.emptyCard, { backgroundColor: themeColors.white, borderColor: themeColors.border, borderWidth: isDark ? 1 : 0 }]}>
          <Text style={styles.emptyEmoji}>📋</Text>
          <Text style={[styles.emptyTitle, { color: themeColors.dark }]}>Sin registros</Text>
          <Text style={[styles.emptyDesc, { color: themeColors.gray }]}>No hay entradas registradas aún.</Text>
        </AppCard>
      ) : (
        <>
          <Pressable
            style={[styles.exportBtnRow, { backgroundColor: themeColors.primaryLight, borderColor: themeColors.primary }]}
            onPress={() => exportSectionsToPdf({
              fileName: 'mi-registro-completo',
              title: 'Mi registro completo',
              sections: buildPdfSections(filtered),
            })}
          >
            <Ionicons name="download-outline" size={14} color={themeColors.primary} />
            <Text style={[styles.exportBtnText, { color: themeColors.primary }]}>Exportar PDF</Text>
          </Pressable>
          <View style={[styles.tableOuter, { backgroundColor: themeColors.white, borderColor: themeColors.border, borderWidth: isDark ? 1 : 0 }]}>
            {/* Sortable header */}
            <View style={[styles.tableRow, styles.tableHeaderRow, { backgroundColor: themeColors.primary }]}>
              <Pressable style={[styles.tableCell, styles.colDate]} onPress={() => toggleSort('date')}>
                <Text style={styles.tableHeaderCell}>Fecha{sortIcon('date')}</Text>
              </Pressable>
              <Pressable style={[styles.tableCell, styles.colType]} onPress={() => toggleSort('type')}>
                <Text style={styles.tableHeaderCell}>Tipo{sortIcon('type')}</Text>
              </Pressable>
              <Text style={[styles.tableCell, styles.tableHeaderCell, styles.colDetail]}>Detalle</Text>
              <Pressable style={[styles.tableCell, styles.colTime]} onPress={() => toggleSort('time')}>
                <Text style={styles.tableHeaderCell}>Hora{sortIcon('time')}</Text>
              </Pressable>
              <Text style={[styles.tableCell, styles.tableHeaderCell, styles.colActions, { textAlign: 'center' }]}>⋯</Text>
            </View>
            {paginated.map((entry, idx) => {
              const typeConfig = ENTRY_TYPE_CONFIG[entry.entry_type] || ENTRY_TYPE_CONFIG.food;
              const cc = getEntryCommentCount(entry.id);
              const rowBg = idx % 2 === 0 ? themeColors.white : (isDark ? '#1a1a1a' : '#F9FAFB');
              return (
                <View key={entry.id} style={[styles.tableRow, { backgroundColor: rowBg }]}>
                  <Text style={[styles.tableCell, styles.colDate, { color: themeColors.dark }]}>
                    {new Date(entry.entry_date + 'T12:00:00').toLocaleDateString('es-AR', { day: 'numeric', month: 'short' })}
                  </Text>
                  <Text style={[styles.tableCell, styles.colType, { color: typeConfig.color }]}>
                    {typeConfig.emoji} {typeConfig.label}
                  </Text>
                  <Text style={[styles.tableCell, styles.colDetail, { color: themeColors.dark }]} numberOfLines={2}>
                    {getEntryTitle(entry)}{getEntrySubtitle(entry) ? ` · ${getEntrySubtitle(entry)}` : ''}{entry.entry_type === 'food' && entry.calories != null ? `\n${Math.round(entry.calories)} kcal` : ''}
                  </Text>
                  <Text style={[styles.tableCell, styles.colTime, { color: themeColors.gray }]}>
                    {getDisplayTime(entry)}
                  </Text>
                  <View style={[styles.tableCell, styles.colActions, styles.tableCellCenter, { gap: 4 }]}>
                    <Pressable onPress={() => onOpenComments(entry)}>
                      <Ionicons name={cc > 0 ? 'chatbubble' : 'chatbubble-outline'} size={14} color={cc > 0 ? '#0D9488' : themeColors.grayMid} />
                    </Pressable>
                    <Pressable onPress={() => onEdit(entry)}>
                      <Ionicons name="pencil-outline" size={14} color={themeColors.primary} />
                    </Pressable>
                    <Pressable onPress={() => onDuplicate(entry)}>
                      <Ionicons name="copy-outline" size={14} color={themeColors.primary} />
                    </Pressable>
                    <Pressable onPress={() => onDelete(entry)}>
                      <Ionicons name="trash-outline" size={14} color={colors.error} />
                    </Pressable>
                  </View>
                </View>
              );
            })}
          </View>
          {hasMore && (
            <Pressable style={[styles.loadMoreBtn, { borderColor: themeColors.border, backgroundColor: themeColors.white }]} onPress={() => setPage((p) => p + 1)}>
              <Text style={[styles.loadMoreText, { color: themeColors.primary }]}>Cargar más ({filtered.length - paginated.length} restantes)</Text>
            </Pressable>
          )}
        </>
      )}
    </>
  );
}

// ── Calendar view ─────────────────────────────────────────────────────────────

function CalendarContent({ calendarMonth, monthEntries, selectedDate, filter, themeColors, isDark, onDayPress }) {
  const year = calendarMonth.getFullYear();
  const month = calendarMonth.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const dotsByDate = {};
  monthEntries.forEach((e) => {
    if (filter !== 'all' && e.entry_type !== filter) return;
    if (!dotsByDate[e.entry_date]) dotsByDate[e.entry_date] = new Set();
    dotsByDate[e.entry_date].add(e.entry_type);
  });

  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const todayStr = toDateString(new Date());
  const selStr = toDateString(selectedDate);

  return (
    <AppCard style={[styles.calCard, { backgroundColor: themeColors.white, borderColor: themeColors.border, borderWidth: isDark ? 1 : 0 }]}>
      {/* Weekday headers */}
      <View style={styles.calWeekRow}>
        {WEEKDAYS.map((d) => <Text key={d} style={[styles.calWeekDay, { color: themeColors.gray }]}>{d}</Text>)}
      </View>

      {/* Day grid */}
      <View style={styles.calGrid}>
        {cells.map((day, idx) => {
          if (day === null) return <View key={`empty-${idx}`} style={styles.calCell} />;
          const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
          const isToday = dateStr === todayStr;
          const isSel = dateStr === selStr;
          const dots = dotsByDate[dateStr] ? Array.from(dotsByDate[dateStr]) : [];
          return (
            <Pressable key={dateStr} style={[styles.calCell, isToday && styles.calCellToday, isSel && { backgroundColor: themeColors.primary + '30' }]} onPress={() => onDayPress(new Date(dateStr + 'T12:00:00'))}>
              <Text style={[styles.calDayNum, { color: isToday ? themeColors.primary : themeColors.dark }, isToday && styles.calDayNumToday]}>
                {day}
              </Text>
              {dots.length > 0 && (
                <View style={styles.calDots}>
                  {dots.slice(0, 3).map((type) => (
                    <View key={type} style={[styles.calDot, { backgroundColor: ENTRY_TYPE_CONFIG[type]?.color || themeColors.primary }]} />
                  ))}
                </View>
              )}
            </Pressable>
          );
        })}
      </View>

      <Text style={[styles.calHint, { color: themeColors.gray }]}>Tocá un día para ver sus entradas</Text>
    </AppCard>
  );
}

// ── Comments modal ────────────────────────────────────────────────────────────

function CommentsModal({ entry, comments, themeColors, onClose }) {
  if (!entry) return null;
  const typeConfig = ENTRY_TYPE_CONFIG[entry.entry_type] || ENTRY_TYPE_CONFIG.food;
  return (
    <Modal visible={!!entry} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.modalOverlay} onPress={onClose}>
        <Pressable style={[styles.modalSheet, { backgroundColor: themeColors.white }]} onPress={() => {}}>
          <View style={[styles.modalHandle, { backgroundColor: themeColors.border }]} />
          <View style={styles.modalHeader}>
            <Text style={styles.modalHeaderEmoji}>{typeConfig.emoji}</Text>
            <View style={{ flex: 1 }}>
              <Text style={[styles.modalTitle, { color: themeColors.dark }]} numberOfLines={1}>
                {getEntryTitle(entry)}
              </Text>
              <Text style={[styles.modalSub, { color: themeColors.gray }]}>Comentarios de tu nutricionista</Text>
            </View>
            <Pressable onPress={onClose} style={styles.modalClose}>
              <Ionicons name="close" size={22} color={themeColors.darkMid} />
            </Pressable>
          </View>
          <ScrollView style={styles.modalBody}>
            {comments.length === 0 ? (
              <View style={styles.modalEmpty}>
                <Ionicons name="chatbubble-outline" size={36} color={themeColors.grayMid} />
                <Text style={[styles.modalEmptyText, { color: themeColors.gray }]}>Todavía no hay comentarios</Text>
              </View>
            ) : (
              comments.map((c) => (
                <View key={c.id} style={styles.modalComment}>
                  <View style={styles.modalCommentIcon}>
                    <Text>🩺</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.modalCommentText}>{c.content}</Text>
                    <Text style={styles.modalCommentTime}>{formatCommentTime(c.created_at)}</Text>
                  </View>
                </View>
              ))
            )}
            <View style={{ height: 24 }} />
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 24 },

  // Header
  header: { paddingTop: 24, paddingBottom: 24, paddingHorizontal: 24, overflow: 'hidden' },
  hCircle: { position: 'absolute', width: 200, height: 200, borderRadius: 100, backgroundColor: 'rgba(255,255,255,0.07)', top: -70, right: -50 },
  headerInner: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 16 },
  headerIconWrap: { width: 50, height: 50, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  headerTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 2 },
  headerTitle: { fontSize: 22, fontWeight: '900', color: '#fff' },
  headerSub: { fontSize: 12, color: 'rgba(255,255,255,0.85)' },
  proBadge: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: 'rgba(245,158,11,0.25)', borderRadius: radius.full, paddingHorizontal: 7, paddingVertical: 3, borderWidth: 1, borderColor: 'rgba(245,158,11,0.5)' },
  proBadgeText: { fontSize: 10, fontWeight: '800', color: '#FDE68A' },
  viewModeRow: { flexDirection: 'row', gap: 6, alignSelf: 'flex-end' },
  viewModeBtn: { width: 36, height: 36, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
  viewModeBtnActive: { backgroundColor: '#fff' },

  // Filter row
  filterRow: { paddingHorizontal: 16, paddingVertical: 10, gap: 8 },
  filterChip: { flexDirection: 'row', alignItems: 'center', gap: 5, borderWidth: 1.5, borderRadius: radius.full, paddingHorizontal: 12, paddingVertical: 7 },
  filterEmoji: { fontSize: 13 },
  filterLabel: { fontSize: 13, fontWeight: '700' },

  // Shortcuts row
  shortcutsToggle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 7, borderBottomWidth: StyleSheet.hairlineWidth },
  shortcutsToggleLabel: { fontSize: 11, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
  shortcutsRow: { paddingHorizontal: 16, paddingVertical: 8, gap: 8 },
  shortcutChip: { flexDirection: 'row', alignItems: 'center', gap: 5, borderWidth: 1, borderRadius: radius.full, paddingHorizontal: 12, paddingVertical: 6 },
  shortcutLabel: { fontSize: 12, fontWeight: '600' },

  // Date card
  dateCard: { marginHorizontal: 16, marginBottom: 10, borderRadius: radius.xl, padding: 14 },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dateArrow: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  dateLabelWrap: { flex: 1, alignItems: 'center' },
  dateLabel: { fontSize: 17, fontWeight: '800' },
  dateSubLabel: { fontSize: 12, marginTop: 2 },
  dateRightGroup: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  todayChip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.full },
  todayChipText: { fontSize: 12, fontWeight: '700' },

  // Add row
  addRow: { flexDirection: 'row', gap: 8, marginHorizontal: 16, marginBottom: 10 },
  addTypeBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, borderWidth: 1.5, borderRadius: radius.lg, paddingVertical: 10 },
  addTypeBtnEmoji: { fontSize: 16 },
  addTypeBtnLabel: { fontSize: 13, fontWeight: '700' },

  // Form
  formCard: { marginHorizontal: 16, marginBottom: 12, borderRadius: radius.xl, padding: 16 },
  formTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14 },
  formTitleEmoji: { fontSize: 20 },
  formTitle: { fontSize: 16, fontWeight: '800' },
  fieldLabel: { fontSize: 12, fontWeight: '700', marginBottom: 6, marginTop: 10 },
  chipsRow: { gap: 8, paddingBottom: 4 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 5, borderWidth: 1.5, borderRadius: radius.full, paddingHorizontal: 12, paddingVertical: 7 },
  chipIcon: { fontSize: 14 },
  chipLabel: { fontSize: 13, fontWeight: '600' },
  descInput: { borderWidth: 1.5, borderRadius: radius.lg, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, minHeight: 72 },
  // OpenFoodFacts search
  offSearchRow: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderRadius: radius.lg, marginBottom: 4 },
  offSearchInput: { flex: 1, paddingHorizontal: 8, paddingVertical: 10, fontSize: 14 },
  offResultsList: { borderWidth: 1, borderRadius: radius.lg, marginBottom: 8, overflow: 'hidden' },
  offResultItem: { paddingHorizontal: 12, paddingVertical: 10, borderBottomWidth: 1 },
  offResultRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  offResultName: { fontSize: 13, fontWeight: '700' },
  offSourceBadge: { borderRadius: 10, paddingHorizontal: 7, paddingVertical: 2, flexShrink: 0 },
  offSourceText: { fontSize: 10, fontWeight: '700' },
  offResultBrand: { fontSize: 11, marginTop: 1 },
  offResultKcal: { fontSize: 11, fontWeight: '700', marginTop: 2 },
  offNutritionCard: { borderWidth: 1.5, borderRadius: radius.lg, padding: 10, marginBottom: 8 },
  offNutritionHeader: { flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 8 },
  offNutritionTitle: { fontSize: 12, fontWeight: '700' },
  offNutritionRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  offNutriBadge: { alignItems: 'center', minWidth: 48 },
  offNutriVal: { fontSize: 14, fontWeight: '800' },
  offNutriLbl: { fontSize: 10, color: '#9CA3AF', marginTop: 1 },
  offNutriBServingSize: { fontSize: 11, fontStyle: 'italic', marginTop: 6 },
  singleInput: { borderWidth: 1.5, borderRadius: radius.lg, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14 },
  photoPickBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1.5, borderStyle: 'dashed', borderRadius: radius.lg, paddingHorizontal: 16, paddingVertical: 12 },
  photoPickText: { fontSize: 14, fontWeight: '600' },
  photoPreviewWrap: { position: 'relative', borderRadius: radius.lg, overflow: 'hidden' },
  photoPreview: { width: '100%', height: 180, borderRadius: radius.lg },
  removePhotoBtn: { position: 'absolute', top: 8, right: 8, backgroundColor: 'rgba(255,255,255,0.9)', borderRadius: 12 },
  intensityRow: { flexDirection: 'row', gap: 8 },
  intensityBtn: { flex: 1, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderRadius: radius.md, paddingVertical: 9 },
  intensityLabel: { fontSize: 13, fontWeight: '700' },
  waterPresetsRow: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  waterBtn: { flex: 1, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderRadius: radius.lg, paddingVertical: 10 },
  waterBtnAmount: { fontSize: 15, fontWeight: '800' },
  waterBtnLabel: { fontSize: 10, marginTop: 2 },
  waterCustomRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 4 },
  waterCustomLabel: { fontSize: 12, fontWeight: '600' },
  waterCustomInput: { flex: 1, borderWidth: 1.5, borderRadius: radius.md, paddingHorizontal: 10, paddingVertical: 7, fontSize: 14 },
  formActions: { flexDirection: 'row', gap: 10, marginTop: 14 },
  saveBtn: { flex: 1 },
  cancelBtn: { flex: 1, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderRadius: radius.md, paddingVertical: 10 },
  cancelText: { fontSize: 14, fontWeight: '700' },

  // Empty state
  emptyCard: { marginHorizontal: 16, marginBottom: 12, borderRadius: radius.xl, padding: 32, alignItems: 'center' },
  emptyEmoji: { fontSize: 48, marginBottom: 12 },
  emptyTitle: { fontSize: 18, fontWeight: '800', marginBottom: 6 },
  emptyDesc: { fontSize: 14, textAlign: 'center', lineHeight: 20 },

  // Entry card
  entryCard: { marginHorizontal: 16, marginBottom: 8, borderRadius: radius.xl, overflow: 'hidden' },
  entryTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, padding: 14 },
  entryIconWrap: { width: 42, height: 42, borderRadius: 13, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  entryIcon: { fontSize: 22 },
  entryInfo: { flex: 1, minWidth: 0 },
  entryTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 3 },
  entryTypeBadge: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: radius.full },
  entryTypeBadgeText: { fontSize: 10, fontWeight: '700' },
  entryTime: { fontSize: 11 },
  entryTitle: { fontSize: 14, fontWeight: '700', marginBottom: 2 },
  entrySubtitle: { fontSize: 13, lineHeight: 18 },
  entryActions: { flexDirection: 'row', gap: 6, flexShrink: 0 },
  actionBtn: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  entryPhoto: { width: '100%', height: 200 },
  commentsBubbleBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 9, borderTopWidth: 1 },
  commentsBubbleBtnText: { fontSize: 12, fontWeight: '600', flex: 1 },

  // Favorites bar
  favBarWrap: { marginHorizontal: 16, marginBottom: 8, borderWidth: 1.5, borderRadius: radius.xl, padding: 10 },
  favBarHeader: { flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 8 },
  favBarTitle: { fontSize: 12, fontWeight: '700', color: '#92400E' },
  favBarRow: { gap: 8 },
  favChip: { flexDirection: 'row', alignItems: 'center', gap: 5, borderWidth: 1, borderRadius: radius.full, paddingHorizontal: 10, paddingVertical: 6, maxWidth: 160 },
  favChipEmoji: { fontSize: 13 },
  favChipText: { fontSize: 12, fontWeight: '600', flexShrink: 1 },

  // Table filter bar
  tableFilterBar: { marginHorizontal: 16, marginBottom: 8, borderRadius: radius.xl, padding: 12 },
  tableFilterRow: { flexDirection: 'row', gap: 10, marginBottom: 8 },
  tableFilterField: { flex: 1 },
  tableFilterLabel: { fontSize: 11, fontWeight: '600', marginBottom: 4 },
  tableFilterInput: { borderWidth: 1.5, borderRadius: radius.md, paddingHorizontal: 10, paddingVertical: 7, fontSize: 13 },
  tablePresetRow: { flexDirection: 'row', gap: 6, alignItems: 'center', flexWrap: 'wrap' },
  tablePresetChip: { borderWidth: 1, borderRadius: radius.full, paddingHorizontal: 10, paddingVertical: 5 },
  tablePresetText: { fontSize: 12, fontWeight: '600' },
  tableFilterCount: { fontSize: 12, marginLeft: 'auto' },
  loadMoreBtn: { marginHorizontal: 16, marginBottom: 12, borderWidth: 1, borderRadius: radius.xl, paddingVertical: 14, alignItems: 'center' },
  loadMoreText: { fontSize: 14, fontWeight: '700' },
  colActions: { flex: 1.2, minWidth: 0 },

  // Table
  tableOuter: { marginHorizontal: 16, marginBottom: 12, borderRadius: radius.xl, overflow: 'hidden' },
  tableRow: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  tableHeaderRow: {},
  tableCell: { paddingHorizontal: 10, paddingVertical: 11, fontSize: 13, color: '#374151' },
  tableHeaderCell: { fontSize: 12, fontWeight: '800', color: '#fff' },
  colDate: { flex: 1.1, minWidth: 0 },
  colType: { flex: 1.4, minWidth: 0 },
  colDetail: { flex: 3, minWidth: 0 },
  colTime: { flex: 1.4, minWidth: 0 },
  colComment: { flex: 0.7, minWidth: 0 },
  tableCellCenter: { flexDirection: 'row', alignItems: 'center', gap: 3, justifyContent: 'center' },
  tableCellCommentCount: { fontSize: 11, fontWeight: '700', color: '#0D9488' },

  // PDF export button
  exportBtnRow: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', marginHorizontal: 16, marginBottom: 8, borderWidth: 1, borderRadius: radius.full, paddingHorizontal: 12, paddingVertical: 6 },
  exportBtnText: { fontSize: 12, fontWeight: '700' },

  // General comments card
  generalCommentsCard: { marginHorizontal: 16, marginTop: 12, marginBottom: 4, padding: 14, borderRadius: radius.xl },
  generalCommentsHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  generalCommentsIconWrap: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  generalCommentsTitle: { fontSize: 14, fontWeight: '800' },
  generalCommentsSub: { fontSize: 12, marginTop: 1 },
  generalCommentBubble: { borderRadius: radius.lg, borderWidth: 1, padding: 10, marginBottom: 6 },
  generalCommentText: { fontSize: 13, lineHeight: 19 },
  generalCommentTime: { fontSize: 11, marginTop: 4 },

  // Meal plan reference card
  mealPlanCard: { marginHorizontal: 16, marginTop: 10, marginBottom: 4, padding: 12, borderRadius: radius.xl },
  mealPlanHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  mealPlanIconWrap: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  mealPlanTitle: { fontSize: 13, fontWeight: '800' },
  mealPlanSub: { fontSize: 11, marginTop: 1 },
  mealPlanItem: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, paddingTop: 10, marginTop: 8, borderTopWidth: StyleSheet.hairlineWidth },
  mealPlanItemType: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.4 },
  mealPlanItemDesc: { fontSize: 13, lineHeight: 18, marginTop: 2 },
  mealPlanViewAll: { marginTop: 10, alignItems: 'center' },
  mealPlanViewAllText: { fontSize: 13, fontWeight: '700' },

  // Calendar
  calCard: { marginHorizontal: 16, marginBottom: 12, borderRadius: radius.xl, padding: 14 },
  calWeekRow: { flexDirection: 'row', marginBottom: 6 },
  calWeekDay: { flex: 1, textAlign: 'center', fontSize: 11, fontWeight: '700' },
  calGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  calCell: { width: `${100 / 7}%`, alignItems: 'center', paddingVertical: 4, borderRadius: 8 },
  calCellToday: { backgroundColor: 'rgba(14,165,233,0.1)' },
  calDayNum: { fontSize: 13, fontWeight: '600' },
  calDayNumToday: { fontWeight: '900' },
  calDots: { flexDirection: 'row', gap: 2, marginTop: 2 },
  calDot: { width: 5, height: 5, borderRadius: 3 },
  calHint: { fontSize: 11, textAlign: 'center', marginTop: 10 },

  // Table search
  tableSearchRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8, borderWidth: 1.5, borderRadius: radius.md, paddingHorizontal: 10, paddingVertical: 7 },
  tableSearchInput: { flex: 1, fontSize: 13, padding: 0 },

  // Daily nutrition summary
  dailySummaryCard: { marginHorizontal: 16, marginBottom: 10, borderRadius: radius.xl, padding: 14 },
  dailySummaryTitle: { fontSize: 13, fontWeight: '700', marginBottom: 10 },
  dailySummaryRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  dailySummaryItem: { borderRadius: radius.md, paddingHorizontal: 10, paddingVertical: 8, alignItems: 'center', minWidth: 56 },
  dailySummaryVal: { fontSize: 15, fontWeight: '800' },
  dailySummaryLbl: { fontSize: 10, fontWeight: '600', marginTop: 2 },
  dailySummaryBar: { width: 44, height: 4, borderRadius: 2, marginTop: 4, overflow: 'hidden' },
  dailySummaryBarFill: { height: 4, borderRadius: 2 },
  dailySummaryPct: { fontSize: 10, fontWeight: '700', marginTop: 2 },

  // Manual nutrition entry
  manualNutriToggle: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderRadius: radius.full, paddingHorizontal: 12, paddingVertical: 6, alignSelf: 'flex-start', marginBottom: 8 },
  manualNutriToggleText: { fontSize: 12, fontWeight: '700' },
  manualNutriCard: { borderWidth: 1.5, borderRadius: radius.lg, padding: 12, marginBottom: 10 },
  manualNutriTitle: { fontSize: 12, fontWeight: '700', marginBottom: 10 },
  manualNutriRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 },
  manualNutriField: { minWidth: 100, flex: 1 },
  manualNutriLabel: { fontSize: 11, fontWeight: '700', marginBottom: 4 },
  manualNutriInput: { borderWidth: 1.5, borderRadius: radius.md, paddingHorizontal: 10, paddingVertical: 7, fontSize: 14 },
  manualNutriSave: { borderRadius: radius.md, paddingVertical: 10, alignItems: 'center' },
  manualNutriSaveText: { fontSize: 13, fontWeight: '700', color: '#fff' },

  // Comments modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modalSheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '70%', ...shadows.card },
  modalHandle: { width: 40, height: 4, borderRadius: 2, alignSelf: 'center', marginTop: 12, marginBottom: 4 },
  modalHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  modalHeaderEmoji: { fontSize: 24 },
  modalTitle: { fontSize: 15, fontWeight: '800' },
  modalSub: { fontSize: 12, marginTop: 1 },
  modalClose: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center' },
  modalBody: { paddingHorizontal: 20, paddingTop: 12 },
  modalEmpty: { alignItems: 'center', paddingVertical: 32, gap: 8 },
  modalEmptyText: { fontSize: 14 },
  modalComment: { flexDirection: 'row', gap: 10, backgroundColor: '#F0FDFA', borderRadius: 12, padding: 12, marginBottom: 8 },
  modalCommentIcon: { width: 32, height: 32, borderRadius: 10, backgroundColor: '#CCFBF1', alignItems: 'center', justifyContent: 'center' },
  modalCommentText: { fontSize: 13, color: '#134E4A', lineHeight: 18, marginBottom: 3 },
  modalCommentTime: { fontSize: 11, color: '#5EEAD4' },
});
