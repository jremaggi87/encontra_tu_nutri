// RemindersScreen.js — Recordatorios programados (push notifications locales)
import { useMemo, useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import * as Notifications from 'expo-notifications';
import { apiRequest } from '../services/api';
import { getThemeColors, radius, shadows, spacing } from '../theme';
import { useAppTheme } from '../components/theme/AppThemeProvider';

// ── constants ────────────────────────────────────────────────────────────────

const ENTRY_TYPES = [
  { key: 'food', label: 'Comida', icon: 'restaurant-outline' },
  { key: 'water', label: 'Agua', icon: 'water-outline' },
  { key: 'medication', label: 'Medicación', icon: 'medkit-outline' },
  { key: 'activity', label: 'Actividad', icon: 'walk-outline' },
  { key: 'custom', label: 'Personalizado', icon: 'notifications-outline' },
];

const DAYS = ['Do', 'Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sa'];
const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];
const WEEKDAYS = [1, 2, 3, 4, 5];

const DEFAULT_LABELS = {
  food: 'Hora de registrar tu comida',
  water: '¿Ya tomaste agua?',
  medication: 'Hora de tu medicación',
  activity: 'Recordá registrar tu actividad',
  custom: '',
};

// ── local notifications helper ───────────────────────────────────────────────

async function requestNotifPermission() {
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

async function scheduleLocalReminder(reminder) {
  // Cancel existing notification for this reminder id
  await cancelLocalReminder(reminder.id);

  if (!reminder.is_active) return;

  const granted = await requestNotifPermission();
  if (!granted) {
    Alert.alert(
      'Permisos necesarios',
      'Habilitá las notificaciones para que funcionen los recordatorios.',
    );
    return;
  }

  const { hour, minute, days_of_week, label, id } = reminder;
  const daysArr = Array.isArray(days_of_week) ? days_of_week : ALL_DAYS;

  // Schedule one weekly trigger per selected day
  for (const weekday of daysArr) {
    await Notifications.scheduleNotificationAsync({
      identifier: `reminder_${id}_day${weekday}`,
      content: {
        title: 'NutriMatch',
        body: label,
        sound: true,
        data: { reminderId: id },
      },
      trigger: {
        type: 'weekly',
        weekday: weekday === 0 ? 1 : weekday + 1, // Expo: 1=Sun,2=Mon,...,7=Sat
        hour,
        minute,
      },
    });
  }
}

async function cancelLocalReminder(reminderId) {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  for (const n of scheduled) {
    if (n.identifier.startsWith(`reminder_${reminderId}_`)) {
      await Notifications.cancelScheduledNotificationAsync(n.identifier);
    }
  }
}

async function rescheduleAll(reminders) {
  for (const r of reminders) {
    await scheduleLocalReminder(r);
  }
}

// ── Edit modal ────────────────────────────────────────────────────────────────

function EditModal({ visible, initial, themeColors, onSave, onClose }) {
  const [label, setLabel] = useState(initial?.label || '');
  const [entryType, setEntryType] = useState(initial?.entry_type || 'food');
  const [hour, setHour] = useState(initial ? String(initial.hour).padStart(2, '0') : '08');
  const [minute, setMinute] = useState(initial ? String(initial.minute).padStart(2, '0') : '00');
  const [daysOfWeek, setDaysOfWeek] = useState(initial?.days_of_week || ALL_DAYS);
  const [isSaving, setIsSaving] = useState(false);

  function toggleDay(d) {
    setDaysOfWeek((prev) =>
      prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d].sort((a, b) => a - b)
    );
  }

  function handleTypeChange(key) {
    setEntryType(key);
    if (!initial) setLabel(DEFAULT_LABELS[key] || '');
  }

  async function handleSave() {
    const h = parseInt(hour, 10);
    const m = parseInt(minute, 10);
    if (isNaN(h) || h < 0 || h > 23) { Alert.alert('Error', 'Hora inválida (0-23)'); return; }
    if (isNaN(m) || m < 0 || m > 59) { Alert.alert('Error', 'Minutos inválidos (0-59)'); return; }
    if (!label.trim()) { Alert.alert('Error', 'Ingresá un mensaje para el recordatorio'); return; }
    if (daysOfWeek.length === 0) { Alert.alert('Error', 'Elegí al menos un día'); return; }
    setIsSaving(true);
    await onSave({ label: label.trim(), entry_type: entryType, hour: h, minute: m, days_of_week: daysOfWeek });
    setIsSaving(false);
  }

  return (
    <Modal visible={visible} transparent animationType="fade">
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.overlay}>
        <ScrollView contentContainerStyle={styles.overlayScroll}>
          <View style={[styles.modalCard, { backgroundColor: themeColors.white }]}>
            <Text style={[styles.modalTitle, { color: themeColors.dark }]}>
              {initial ? 'Editar recordatorio' : 'Nuevo recordatorio'}
            </Text>

            {/* Type */}
            <Text style={[styles.fieldLabel, { color: themeColors.gray }]}>Tipo</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.typeRow}>
              {ENTRY_TYPES.map((t) => (
                <Pressable
                  key={t.key}
                  style={[
                    styles.typeChip,
                    { borderColor: entryType === t.key ? themeColors.primary : themeColors.border },
                    entryType === t.key && { backgroundColor: themeColors.primaryLight },
                  ]}
                  onPress={() => handleTypeChange(t.key)}
                >
                  <Ionicons name={t.icon} size={14} color={entryType === t.key ? themeColors.primary : themeColors.gray} />
                  <Text style={[styles.typeChipText, { color: entryType === t.key ? themeColors.primary : themeColors.gray }]}>
                    {t.label}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

            {/* Time */}
            <Text style={[styles.fieldLabel, { color: themeColors.gray }]}>Hora</Text>
            <View style={styles.timeRow}>
              <TextInput
                style={[styles.timeInput, { borderColor: themeColors.border, color: themeColors.dark, backgroundColor: themeColors.background }]}
                value={hour}
                onChangeText={(v) => setHour(v.replace(/[^0-9]/g, '').slice(0, 2))}
                keyboardType="number-pad"
                maxLength={2}
                placeholder="HH"
                placeholderTextColor={themeColors.grayMid}
              />
              <Text style={[styles.timeSep, { color: themeColors.dark }]}>:</Text>
              <TextInput
                style={[styles.timeInput, { borderColor: themeColors.border, color: themeColors.dark, backgroundColor: themeColors.background }]}
                value={minute}
                onChangeText={(v) => setMinute(v.replace(/[^0-9]/g, '').slice(0, 2))}
                keyboardType="number-pad"
                maxLength={2}
                placeholder="MM"
                placeholderTextColor={themeColors.grayMid}
              />
            </View>

            {/* Days */}
            <Text style={[styles.fieldLabel, { color: themeColors.gray }]}>Días</Text>
            <View style={styles.daysRow}>
              {DAYS.map((d, i) => {
                const selected = daysOfWeek.includes(i);
                return (
                  <Pressable
                    key={i}
                    style={[
                      styles.dayBtn,
                      { borderColor: selected ? themeColors.primary : themeColors.border },
                      selected && { backgroundColor: themeColors.primary },
                    ]}
                    onPress={() => toggleDay(i)}
                  >
                    <Text style={[styles.dayBtnText, { color: selected ? '#fff' : themeColors.gray }]}>{d}</Text>
                  </Pressable>
                );
              })}
            </View>
            <View style={styles.quickDays}>
              <Pressable onPress={() => setDaysOfWeek(ALL_DAYS)} style={[styles.quickBtn, { borderColor: themeColors.border }]}>
                <Text style={[styles.quickBtnText, { color: themeColors.gray }]}>Todos</Text>
              </Pressable>
              <Pressable onPress={() => setDaysOfWeek(WEEKDAYS)} style={[styles.quickBtn, { borderColor: themeColors.border }]}>
                <Text style={[styles.quickBtnText, { color: themeColors.gray }]}>Lun–Vie</Text>
              </Pressable>
            </View>

            {/* Label */}
            <Text style={[styles.fieldLabel, { color: themeColors.gray }]}>Mensaje</Text>
            <TextInput
              style={[styles.labelInput, { borderColor: themeColors.border, color: themeColors.dark, backgroundColor: themeColors.background }]}
              value={label}
              onChangeText={setLabel}
              placeholder="Mensaje de la notificación"
              placeholderTextColor={themeColors.grayMid}
              multiline
            />

            <View style={styles.modalActions}>
              <Pressable style={[styles.cancelBtn, { borderColor: themeColors.border }]} onPress={onClose}>
                <Text style={[styles.cancelBtnText, { color: themeColors.gray }]}>Cancelar</Text>
              </Pressable>
              <Pressable
                style={[styles.saveBtn, { backgroundColor: themeColors.primary }, isSaving && { opacity: 0.6 }]}
                onPress={handleSave}
                disabled={isSaving}
              >
                {isSaving ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.saveBtnText}>Guardar</Text>}
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// ── Main screen ───────────────────────────────────────────────────────────────

export default function RemindersScreen({ user }) {
  const { resolvedTheme } = useAppTheme();
  const themeColors = useMemo(() => getThemeColors(resolvedTheme), [resolvedTheme]);

  const [reminders, setReminders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [toggling, setToggling] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await apiRequest(`/patients/${user.id}/reminders`);
      const loaded = data.reminders || [];
      setReminders(loaded);
      await rescheduleAll(loaded);
    } catch {
      // silently fail
    } finally {
      setIsLoading(false);
    }
  }, [user.id]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function handleCreate(fields) {
    try {
      const data = await apiRequest(`/patients/${user.id}/reminders`, {
        method: 'POST',
        body: JSON.stringify(fields),
      });
      const created = data.reminder;
      if (created) {
        setReminders((prev) => [...prev, created]);
        await scheduleLocalReminder(created);
      }
    } catch {
      Alert.alert('Error', 'No se pudo crear el recordatorio');
    } finally {
      setShowModal(false);
      setEditing(null);
    }
  }

  async function handleUpdate(id, fields) {
    try {
      const data = await apiRequest(`/patients/${user.id}/reminders/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(fields),
      });
      const updated = data.reminder;
      if (updated) {
        setReminders((prev) => prev.map((r) => (r.id === id ? updated : r)));
        await scheduleLocalReminder(updated);
      }
    } catch {
      Alert.alert('Error', 'No se pudo actualizar el recordatorio');
    } finally {
      setShowModal(false);
      setEditing(null);
    }
  }

  async function handleToggle(reminder) {
    setToggling(reminder.id);
    const newActive = !reminder.is_active;
    try {
      await apiRequest(`/patients/${user.id}/reminders/${reminder.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ is_active: newActive }),
      });
      const updated = { ...reminder, is_active: newActive };
      setReminders((prev) => prev.map((r) => (r.id === reminder.id ? updated : r)));
      await scheduleLocalReminder(updated);
    } catch {
      Alert.alert('Error', 'No se pudo actualizar');
    } finally {
      setToggling(null);
    }
  }

  async function handleDelete(id) {
    Alert.alert('Eliminar recordatorio', '¿Eliminás este recordatorio?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: async () => {
          setDeleting(id);
          try {
            await apiRequest(`/patients/${user.id}/reminders/${id}`, { method: 'DELETE' });
            await cancelLocalReminder(id);
            setReminders((prev) => prev.filter((r) => r.id !== id));
          } catch {
            Alert.alert('Error', 'No se pudo eliminar');
          } finally {
            setDeleting(null);
          }
        },
      },
    ]);
  }

  function openEdit(reminder) {
    setEditing(reminder);
    setShowModal(true);
  }

  function openCreate() {
    setEditing(null);
    setShowModal(true);
  }

  const typeInfo = (key) => ENTRY_TYPES.find((t) => t.key === key) || ENTRY_TYPES[4];

  function formatTime(h, m) {
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  function formatDays(days) {
    if (!days || days.length === 7) return 'Todos los días';
    if (JSON.stringify(days.sort()) === JSON.stringify(WEEKDAYS)) return 'Lunes a viernes';
    return days.map((d) => DAYS[d]).join(', ');
  }

  return (
    <View style={[styles.container, { backgroundColor: themeColors.background }]}>
      {/* Header */}
      <View style={[styles.headerStrip, { backgroundColor: themeColors.white, borderBottomColor: themeColors.border }]}>
        <View>
          <Text style={[styles.headerTitle, { color: themeColors.dark }]}>Recordatorios</Text>
          <Text style={[styles.headerSub, { color: themeColors.gray }]}>Notificaciones automáticas</Text>
        </View>
        <Pressable style={[styles.addBtn, { backgroundColor: themeColors.primary }]} onPress={openCreate}>
          <Ionicons name="add" size={20} color="#fff" />
          <Text style={styles.addBtnText}>Agregar</Text>
        </Pressable>
      </View>

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={themeColors.primary} />
        </View>
      ) : reminders.length === 0 ? (
        <View style={styles.center}>
          <Ionicons name="notifications-outline" size={52} color={themeColors.grayMid} />
          <Text style={[styles.emptyTitle, { color: themeColors.dark }]}>Sin recordatorios</Text>
          <Text style={[styles.emptyText, { color: themeColors.gray }]}>
            Agregá recordatorios para recibir notificaciones en los momentos que elegís.
          </Text>
          <Pressable style={[styles.emptyBtn, { backgroundColor: themeColors.primary }]} onPress={openCreate}>
            <Text style={styles.emptyBtnText}>Crear recordatorio</Text>
          </Pressable>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scroll}>
          <Text style={[styles.hint, { color: themeColors.grayMid }]}>
            Los recordatorios se programan localmente en este dispositivo.
          </Text>
          {reminders.map((r) => {
            const t = typeInfo(r.entry_type);
            return (
              <View
                key={r.id}
                style={[
                  styles.card,
                  { backgroundColor: themeColors.white, borderColor: themeColors.border },
                  shadows.sm,
                  !r.is_active && { opacity: 0.55 },
                ]}
              >
                <View style={[styles.cardIcon, { backgroundColor: themeColors.primaryLight }]}>
                  <Ionicons name={t.icon} size={20} color={themeColors.primary} />
                </View>
                <View style={styles.cardInfo}>
                  <Text style={[styles.cardTime, { color: themeColors.dark }]}>{formatTime(r.hour, r.minute)}</Text>
                  <Text style={[styles.cardLabel, { color: themeColors.dark }]} numberOfLines={2}>{r.label}</Text>
                  <Text style={[styles.cardDays, { color: themeColors.gray }]}>{formatDays(r.days_of_week)}</Text>
                </View>
                <View style={styles.cardActions}>
                  {toggling === r.id ? (
                    <ActivityIndicator size="small" color={themeColors.primary} />
                  ) : (
                    <Switch
                      value={r.is_active}
                      onValueChange={() => handleToggle(r)}
                      trackColor={{ false: themeColors.grayLight, true: themeColors.primaryLight }}
                      thumbColor={r.is_active ? themeColors.primary : themeColors.grayMid}
                    />
                  )}
                  <Pressable onPress={() => openEdit(r)} style={styles.actionBtn}>
                    <Ionicons name="pencil-outline" size={17} color={themeColors.gray} />
                  </Pressable>
                  {deleting === r.id ? (
                    <ActivityIndicator size="small" color={themeColors.accent} />
                  ) : (
                    <Pressable onPress={() => handleDelete(r.id)} style={styles.actionBtn}>
                      <Ionicons name="trash-outline" size={17} color={themeColors.accent} />
                    </Pressable>
                  )}
                </View>
              </View>
            );
          })}
        </ScrollView>
      )}

      <EditModal
        visible={showModal}
        initial={editing}
        themeColors={themeColors}
        onSave={(fields) => editing ? handleUpdate(editing.id, fields) : handleCreate(fields)}
        onClose={() => { setShowModal(false); setEditing(null); }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  headerStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 16, fontWeight: '700' },
  headerSub: { fontSize: 12 },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 7, borderRadius: radius.full },
  addBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.md, gap: 12 },
  emptyTitle: { fontSize: 18, fontWeight: '700' },
  emptyText: { textAlign: 'center', fontSize: 14, lineHeight: 22 },
  emptyBtn: { paddingHorizontal: 24, paddingVertical: 11, borderRadius: radius.full, marginTop: 4 },
  emptyBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  scroll: { padding: spacing.md, gap: 12, paddingBottom: 40 },
  hint: { fontSize: 12, textAlign: 'center', marginBottom: 4 },

  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    padding: 12,
  },
  cardIcon: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  cardInfo: { flex: 1, gap: 2 },
  cardTime: { fontSize: 20, fontWeight: '800', letterSpacing: -0.5 },
  cardLabel: { fontSize: 13 },
  cardDays: { fontSize: 11 },
  cardActions: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  actionBtn: { padding: 6 },

  // Modal
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center' },
  overlayScroll: { flexGrow: 1, justifyContent: 'center', padding: spacing.md },
  modalCard: { borderRadius: radius.xl, padding: spacing.md, gap: 12 },
  modalTitle: { fontSize: 18, fontWeight: '700', marginBottom: 4 },
  fieldLabel: { fontSize: 13, fontWeight: '600' },
  typeRow: { marginBottom: 4 },
  typeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1.5,
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginRight: 8,
  },
  typeChipText: { fontSize: 12, fontWeight: '600' },
  timeRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  timeInput: {
    width: 60,
    borderWidth: 1.5,
    borderRadius: radius.md,
    padding: 10,
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
  },
  timeSep: { fontSize: 20, fontWeight: '700' },
  daysRow: { flexDirection: 'row', gap: 6 },
  dayBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayBtnText: { fontSize: 11, fontWeight: '700' },
  quickDays: { flexDirection: 'row', gap: 8 },
  quickBtn: { borderWidth: 1, borderRadius: radius.full, paddingHorizontal: 10, paddingVertical: 5 },
  quickBtnText: { fontSize: 12, fontWeight: '600' },
  labelInput: {
    borderWidth: 1.5,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    minHeight: 60,
    textAlignVertical: 'top',
  },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 4 },
  cancelBtn: { flex: 1, borderWidth: 1.5, borderRadius: radius.full, alignItems: 'center', paddingVertical: 11 },
  cancelBtnText: { fontWeight: '600', fontSize: 14 },
  saveBtn: { flex: 1, borderRadius: radius.full, alignItems: 'center', paddingVertical: 11 },
  saveBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
});
