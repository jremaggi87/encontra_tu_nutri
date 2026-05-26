import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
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
import { apiRequest } from '../services/api';
import { colors, getThemeColors, radius } from '../theme';
import { showToast } from '../services/feedback';
import { exportSectionsToPdf } from '../utils/pdfExport';
import { useAppTheme } from '../components/theme/AppThemeProvider';
import AppCard from '../components/ui/AppCard';
import { SkeletonCard } from '../components/ui/Skeleton';

// ─── Constants ────────────────────────────────────────────────────────────────

const MEAL_TYPES = [
  { key: 'desayuno', label: 'Desayuno', icon: '☀️' },
  { key: 'almuerzo', label: 'Almuerzo', icon: '🍽️' },
  { key: 'merienda', label: 'Merienda', icon: '🫖' },
  { key: 'colacion', label: 'Colación', icon: '🥜' },
  { key: 'cena', label: 'Cena', icon: '🌙' },
  { key: 'snack', label: 'Snack', icon: '🍎' },
];

const INTENSITIES = [
  { key: 'leve', label: 'Leve', color: '#22C55E' },
  { key: 'moderada', label: 'Moderada', color: '#F59E0B' },
  { key: 'intensa', label: 'Intensa', color: '#EF4444' },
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
  { key: 'medication', label: 'Medicamento', emoji: '💊' },
];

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

function formatTime(isoString) {
  try { return new Date(isoString).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' }); }
  catch { return ''; }
}

function getDisplayTime(entry) {
  if (entry.entry_time) return entry.entry_time.substring(0, 5);
  return formatTime(entry.created_at);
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

export default function PatientFoodLogScreen({ user, route, navigation }) {
  const { resolvedTheme, isDark } = useAppTheme();
  const themeColors = getThemeColors(resolvedTheme);

  const patient = route?.params?.patient;

  const [entries, setEntries] = useState([]);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [calendarMonth, setCalendarMonth] = useState(new Date());
  const [viewMode, setViewMode] = useState('list'); // 'list' | 'table' | 'calendar'
  const [isLoading, setIsLoading] = useState(false);
  const [filter, setFilter] = useState('all');
  const [goal, setGoal] = useState(null);

  // Comments
  const [comments, setComments] = useState([]);
  const [commentingOn, setCommentingOn] = useState(null);
  const [commentText, setCommentText] = useState('');
  const [isSavingComment, setIsSavingComment] = useState(false);

  const loadData = useCallback(async () => {
    if (!patient?.id) return;
    setIsLoading(true);
    try {
      const [commentsData, goalData] = await Promise.all([
        apiRequest(`/patients/${patient.id}/log-comments`).catch(() => ({ comments: [] })),
        apiRequest(`/patients/${patient.id}/nutrition-goals`).catch(() => ({ goal: null })),
      ]);
      setComments(commentsData.comments || []);
      setGoal(goalData.goal || null);

      if (viewMode === 'list') {
        const logData = await apiRequest(`/patients/${patient.id}/log?date=${toDateString(selectedDate)}`);
        setEntries(logData.entries || []);
      } else if (viewMode === 'table') {
        const logData = await apiRequest(`/patients/${patient.id}/log`);
        setEntries(logData.entries || []);
      } else if (viewMode === 'calendar') {
        const year = calendarMonth.getFullYear();
        const month = calendarMonth.getMonth();
        const from = `${year}-${String(month + 1).padStart(2, '0')}-01`;
        const lastDay = new Date(year, month + 1, 0).getDate();
        const to = `${year}-${String(month + 1).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
        const logData = await apiRequest(`/patients/${patient.id}/log?from=${from}&to=${to}`);
        setEntries(logData.entries || []);
      }
    } catch (error) {
      showToast({ type: 'error', title: 'No se pudo cargar el registro', message: error?.message });
    } finally {
      setIsLoading(false);
    }
  }, [patient?.id, selectedDate, viewMode, calendarMonth]);

  useFocusEffect(useCallback(() => { loadData(); }, [loadData]));

  const goToPrevDay = () => { const d = new Date(selectedDate); d.setDate(d.getDate() - 1); setSelectedDate(d); setCommentingOn(null); setCommentText(''); };
  const goToNextDay = () => { const d = new Date(selectedDate); d.setDate(d.getDate() + 1); setSelectedDate(d); setCommentingOn(null); setCommentText(''); };
  const goToToday = () => { setSelectedDate(new Date()); setCommentingOn(null); setCommentText(''); };
  const goToPrevMonth = () => { const d = new Date(calendarMonth); d.setMonth(d.getMonth() - 1); setCalendarMonth(d); };
  const goToNextMonth = () => { const d = new Date(calendarMonth); d.setMonth(d.getMonth() + 1); setCalendarMonth(d); };

  // ─── Comment helpers ───────────────────────────────────────────────────────

  const getEntryComments = (entryId) => comments.filter((c) => c.entry_id === entryId);
  const getDayComments = (dateStr) => comments.filter((c) => c.comment_type === 'day' && c.entry_date === dateStr && !c.entry_id);
  const getGeneralComments = () => comments.filter((c) => c.comment_type === 'general');

  const submitComment = async () => {
    if (!commentText.trim() || !commentingOn) return;
    setIsSavingComment(true);
    try {
      const data = await apiRequest(`/patients/${patient.id}/log-comments`, {
        method: 'POST',
        body: JSON.stringify({ content: commentText.trim(), comment_type: commentingOn.type, entry_id: commentingOn.entryId || null, entry_date: commentingOn.date || null }),
      });
      setComments((prev) => [...prev, data.comment]);
      setCommentingOn(null);
      setCommentText('');
      showToast({ type: 'success', title: 'Comentario guardado' });
    } catch (e) {
      showToast({ type: 'error', title: 'No se pudo guardar', message: e?.message });
    } finally {
      setIsSavingComment(false);
    }
  };

  const doDeleteComment = useCallback(async (commentId) => {
    try {
      await apiRequest(`/patients/${patient.id}/log-comments/${commentId}`, { method: 'DELETE' });
      setComments((prev) => prev.filter((c) => c.id !== commentId));
    } catch (e) {
      showToast({ type: 'error', title: 'No se pudo eliminar', message: e?.message });
    }
  }, [patient?.id]);

  const deleteComment = useCallback((commentId) => {
    if (Platform.OS === 'web') {
      if (window.confirm('¿Eliminar este comentario?')) doDeleteComment(commentId);
    } else {
      Alert.alert('Eliminar', '¿Eliminar este comentario?', [{ text: 'Cancelar', style: 'cancel' }, { text: 'Eliminar', style: 'destructive', onPress: () => doDeleteComment(commentId) }]);
    }
  }, [doDeleteComment]);

  if (!patient) {
    return (
      <SafeAreaView style={[styles.root, { backgroundColor: themeColors.background }]}>
        <View style={styles.errorWrap}>
          <Ionicons name="alert-circle-outline" size={48} color={themeColors.gray} />
          <Text style={[styles.errorText, { color: themeColors.gray }]}>Paciente no encontrado</Text>
        </View>
      </SafeAreaView>
    );
  }

  const isToday = toDateString(selectedDate) === toDateString(new Date());
  const dateStr = toDateString(selectedDate);
  const dayComments = getDayComments(dateStr);
  const generalComments = getGeneralComments();
  const filteredEntries = filter === 'all' ? entries : entries.filter((e) => e.entry_type === filter);

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: themeColors.background }]}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">

        {/* Header */}
        <LinearGradient colors={themeColors.gradients.purple} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.header}>
          <View style={styles.hCircle} />
          <View style={styles.headerInner}>
            <View style={styles.headerIconWrap}>
              <Ionicons name="journal-outline" size={26} color="#fff" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.headerTitle} numberOfLines={1}>Registro de {patient.name}</Text>
              <Text style={styles.headerSub}>Comida · Actividad · Agua · Medicamento</Text>
            </View>
            {/* View mode toggle */}
            <View style={styles.viewToggle}>
              {[
                { mode: 'list', icon: 'list-outline' },
                { mode: 'table', icon: 'grid-outline' },
                { mode: 'calendar', icon: 'calendar-outline' },
              ].map(({ mode, icon }) => (
                <Pressable
                  key={mode}
                  style={[styles.viewToggleBtn, viewMode === mode && styles.viewToggleBtnActive]}
                  onPress={() => { setViewMode(mode); setCommentingOn(null); setCommentText(''); }}
                >
                  <Ionicons name={icon} size={17} color={viewMode === mode ? '#fff' : 'rgba(255,255,255,0.65)'} />
                </Pressable>
              ))}
            </View>
          </View>
        </LinearGradient>

        {/* Filter bar */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
          {FILTERS.map((f) => (
            <Pressable
              key={f.key}
              style={[styles.filterChip, filter === f.key ? { backgroundColor: themeColors.primary, borderColor: themeColors.primary } : { backgroundColor: themeColors.white, borderColor: themeColors.border }]}
              onPress={() => setFilter(f.key)}
            >
              <Text style={styles.filterEmoji}>{f.emoji}</Text>
              <Text style={[styles.filterLabel, { color: filter === f.key ? '#fff' : themeColors.darkMid }]}>{f.label}</Text>
            </Pressable>
          ))}
        </ScrollView>

        {/* Quick-access shortcuts for patient data */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.shortcutsRow}>
          {[
            { screen: 'Stats', label: 'Estadísticas', icon: 'bar-chart-outline', params: { patientId: patient?.id, patientName: patient?.name } },
            { screen: 'WeightLog', label: 'Peso', icon: 'scale-outline', params: { patientId: patient?.id, patientName: patient?.name } },
            { screen: 'MealPlan', label: 'Plan', icon: 'restaurant-outline', params: { patientId: patient?.id, patientName: patient?.name, nutritionistId: user?.id } },
          ].map((s) => (
            <Pressable
              key={s.screen}
              style={[styles.shortcutChip, { backgroundColor: themeColors.white, borderColor: themeColors.border }]}
              onPress={() => navigation.navigate(s.screen, s.params)}
            >
              <Ionicons name={s.icon} size={14} color={themeColors.primary} />
              <Text style={[styles.shortcutLabel, { color: themeColors.darkMid }]}>{s.label}</Text>
            </Pressable>
          ))}
        </ScrollView>

        {/* Date/month navigator — hidden in table mode */}
        {viewMode !== 'table' && (
          <AppCard style={[styles.dateCard, { backgroundColor: themeColors.white, borderColor: themeColors.border, borderWidth: isDark ? 1 : 0 }]}>
            <View style={styles.dateRow}>
              <Pressable style={[styles.dateArrow, { backgroundColor: themeColors.background }]} onPress={viewMode === 'calendar' ? goToPrevMonth : goToPrevDay}>
                <Ionicons name="chevron-back" size={20} color={themeColors.primary} />
              </Pressable>
              <Pressable style={styles.dateLabelWrap} onPress={viewMode === 'calendar' ? undefined : goToToday}>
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
                {viewMode === 'list' && !isToday && (
                  <Pressable style={[styles.todayChip, { backgroundColor: themeColors.primaryLight }]} onPress={goToToday}>
                    <Text style={[styles.todayChipText, { color: themeColors.primary }]}>Hoy</Text>
                  </Pressable>
                )}
                <Pressable style={[styles.dateArrow, { backgroundColor: themeColors.background }]} onPress={viewMode === 'calendar' ? goToNextMonth : goToNextDay}>
                  <Ionicons name="chevron-forward" size={20} color={themeColors.primary} />
                </Pressable>
              </View>
            </View>
          </AppCard>
        )}

        {/* Read-only banner */}
        <View style={[styles.readOnlyBanner, { backgroundColor: themeColors.primaryLight }]}>
          <Ionicons name="eye-outline" size={14} color={themeColors.primary} />
          <Text style={[styles.readOnlyText, { color: themeColors.primary }]}>Vista del paciente · Podés dejar comentarios</Text>
        </View>

        {/* ── LIST VIEW ── */}
        {viewMode === 'list' && (
          <>
            {!isLoading && filteredEntries.length > 0 && (
              <Pressable
                style={[styles.exportBtnRow, { backgroundColor: themeColors.primaryLight, borderColor: themeColors.primary }]}
                onPress={() => exportSectionsToPdf({
                  fileName: `registro-${patient.name.toLowerCase().replaceAll(/\s+/g, '-')}-${dateStr}`,
                  title: `Registro de ${patient.name} — ${selectedDate.toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' })}`,
                  sections: buildPdfSections(filteredEntries),
                })}
              >
                <Ionicons name="download-outline" size={14} color={themeColors.primary} />
                <Text style={[styles.exportBtnText, { color: themeColors.primary }]}>Exportar PDF</Text>
              </Pressable>
            )}
            {/* Day-level comment section */}
            {!isLoading && (
              <View style={[styles.daySectionWrap, { borderColor: themeColors.border }]}>
                <Text style={[styles.daySectionTitle, { color: themeColors.darkMid }]}>Comentario del día</Text>
                {dayComments.map((c) => (
                  <CommentBubble key={c.id} comment={c} themeColors={themeColors} onDelete={() => deleteComment(c.id)} />
                ))}
                {commentingOn?.type === 'day' && !commentingOn?.entryId ? (
                  <CommentForm value={commentText} onChange={setCommentText} onSubmit={submitComment} onCancel={() => { setCommentingOn(null); setCommentText(''); }} isSaving={isSavingComment} themeColors={themeColors} />
                ) : (
                  <Pressable style={[styles.commentBtn, { borderColor: themeColors.primary, backgroundColor: themeColors.primaryLight }]} onPress={() => { setCommentText(''); setCommentingOn({ type: 'day', date: dateStr }); }}>
                    <Ionicons name="chatbubble-outline" size={14} color={themeColors.primary} />
                    <Text style={[styles.commentBtnText, { color: themeColors.primary }]}>Comentar este día</Text>
                  </Pressable>
                )}
              </View>
            )}

            {/* Daily nutrition summary */}
            {!isLoading && (filter === 'all' || filter === 'food') && (
              <DailyNutritionSummary entries={filteredEntries} themeColors={themeColors} isDark={isDark} />
            )}

            {/* Nutrition goals */}
            {!isLoading && (
              <NutritionGoalsSection
                goal={goal}
                patientId={patient?.id}
                nutriId={user?.id}
                themeColors={themeColors}
                isDark={isDark}
                onGoalSaved={setGoal}
              />
            )}

            {/* Entries */}
            {isLoading ? (
              <>
                <SkeletonCard style={{ marginHorizontal: 16, marginBottom: 10 }} />
                <SkeletonCard style={{ marginHorizontal: 16, marginBottom: 10 }} />
              </>
            ) : filteredEntries.length === 0 ? (
              <AppCard style={[styles.emptyCard, { backgroundColor: themeColors.white, borderColor: themeColors.border, borderWidth: isDark ? 1 : 0 }]}>
                <Text style={styles.emptyEmoji}>{filter === 'food' ? '🥗' : filter === 'activity' ? '🏃' : filter === 'water' ? '💧' : '📋'}</Text>
                <Text style={[styles.emptyTitle, { color: themeColors.dark }]}>Sin registros</Text>
                <Text style={[styles.emptyDesc, { color: themeColors.gray }]}>No hay entradas para este día.</Text>
              </AppCard>
            ) : (
              filteredEntries.map((entry) => (
                <EntryWithComments
                  key={entry.id}
                  entry={entry}
                  themeColors={themeColors}
                  isDark={isDark}
                  entryComments={getEntryComments(entry.id)}
                  isCommenting={commentingOn?.type === 'entry' && commentingOn?.entryId === entry.id}
                  commentText={commentText}
                  isSavingComment={isSavingComment}
                  onCommentChange={setCommentText}
                  onCommentSubmit={submitComment}
                  onCommentCancel={() => { setCommentingOn(null); setCommentText(''); }}
                  onStartComment={() => { setCommentText(''); setCommentingOn({ type: 'entry', entryId: entry.id, date: entry.entry_date }); }}
                  onDeleteComment={deleteComment}
                />
              ))
            )}

            {/* General comments */}
            {!isLoading && (
              <AppCard style={[styles.generalSection, { backgroundColor: themeColors.white, borderColor: themeColors.border, borderWidth: isDark ? 1 : 0 }]}>
                <View style={styles.generalSectionHeader}>
                  <Ionicons name="document-text-outline" size={16} color={themeColors.darkMid} />
                  <Text style={[styles.generalSectionTitle, { color: themeColors.darkMid }]}>Comentarios generales</Text>
                </View>
                <Text style={[styles.generalSectionDesc, { color: themeColors.gray }]}>Observaciones sobre el registro general del paciente</Text>
                {generalComments.map((c) => (
                  <CommentBubble key={c.id} comment={c} themeColors={themeColors} onDelete={() => deleteComment(c.id)} />
                ))}
                {commentingOn?.type === 'general' ? (
                  <CommentForm value={commentText} onChange={setCommentText} onSubmit={submitComment} onCancel={() => { setCommentingOn(null); setCommentText(''); }} isSaving={isSavingComment} themeColors={themeColors} />
                ) : (
                  <Pressable style={[styles.commentBtn, { borderColor: themeColors.primary, backgroundColor: themeColors.primaryLight }]} onPress={() => { setCommentText(''); setCommentingOn({ type: 'general' }); }}>
                    <Ionicons name="chatbubble-outline" size={14} color={themeColors.primary} />
                    <Text style={[styles.commentBtnText, { color: themeColors.primary }]}>Agregar comentario general</Text>
                  </Pressable>
                )}
              </AppCard>
            )}
          </>
        )}

        {/* ── TABLE VIEW ── */}
        {viewMode === 'table' && (
          <NutriTableView
            entries={filter === 'all' ? entries : entries.filter((e) => e.entry_type === filter)}
            isLoading={isLoading}
            comments={comments}
            themeColors={themeColors}
            isDark={isDark}
            patientName={patient.name}
          />
        )}

        {/* ── CALENDAR VIEW ── */}
        {viewMode === 'calendar' && (
          <NutriCalendarView
            calendarMonth={calendarMonth}
            entries={entries}
            filter={filter}
            themeColors={themeColors}
            isDark={isDark}
            onDayPress={(d) => { setSelectedDate(d); setViewMode('list'); setCommentingOn(null); setCommentText(''); }}
          />
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── Table & Calendar views ───────────────────────────────────────────────────

const TABLE_PAGE_SIZE = 50;

function fmtDate(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function NutriTableView({ entries, isLoading, comments, themeColors, isDark, patientName }) {
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [searchText, setSearchText] = useState('');
  const [sortCol, setSortCol] = useState('date');
  const [sortDir, setSortDir] = useState('desc');
  const [page, setPage] = useState(1);

  const toggleSort = (col) => {
    if (sortCol === col) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else { setSortCol(col); setSortDir('asc'); }
    setPage(1);
  };

  const applyPreset = (preset) => {
    const today = new Date();
    if (preset === 'week') { const f = new Date(today); f.setDate(f.getDate() - 6); setDateFrom(fmtDate(f)); setDateTo(fmtDate(today)); }
    else if (preset === 'month') { const f = new Date(today); f.setDate(f.getDate() - 29); setDateFrom(fmtDate(f)); setDateTo(fmtDate(today)); }
    else { setDateFrom(''); setDateTo(''); }
    setPage(1);
  };

  const sortIcon = (col) => sortCol === col ? (sortDir === 'asc' ? ' ↑' : ' ↓') : '';

  const filtered = useMemo(() => {
    let arr = [...entries];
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
  }, [entries, dateFrom, dateTo, searchText, sortCol, sortDir]);

  const paginated = filtered.slice(0, page * TABLE_PAGE_SIZE);
  const hasMore = paginated.length < filtered.length;
  const getCommentCount = (entryId) => comments.filter((c) => c.entry_id === entryId).length;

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
        <View style={[styles.nutriTableEmpty, { backgroundColor: themeColors.white, borderColor: themeColors.border, borderWidth: isDark ? 1 : 0 }]}>
          <Text style={styles.emptyEmoji}>📋</Text>
          <Text style={[styles.emptyTitle, { color: themeColors.dark }]}>Sin registros</Text>
        </View>
      ) : (
        <>
          <Pressable
            style={[styles.exportBtnRow, { backgroundColor: themeColors.primaryLight, borderColor: themeColors.primary }]}
            onPress={() => exportSectionsToPdf({
              fileName: `registro-completo-${(patientName || 'paciente').toLowerCase().replaceAll(/\s+/g, '-')}`,
              title: `Registro completo de ${patientName || 'Paciente'}`,
              sections: buildPdfSections(filtered),
            })}
          >
            <Ionicons name="download-outline" size={14} color={themeColors.primary} />
            <Text style={[styles.exportBtnText, { color: themeColors.primary }]}>Exportar PDF</Text>
          </Pressable>
          <View style={[styles.nutriTable, { backgroundColor: themeColors.white, borderColor: themeColors.border, borderWidth: isDark ? 1 : 0 }]}>
            {/* Sortable header */}
            <View style={[styles.nutriTableRow, { backgroundColor: themeColors.primary }]}>
              <Pressable style={[styles.nutriTableCell, styles.ntColDate]} onPress={() => toggleSort('date')}>
                <Text style={styles.nutriTableHeader}>Fecha{sortIcon('date')}</Text>
              </Pressable>
              <Pressable style={[styles.nutriTableCell, styles.ntColType]} onPress={() => toggleSort('type')}>
                <Text style={styles.nutriTableHeader}>Tipo{sortIcon('type')}</Text>
              </Pressable>
              <Text style={[styles.nutriTableCell, styles.ntColDetail, styles.nutriTableHeader]}>Detalle</Text>
              <Pressable style={[styles.nutriTableCell, styles.ntColTime]} onPress={() => toggleSort('time')}>
                <Text style={styles.nutriTableHeader}>Hora{sortIcon('time')}</Text>
              </Pressable>
              <Text style={[styles.nutriTableCell, styles.ntColComment, styles.nutriTableHeader, { textAlign: 'center' }]}>💬</Text>
            </View>
            {paginated.map((entry, idx) => {
              const cfg = ENTRY_TYPE_CONFIG[entry.entry_type] || ENTRY_TYPE_CONFIG.food;
              const cc = getCommentCount(entry.id);
              const bg = idx % 2 === 0 ? themeColors.white : (isDark ? '#1a1a1a' : '#F9FAFB');
              return (
                <View key={entry.id} style={[styles.nutriTableRow, { backgroundColor: bg }]}>
                  <Text style={[styles.nutriTableCell, styles.ntColDate, { color: themeColors.dark }]}>
                    {new Date(entry.entry_date + 'T12:00:00').toLocaleDateString('es-AR', { day: 'numeric', month: 'short' })}
                  </Text>
                  <Text style={[styles.nutriTableCell, styles.ntColType, { color: cfg.color }]}>{cfg.emoji} {cfg.label}</Text>
                  <Text style={[styles.nutriTableCell, styles.ntColDetail, { color: themeColors.dark }]} numberOfLines={2}>
                    {getEntryTitle(entry)}{getEntrySubtitle(entry) ? ` · ${getEntrySubtitle(entry)}` : ''}{entry.entry_type === 'food' && entry.calories != null ? `\n${Math.round(entry.calories)} kcal` : ''}
                  </Text>
                  <Text style={[styles.nutriTableCell, styles.ntColTime, { color: themeColors.gray }]}>{getDisplayTime(entry)}</Text>
                  <View style={[styles.nutriTableCell, styles.ntColComment, { alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 3 }]}>
                    <Ionicons name={cc > 0 ? 'chatbubble' : 'chatbubble-outline'} size={14} color={cc > 0 ? '#0D9488' : themeColors.grayMid} />
                    {cc > 0 && <Text style={{ fontSize: 11, fontWeight: '700', color: '#0D9488' }}>{cc}</Text>}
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

function NutriCalendarView({ calendarMonth, entries, filter, themeColors, isDark, onDayPress }) {
  const year = calendarMonth.getFullYear();
  const month = calendarMonth.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const todayStr = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}-${String(new Date().getDate()).padStart(2, '0')}`;

  const filtered = filter === 'all' ? entries : entries.filter((e) => e.entry_type === filter);
  const byDay = {};
  filtered.forEach((e) => {
    if (!byDay[e.entry_date]) byDay[e.entry_date] = new Set();
    byDay[e.entry_date].add(e.entry_type);
  });

  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const weeks = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));

  return (
    <AppCard style={[styles.calCard, { backgroundColor: themeColors.white, borderColor: themeColors.border, borderWidth: isDark ? 1 : 0 }]}>
      <View style={styles.calWeekRow}>
        {['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'].map((d) => (
          <Text key={d} style={[styles.calWeekDay, { color: themeColors.gray }]}>{d}</Text>
        ))}
      </View>
      {weeks.map((week, wi) => (
        <View key={wi} style={styles.calWeekRow}>
          {[...Array(7)].map((_, di) => {
            const day = week[di];
            if (!day) return <View key={di} style={styles.calCell} />;
            const ds = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const types = byDay[ds] ? [...byDay[ds]] : [];
            const isToday = ds === todayStr;
            return (
              <Pressable key={di} style={styles.calCell} onPress={() => onDayPress(new Date(year, month, day))}>
                <Text style={[styles.calDayNum, { color: isToday ? themeColors.primary : themeColors.dark, fontWeight: isToday ? '900' : '500' }]}>{day}</Text>
                {types.length > 0 && (
                  <View style={styles.calDots}>
                    {types.slice(0, 4).map((t) => (
                      <View key={t} style={[styles.calDot, { backgroundColor: ENTRY_TYPE_CONFIG[t]?.color || '#999' }]} />
                    ))}
                  </View>
                )}
              </Pressable>
            );
          })}
        </View>
      ))}
    </AppCard>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function NutritionBadges({ entry, themeColors }) {
  const hasAny = entry.calories != null || entry.protein_g != null || entry.carbs_g != null || entry.fat_g != null || entry.fiber_g != null;
  if (!hasAny) return null;
  const badges = [
    entry.calories != null && { label: 'Kcal', value: Math.round(entry.calories), color: '#F59E0B', bg: '#FEF3C7' },
    entry.protein_g != null && { label: 'P', value: `${entry.protein_g.toFixed(1)}g`, color: '#3B82F6', bg: '#DBEAFE' },
    entry.carbs_g != null && { label: 'HC', value: `${entry.carbs_g.toFixed(1)}g`, color: '#10B981', bg: '#D1FAE5' },
    entry.fat_g != null && { label: 'G', value: `${entry.fat_g.toFixed(1)}g`, color: '#8B5CF6', bg: '#EDE9FE' },
    entry.fiber_g != null && { label: 'Fib', value: `${entry.fiber_g.toFixed(1)}g`, color: '#6B7280', bg: '#F3F4F6' },
  ].filter(Boolean);
  return (
    <View style={styles.nutritionBadgesRow}>
      {badges.map((b) => (
        <View key={b.label} style={[styles.nutritionBadge, { backgroundColor: b.bg }]}>
          <Text style={[styles.nutritionBadgeLabel, { color: b.color }]}>{b.label}</Text>
          <Text style={[styles.nutritionBadgeValue, { color: b.color }]}>{b.value}</Text>
        </View>
      ))}
      {entry.serving_size ? (
        <Text style={[styles.nutritionServing, { color: themeColors.grayMid }]}>{entry.serving_size}</Text>
      ) : null}
    </View>
  );
}

function DailyNutritionSummary({ entries, themeColors, isDark }) {
  const foodEntries = entries.filter((e) => e.entry_type === 'food');
  const totalCal = foodEntries.reduce((s, e) => s + (e.calories || 0), 0);
  const totalProt = foodEntries.reduce((s, e) => s + (e.protein_g || 0), 0);
  const totalCarbs = foodEntries.reduce((s, e) => s + (e.carbs_g || 0), 0);
  const totalFat = foodEntries.reduce((s, e) => s + (e.fat_g || 0), 0);
  const totalFiber = foodEntries.reduce((s, e) => s + (e.fiber_g || 0), 0);
  if (totalCal === 0 && totalProt === 0 && totalCarbs === 0 && totalFat === 0) return null;
  return (
    <View style={[styles.dailySummaryCard, { backgroundColor: themeColors.white, borderColor: themeColors.border, borderWidth: isDark ? 1 : 0 }]}>
      <Text style={[styles.dailySummaryTitle, { color: themeColors.dark }]}>Resumen nutricional del día</Text>
      <View style={styles.dailySummaryRow}>
        {totalCal > 0 && (
          <View style={[styles.dailySummaryItem, { backgroundColor: '#FEF3C7' }]}>
            <Text style={[styles.dailySummaryVal, { color: '#F59E0B' }]}>{Math.round(totalCal)}</Text>
            <Text style={[styles.dailySummaryLbl, { color: '#D97706' }]}>kcal</Text>
          </View>
        )}
        {totalProt > 0 && (
          <View style={[styles.dailySummaryItem, { backgroundColor: '#DBEAFE' }]}>
            <Text style={[styles.dailySummaryVal, { color: '#3B82F6' }]}>{totalProt.toFixed(1)}g</Text>
            <Text style={[styles.dailySummaryLbl, { color: '#2563EB' }]}>proteína</Text>
          </View>
        )}
        {totalCarbs > 0 && (
          <View style={[styles.dailySummaryItem, { backgroundColor: '#D1FAE5' }]}>
            <Text style={[styles.dailySummaryVal, { color: '#10B981' }]}>{totalCarbs.toFixed(1)}g</Text>
            <Text style={[styles.dailySummaryLbl, { color: '#059669' }]}>hidr. carbono</Text>
          </View>
        )}
        {totalFat > 0 && (
          <View style={[styles.dailySummaryItem, { backgroundColor: '#EDE9FE' }]}>
            <Text style={[styles.dailySummaryVal, { color: '#8B5CF6' }]}>{totalFat.toFixed(1)}g</Text>
            <Text style={[styles.dailySummaryLbl, { color: '#7C3AED' }]}>grasas</Text>
          </View>
        )}
        {totalFiber > 0 && (
          <View style={[styles.dailySummaryItem, { backgroundColor: '#F3F4F6' }]}>
            <Text style={[styles.dailySummaryVal, { color: '#6B7280' }]}>{totalFiber.toFixed(1)}g</Text>
            <Text style={[styles.dailySummaryLbl, { color: '#4B5563' }]}>fibra</Text>
          </View>
        )}
      </View>
    </View>
  );
}

function NutritionGoalsSection({ goal, patientId, nutriId, themeColors, isDark, onGoalSaved }) {
  const [expanded, setExpanded] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [form, setForm] = useState({ calories_goal: '', protein_g_goal: '', carbs_g_goal: '', fat_g_goal: '', fiber_g_goal: '', notes: '' });

  useEffect(() => {
    if (goal) {
      setForm({
        calories_goal: goal.calories_goal != null ? String(goal.calories_goal) : '',
        protein_g_goal: goal.protein_g_goal != null ? String(goal.protein_g_goal) : '',
        carbs_g_goal: goal.carbs_g_goal != null ? String(goal.carbs_g_goal) : '',
        fat_g_goal: goal.fat_g_goal != null ? String(goal.fat_g_goal) : '',
        fiber_g_goal: goal.fiber_g_goal != null ? String(goal.fiber_g_goal) : '',
        notes: goal.notes || '',
      });
    }
  }, [goal]);

  const saveGoal = async () => {
    setIsSaving(true);
    try {
      const body = {
        calories_goal: form.calories_goal ? parseFloat(form.calories_goal) : null,
        protein_g_goal: form.protein_g_goal ? parseFloat(form.protein_g_goal) : null,
        carbs_g_goal: form.carbs_g_goal ? parseFloat(form.carbs_g_goal) : null,
        fat_g_goal: form.fat_g_goal ? parseFloat(form.fat_g_goal) : null,
        fiber_g_goal: form.fiber_g_goal ? parseFloat(form.fiber_g_goal) : null,
        notes: form.notes.trim() || null,
        nutritionist_id: nutriId,
      };
      const data = await apiRequest(`/patients/${patientId}/nutrition-goals`, { method: 'POST', body: JSON.stringify(body) });
      onGoalSaved(data.goal);
      showToast({ type: 'success', title: 'Metas guardadas' });
      setExpanded(false);
    } catch (e) {
      showToast({ type: 'error', title: 'No se pudo guardar', message: e?.message });
    } finally {
      setIsSaving(false);
    }
  };

  const GOAL_FIELDS = [
    { key: 'calories_goal', label: 'Calorías (kcal)', color: '#F59E0B' },
    { key: 'protein_g_goal', label: 'Proteínas (g)', color: '#3B82F6' },
    { key: 'carbs_g_goal', label: 'Hidratos de carbono (g)', color: '#10B981' },
    { key: 'fat_g_goal', label: 'Grasas (g)', color: '#8B5CF6' },
    { key: 'fiber_g_goal', label: 'Fibra (g)', color: '#6B7280' },
  ];

  return (
    <AppCard style={[styles.goalsCard, { backgroundColor: themeColors.white, borderColor: themeColors.border, borderWidth: isDark ? 1 : 0 }]}>
      <Pressable style={styles.goalsHeader} onPress={() => setExpanded((v) => !v)}>
        <View style={[styles.goalsIconWrap, { backgroundColor: '#FEF3C7' }]}>
          <Text style={{ fontSize: 18 }}>🎯</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.goalsTitle, { color: themeColors.dark }]}>Metas nutricionales</Text>
          {goal ? (
            <Text style={[styles.goalsSub, { color: themeColors.gray }]}>
              {goal.calories_goal != null ? `${Math.round(goal.calories_goal)} kcal/día` : 'Configuradas'}
            </Text>
          ) : (
            <Text style={[styles.goalsSub, { color: themeColors.gray }]}>Sin metas configuradas</Text>
          )}
        </View>
        <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={18} color={themeColors.grayMid} />
      </Pressable>
      {expanded && (
        <View style={styles.goalsForm}>
          <View style={styles.goalsRow}>
            {GOAL_FIELDS.map((f) => (
              <View key={f.key} style={styles.goalsField}>
                <Text style={[styles.goalsFieldLabel, { color: f.color }]}>{f.label}</Text>
                <TextInput
                  style={[styles.goalsFieldInput, { borderColor: themeColors.border, color: themeColors.dark, backgroundColor: themeColors.background }]}
                  placeholder="—"
                  placeholderTextColor={themeColors.grayMid}
                  keyboardType="numeric"
                  value={form[f.key]}
                  onChangeText={(v) => setForm((prev) => ({ ...prev, [f.key]: v }))}
                />
              </View>
            ))}
          </View>
          <TextInput
            style={[styles.goalsNotes, { borderColor: themeColors.border, color: themeColors.dark, backgroundColor: themeColors.background }]}
            placeholder="Notas (opcional)"
            placeholderTextColor={themeColors.grayMid}
            multiline
            value={form.notes}
            onChangeText={(v) => setForm((prev) => ({ ...prev, notes: v }))}
          />
          <Pressable style={[styles.goalsSaveBtn, { opacity: isSaving ? 0.6 : 1 }]} onPress={saveGoal} disabled={isSaving}>
            {isSaving ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Text style={styles.goalsSaveBtnText}>Guardar metas</Text>
            )}
          </Pressable>
        </View>
      )}
    </AppCard>
  );
}

function EntryWithComments({ entry, themeColors, isDark, entryComments, isCommenting, commentText, isSavingComment, onCommentChange, onCommentSubmit, onCommentCancel, onStartComment, onDeleteComment }) {
  const typeConfig = ENTRY_TYPE_CONFIG[entry.entry_type] || ENTRY_TYPE_CONFIG.food;
  const icon = getEntryIcon(entry);
  const title = getEntryTitle(entry);
  const subtitle = getEntrySubtitle(entry);

  return (
    <View>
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
            </View>
            <Text style={[styles.entryTitle, { color: themeColors.dark }]}>{title}</Text>
            {!!subtitle && <Text style={[styles.entryDesc, { color: themeColors.gray }]} numberOfLines={3}>{subtitle}</Text>}
          </View>
        </View>
        {entry.entry_type === 'food' && <NutritionBadges entry={entry} themeColors={themeColors} />}
        {entry.entry_type === 'food' && entry.photo_url ? (
          <Image source={{ uri: entry.photo_url }} style={styles.entryPhoto} resizeMode="cover" />
        ) : null}
      </AppCard>

      <View style={[styles.entryCommentsWrap, { backgroundColor: isDark ? '#0D2420' : '#F0FDFA' }]}>
        {entryComments.map((c) => (
          <CommentBubble key={c.id} comment={c} themeColors={themeColors} onDelete={() => onDeleteComment(c.id)} />
        ))}
        {isCommenting ? (
          <CommentForm value={commentText} onChange={onCommentChange} onSubmit={onCommentSubmit} onCancel={onCommentCancel} isSaving={isSavingComment} themeColors={themeColors} />
        ) : (
          <Pressable style={[styles.commentBtn, { borderColor: themeColors.primary, backgroundColor: themeColors.primaryLight }]} onPress={onStartComment}>
            <Ionicons name="chatbubble-outline" size={14} color={themeColors.primary} />
            <Text style={[styles.commentBtnText, { color: themeColors.primary }]}>Comentar</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

function CommentBubble({ comment, themeColors, onDelete }) {
  return (
    <View style={styles.commentBubble}>
      <View style={styles.commentBubbleContent}>
        <Text style={styles.commentBubbleText}>{comment.content}</Text>
        <Text style={styles.commentBubbleTime}>{formatCommentTime(comment.created_at)}</Text>
      </View>
      <Pressable style={styles.commentDeleteBtn} onPress={onDelete}>
        <Ionicons name="trash-outline" size={14} color="#0F766E" />
      </Pressable>
    </View>
  );
}

function CommentForm({ value, onChange, onSubmit, onCancel, isSaving, themeColors }) {
  return (
    <View style={styles.commentForm}>
      <TextInput
        style={[styles.commentInput, { borderColor: themeColors.border, backgroundColor: themeColors.background, color: themeColors.dark }]}
        placeholder="Escribí tu comentario..."
        placeholderTextColor={themeColors.grayMid || themeColors.gray}
        multiline numberOfLines={3}
        value={value} onChangeText={onChange}
        textAlignVertical="top" autoFocus
      />
      <View style={styles.commentFormActions}>
        <Pressable style={[styles.commentSaveBtn, { backgroundColor: '#0D9488', opacity: isSaving ? 0.6 : 1 }]} onPress={onSubmit} disabled={isSaving}>
          <Text style={styles.commentSaveBtnText}>{isSaving ? 'Guardando...' : 'Guardar'}</Text>
        </Pressable>
        <Pressable style={[styles.commentCancelBtn, { borderColor: themeColors.border }]} onPress={onCancel} disabled={isSaving}>
          <Text style={[styles.commentCancelBtnText, { color: themeColors.darkMid }]}>Cancelar</Text>
        </Pressable>
      </View>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 24 },
  errorWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  errorText: { fontSize: 16, fontWeight: '600' },

  // Header
  header: { paddingTop: 24, paddingBottom: 32, paddingHorizontal: 24, overflow: 'hidden' },
  hCircle: { position: 'absolute', width: 200, height: 200, borderRadius: 100, backgroundColor: 'rgba(255,255,255,0.07)', top: -70, right: -50 },
  headerInner: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  headerIconWrap: { width: 54, height: 54, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  headerTitle: { fontSize: 20, fontWeight: '900', color: '#fff', marginBottom: 2 },
  headerSub: { fontSize: 12, color: 'rgba(255,255,255,0.85)' },

  // Filter row
  filterRow: { paddingHorizontal: 16, paddingVertical: 10, gap: 8 },
  filterChip: { flexDirection: 'row', alignItems: 'center', gap: 5, borderWidth: 1.5, borderRadius: radius.full, paddingHorizontal: 12, paddingVertical: 7 },
  filterEmoji: { fontSize: 13 },
  filterLabel: { fontSize: 13, fontWeight: '700' },

  // Shortcuts row
  shortcutsRow: { paddingHorizontal: 16, paddingBottom: 8, gap: 8 },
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

  // Read-only banner
  readOnlyBanner: { flexDirection: 'row', alignItems: 'center', gap: 6, marginHorizontal: 16, marginBottom: 12, paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.lg },
  readOnlyText: { fontSize: 12, fontWeight: '600' },

  // Day section
  daySectionWrap: { marginHorizontal: 16, marginBottom: 12, borderWidth: 1, borderRadius: radius.xl, padding: 12, borderStyle: 'dashed' },
  daySectionTitle: { fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 },

  // Empty
  emptyCard: { marginHorizontal: 16, marginBottom: 12, borderRadius: radius.xl, padding: 32, alignItems: 'center' },
  emptyEmoji: { fontSize: 48, marginBottom: 12 },
  emptyTitle: { fontSize: 18, fontWeight: '800', marginBottom: 6 },
  emptyDesc: { fontSize: 14, textAlign: 'center', lineHeight: 20 },

  // Daily nutrition summary
  dailySummaryCard: { marginHorizontal: 16, marginBottom: 10, borderRadius: radius.xl, padding: 14 },
  dailySummaryTitle: { fontSize: 13, fontWeight: '700', marginBottom: 10 },
  dailySummaryRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  dailySummaryItem: { borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 8, alignItems: 'center', minWidth: 64 },
  dailySummaryVal: { fontSize: 16, fontWeight: '800' },
  dailySummaryLbl: { fontSize: 10, fontWeight: '600', marginTop: 2 },

  // Nutrition badges (per-entry)
  nutritionBadgesRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingHorizontal: 14, paddingBottom: 10, alignItems: 'center' },
  nutritionBadge: { flexDirection: 'row', alignItems: 'center', gap: 3, borderRadius: radius.full, paddingHorizontal: 8, paddingVertical: 3 },
  nutritionBadgeLabel: { fontSize: 10, fontWeight: '700' },
  nutritionBadgeValue: { fontSize: 10, fontWeight: '600' },
  nutritionServing: { fontSize: 10, fontStyle: 'italic' },

  // Entry card
  entryCard: { marginHorizontal: 16, marginBottom: 0, borderRadius: radius.xl, overflow: 'hidden' },
  entryTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, padding: 14 },
  entryIconWrap: { width: 42, height: 42, borderRadius: 13, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  entryIcon: { fontSize: 22 },
  entryInfo: { flex: 1, minWidth: 0 },
  entryTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  entryTypeBadge: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: radius.full },
  entryTypeBadgeText: { fontSize: 10, fontWeight: '700' },
  entryTitle: { fontSize: 14, fontWeight: '700', marginBottom: 2 },
  entryDesc: { fontSize: 13, lineHeight: 18 },
  entryPhoto: { width: '100%', height: 200 },

  // Entry comments wrapper
  entryCommentsWrap: { marginHorizontal: 16, marginTop: 0, marginBottom: 10, paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.lg, borderWidth: 1, borderColor: '#CCFBF1' },

  // Comment bubble
  commentBubble: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, backgroundColor: '#CCFBF1', borderRadius: radius.md, padding: 10, marginBottom: 6 },
  commentBubbleContent: { flex: 1 },
  commentBubbleText: { fontSize: 13, color: '#134E4A', lineHeight: 18, marginBottom: 3 },
  commentBubbleTime: { fontSize: 11, color: '#5EEAD4' },
  commentDeleteBtn: { padding: 4, borderRadius: 6, flexShrink: 0 },

  // Comment button
  commentBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', borderWidth: 1, borderRadius: radius.full, paddingHorizontal: 12, paddingVertical: 6, marginTop: 4 },
  commentBtnText: { fontSize: 12, fontWeight: '700' },

  // Comment form
  commentForm: { marginTop: 6 },
  commentInput: { borderWidth: 1.5, borderRadius: radius.lg, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, minHeight: 72, marginBottom: 8 },
  commentFormActions: { flexDirection: 'row', gap: 8 },
  commentSaveBtn: { flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: radius.md, paddingVertical: 9 },
  commentSaveBtnText: { fontSize: 13, fontWeight: '700', color: '#fff' },
  commentCancelBtn: { flex: 1, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderRadius: radius.md, paddingVertical: 9 },
  commentCancelBtnText: { fontSize: 13, fontWeight: '700' },

  // General section
  generalSection: { marginHorizontal: 16, marginTop: 12, marginBottom: 8, borderRadius: radius.xl, padding: 14 },
  generalSectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  generalSectionTitle: { fontSize: 13, fontWeight: '800' },
  generalSectionDesc: { fontSize: 12, marginBottom: 10, lineHeight: 16 },

  // PDF export button
  exportBtnRow: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', marginHorizontal: 16, marginBottom: 8, borderWidth: 1, borderRadius: radius.full, paddingHorizontal: 12, paddingVertical: 6 },
  exportBtnText: { fontSize: 12, fontWeight: '700' },

  // View mode toggle (in header)
  viewToggle: { flexDirection: 'row', gap: 4, flexShrink: 0 },
  viewToggleBtn: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.15)' },
  viewToggleBtnActive: { backgroundColor: 'rgba(255,255,255,0.35)' },

  // Table view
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
  nutriTable: { marginHorizontal: 16, marginBottom: 12, borderRadius: radius.xl, overflow: 'hidden' },
  nutriTableEmpty: { marginHorizontal: 16, marginBottom: 12, borderRadius: radius.xl, padding: 32, alignItems: 'center' },
  nutriTableRow: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  nutriTableCell: { paddingHorizontal: 10, paddingVertical: 11, fontSize: 13 },
  nutriTableHeader: { fontSize: 12, fontWeight: '800', color: '#fff' },
  ntColDate: { flex: 1.1 },
  ntColType: { flex: 1.4 },
  ntColDetail: { flex: 3 },
  ntColTime: { flex: 1.4 },
  ntColComment: { flex: 0.7 },

  // Calendar view
  calCard: { marginHorizontal: 16, marginBottom: 12, borderRadius: radius.xl, padding: 14 },
  calWeekRow: { flexDirection: 'row', marginBottom: 4 },
  calWeekDay: { flex: 1, textAlign: 'center', fontSize: 11, fontWeight: '700', paddingVertical: 4 },
  calCell: { flex: 1, alignItems: 'center', paddingVertical: 6, minHeight: 48 },
  calDayNum: { fontSize: 14, marginBottom: 3 },
  calDots: { flexDirection: 'row', flexWrap: 'wrap', gap: 2, justifyContent: 'center' },
  calDot: { width: 5, height: 5, borderRadius: 3 },

  // Table search
  tableSearchRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8, borderWidth: 1.5, borderRadius: radius.md, paddingHorizontal: 10, paddingVertical: 7 },
  tableSearchInput: { flex: 1, fontSize: 13, padding: 0 },

  // Nutrition goals section
  goalsCard: { marginHorizontal: 16, marginBottom: 10, borderRadius: radius.xl, padding: 14 },
  goalsHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  goalsIconWrap: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  goalsTitle: { fontSize: 14, fontWeight: '800' },
  goalsSub: { fontSize: 12, marginTop: 2 },
  goalsForm: { marginTop: 14 },
  goalsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 10 },
  goalsField: { minWidth: 120, flex: 1 },
  goalsFieldLabel: { fontSize: 11, fontWeight: '700', marginBottom: 4 },
  goalsFieldInput: { borderWidth: 1.5, borderRadius: radius.md, paddingHorizontal: 10, paddingVertical: 7, fontSize: 14 },
  goalsNotes: { borderWidth: 1.5, borderRadius: radius.lg, paddingHorizontal: 12, paddingVertical: 10, fontSize: 13, minHeight: 56, marginBottom: 10 },
  goalsSaveBtn: { backgroundColor: '#0D9488', borderRadius: radius.md, paddingVertical: 12, alignItems: 'center', justifyContent: 'center' },
  goalsSaveBtnText: { fontSize: 14, fontWeight: '700', color: '#fff' },
});
