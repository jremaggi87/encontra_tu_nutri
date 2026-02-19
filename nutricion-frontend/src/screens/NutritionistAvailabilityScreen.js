import React, { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { apiRequest } from '../services/api';

const DURATION_OPTIONS = [30, 60];
const REPEAT_MODE_OPTIONS = [
  { key: 'none', label: 'Solo este día' },
  { key: 'weekdays', label: 'Lun a Vie' },
  { key: 'custom', label: 'Días específicos' },
];
const WEEKDAY_OPTIONS = [
  { key: 1, label: 'Lun' },
  { key: 2, label: 'Mar' },
  { key: 3, label: 'Mié' },
  { key: 4, label: 'Jue' },
  { key: 5, label: 'Vie' },
  { key: 6, label: 'Sáb' },
  { key: 0, label: 'Dom' },
];
const DEFAULT_WEEKLY_TEMPLATES = [
  {
    id: 'week-morning',
    isSuggested: true,
    name: 'Semana mañana',
    startTime: '09:00',
    endTime: '13:00',
    durationMinutes: 30,
    repeatMode: 'weekdays',
    repeatWeeks: '4',
    customWeekdays: [1, 2, 3, 4, 5],
  },
  {
    id: 'week-afternoon',
    isSuggested: true,
    name: 'Semana tarde',
    startTime: '14:00',
    endTime: '18:00',
    durationMinutes: 30,
    repeatMode: 'weekdays',
    repeatWeeks: '4',
    customWeekdays: [1, 2, 3, 4, 5],
  },
  {
    id: 'mon-wed-fri',
    isSuggested: true,
    name: 'Lun-Mié-Vie',
    startTime: '10:00',
    endTime: '13:00',
    durationMinutes: 60,
    repeatMode: 'custom',
    repeatWeeks: '4',
    customWeekdays: [1, 3, 5],
  },
];

const getNextDays = (daysCount = 14) => {
  const now = new Date();
  return Array.from({ length: daysCount }).map((_, index) => {
    const date = new Date(now);
    date.setDate(now.getDate() + index);

    const isoDate = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
      date.getDate()
    ).padStart(2, '0')}`;
    const label = date.toLocaleDateString('es-AR', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    });

    return { isoDate, label };
  });
};

const parseTimeToMinutes = (value) => {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value.trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  return hours * 60 + minutes;
};

const buildIso = (dateIso, minutesFromStart) => {
  const hours = Math.floor(minutesFromStart / 60);
  const minutes = minutesFromStart % 60;
  const date = new Date(`${dateIso}T00:00:00`);
  date.setHours(hours, minutes, 0, 0);
  return date.toISOString();
};

const formatDateIso = (isoString) => {
  const date = new Date(isoString);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate()
  ).padStart(2, '0')}`;
};

const formatHourMinute = (isoString) => {
  const date = new Date(isoString);
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
};

export default function NutritionistAvailabilityScreen({ user }) {
  const dayOptions = useMemo(() => getNextDays(14), []);
  const [selectedDate, setSelectedDate] = useState(dayOptions[0]?.isoDate || '');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('13:00');
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [locationName, setLocationName] = useState('');
  const [locationAddress, setLocationAddress] = useState('');
  const [repeatMode, setRepeatMode] = useState('none');
  const [repeatWeeks, setRepeatWeeks] = useState('4');
  const [customWeekdays, setCustomWeekdays] = useState([1, 3, 5]);
  const [templateName, setTemplateName] = useState('');
  const [savedTemplates, setSavedTemplates] = useState([]);
  const [editingTemplateId, setEditingTemplateId] = useState(null);
  const [slots, setSlots] = useState([]);
  const [isCreating, setIsCreating] = useState(false);
  const [editingSlotId, setEditingSlotId] = useState(null);

  const resetForm = () => {
    setSelectedDate(dayOptions[0]?.isoDate || '');
    setStartTime('09:00');
    setEndTime('13:00');
    setDurationMinutes(30);
    setLocationName('');
    setLocationAddress('');
    setRepeatMode('none');
    setRepeatWeeks('4');
    setCustomWeekdays([1, 3, 5]);
    setTemplateName('');
    setEditingTemplateId(null);
    setEditingSlotId(null);
  };

  const loadSlots = async () => {
    try {
      const data = await apiRequest(`/nutritionists/${user.id}/availability`);
      setSlots(data.slots || []);
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'No se pudo cargar disponibilidad');
    }
  };

  const normalizeTemplate = (template) => ({
    id: template.id,
    name: template.name,
    startTime: template.start_time || template.startTime,
    endTime: template.end_time || template.endTime,
    durationMinutes: template.duration_minutes || template.durationMinutes,
    repeatMode: template.repeat_mode || template.repeatMode,
    repeatWeeks: String(template.repeat_weeks || template.repeatWeeks || 4),
    customWeekdays: Array.isArray(template.custom_weekdays)
      ? template.custom_weekdays
      : Array.isArray(template.customWeekdays)
        ? template.customWeekdays
        : [],
    isSuggested: Boolean(template.isSuggested),
  });

  const loadTemplates = async () => {
    try {
      const data = await apiRequest(`/nutritionists/${user.id}/availability-templates`);
      setSavedTemplates((data.templates || []).map(normalizeTemplate));
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'No se pudieron cargar plantillas');
    }
  };

  const templates = useMemo(
    () => [...savedTemplates, ...DEFAULT_WEEKLY_TEMPLATES.map(normalizeTemplate)],
    [savedTemplates]
  );

  useFocusEffect(
    useCallback(() => {
      Promise.all([loadSlots(), loadTemplates()]);
    }, [user.id])
  );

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
    const totalDays = weeks * 7;
    const start = new Date(`${selectedDate}T00:00:00`);
    const dates = [];

    for (let i = 0; i < totalDays; i += 1) {
      const current = new Date(start);
      current.setDate(start.getDate() + i);
      const weekday = current.getDay();

      if (repeatMode === 'weekdays' && (weekday === 0 || weekday === 6)) {
        continue;
      }
      if (repeatMode === 'custom' && !customWeekdays.includes(weekday)) {
        continue;
      }

      const isoDate = `${current.getFullYear()}-${String(current.getMonth() + 1).padStart(2, '0')}-${String(
        current.getDate()
      ).padStart(2, '0')}`;
      dates.push(isoDate);
    }

    return dates;
  }, [selectedDate, repeatMode, repeatWeeks, customWeekdays]);

  const totalBlocksPreview = slotsPreviewCount * targetDates.length;

  const updateSingleSlot = async () => {
    const startMinutes = parseTimeToMinutes(startTime);
    const endMinutes = parseTimeToMinutes(endTime);

    if (!editingSlotId || !selectedDate || startMinutes === null || endMinutes === null) {
      Alert.alert('Error', 'Completá fecha y horarios válidos');
      return;
    }
    if (endMinutes <= startMinutes) {
      Alert.alert('Error', 'La hora de fin debe ser posterior a la hora de inicio');
      return;
    }

    setIsCreating(true);
    try {
      await apiRequest(`/nutritionists/${user.id}/availability/${editingSlotId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          requesterId: user.id,
          startTime: buildIso(selectedDate, startMinutes),
          endTime: buildIso(selectedDate, endMinutes),
          locationName: locationName.trim() || null,
          locationAddress: locationAddress.trim() || null,
        }),
      });
      await loadSlots();
      resetForm();
      Alert.alert('Listo', 'Bloque actualizado');
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'No se pudo actualizar bloque');
    } finally {
      setIsCreating(false);
    }
  };

  const createSlotsForDay = async () => {
    const startMinutes = parseTimeToMinutes(startTime);
    const endMinutes = parseTimeToMinutes(endTime);

    if (!selectedDate || startMinutes === null || endMinutes === null) {
      Alert.alert('Error', 'Elegí fecha y horarios válidos en formato HH:mm');
      return;
    }
    if (endMinutes <= startMinutes) {
      Alert.alert('Error', 'La hora de fin debe ser posterior a la hora de inicio');
      return;
    }
    if (slotsPreviewCount <= 0) {
      Alert.alert('Error', 'Ese rango no genera bloques con la duración elegida');
      return;
    }
    if (targetDates.length === 0) {
      Alert.alert('Error', 'No hay fechas válidas para repetir con esa configuración');
      return;
    }

    setIsCreating(true);
    let created = 0;
    let failed = 0;

    try {
      for (const dateIso of targetDates) {
        for (
          let blockStart = startMinutes;
          blockStart + durationMinutes <= endMinutes;
          blockStart += durationMinutes
        ) {
          const blockEnd = blockStart + durationMinutes;
          const startIso = buildIso(dateIso, blockStart);
          const endIso = buildIso(dateIso, blockEnd);

          try {
            await apiRequest(`/nutritionists/${user.id}/availability`, {
              method: 'POST',
              body: JSON.stringify({
                requesterId: user.id,
                startTime: startIso,
                endTime: endIso,
                locationName: locationName.trim() || null,
                locationAddress: locationAddress.trim() || null,
              }),
            });
            created += 1;
          } catch (error) {
            failed += 1;
          }
        }
      }

      await loadSlots();
      Alert.alert(
        'Disponibilidad actualizada',
        `Bloques creados: ${created}${failed ? `\nBloques con error: ${failed}` : ''}`
      );
    } finally {
      setIsCreating(false);
    }
  };

  const handleSubmit = async () => {
    if (editingSlotId) {
      await updateSingleSlot();
      return;
    }
    await createSlotsForDay();
  };

  const handleEditSlot = (slot) => {
    setEditingSlotId(slot.id);
    setSelectedDate(formatDateIso(slot.start_time));
    setStartTime(formatHourMinute(slot.start_time));
    setEndTime(formatHourMinute(slot.end_time));
    setLocationName(slot.location_name || '');
    setLocationAddress(slot.location_address || '');
  };

  const handleDeleteSlot = (slot) => {
    Alert.alert('Eliminar bloque', '¿Seguro que querés eliminar este bloque?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: async () => {
          try {
            await apiRequest(`/nutritionists/${user.id}/availability/${slot.id}`, {
              method: 'DELETE',
              body: JSON.stringify({ requesterId: user.id }),
            });
            if (editingSlotId === slot.id) {
              resetForm();
            }
            await loadSlots();
            Alert.alert('Listo', 'Bloque eliminado');
          } catch (error) {
            Alert.alert('Error', error instanceof Error ? error.message : 'No se pudo eliminar bloque');
          }
        },
      },
    ]);
  };

  const applyTemplate = (template) => {
    setStartTime(template.startTime);
    setEndTime(template.endTime);
    setDurationMinutes(template.durationMinutes);
    setRepeatMode(template.repeatMode);
    setRepeatWeeks(template.repeatWeeks);
    setCustomWeekdays(template.customWeekdays);
  };

  const handleEditTemplate = (template) => {
    setEditingTemplateId(template.id);
    setTemplateName(template.name);
    applyTemplate(template);
  };

  const cancelTemplateEdit = () => {
    setEditingTemplateId(null);
    setTemplateName('');
  };

  const saveCurrentAsTemplate = () => {
    const name = templateName.trim();
    if (!name) {
      Alert.alert('Plantilla', 'Escribe un nombre para la plantilla');
      return;
    }
    if (!/^\d{2}:\d{2}$/.test(startTime) || !/^\d{2}:\d{2}$/.test(endTime)) {
      Alert.alert('Plantilla', 'Start/End deben estar en formato HH:mm');
      return;
    }

    const persistTemplate = async () => {
      try {
        const isEditing = Boolean(editingTemplateId);
        const url = isEditing
          ? `/nutritionists/${user.id}/availability-templates/${editingTemplateId}`
          : `/nutritionists/${user.id}/availability-templates`;
        await apiRequest(url, {
          method: isEditing ? 'PATCH' : 'POST',
          body: JSON.stringify({
            requesterId: user.id,
            name,
            startTime,
            endTime,
            durationMinutes,
            repeatMode,
            repeatWeeks: Number(repeatWeeks || 4),
            customWeekdays,
            isDefault: false,
          }),
        });
        setTemplateName('');
        setEditingTemplateId(null);
        await loadTemplates();
        Alert.alert('Plantilla', isEditing ? 'Plantilla actualizada' : 'Plantilla guardada');
      } catch (error) {
        Alert.alert('Error', error instanceof Error ? error.message : 'No se pudo guardar plantilla');
      }
    };

    persistTemplate();
  };

  const deleteTemplate = (templateId) => {
    const removeTemplate = async () => {
      try {
        await apiRequest(`/nutritionists/${user.id}/availability-templates/${templateId}`, {
          method: 'DELETE',
          body: JSON.stringify({ requesterId: user.id }),
        });
        if (editingTemplateId === templateId) {
          cancelTemplateEdit();
        }
        await loadTemplates();
      } catch (error) {
        Alert.alert('Error', error instanceof Error ? error.message : 'No se pudo eliminar plantilla');
      }
    };

    removeTemplate();
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Mi Disponibilidad</Text>
      <Text style={styles.subtitle}>Elegí día, rango horario y duración del turno</Text>

      {editingSlotId ? (
        <View style={styles.editBanner}>
          <Text style={styles.editBannerText}>Editando un bloque existente</Text>
          <TouchableOpacity onPress={resetForm}>
            <Text style={styles.editCancelText}>Cancelar edición</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      <Text style={styles.sectionTitle}>1) Día</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dayRow}>
        {dayOptions.map((day) => {
          const isSelected = day.isoDate === selectedDate;
          return (
            <TouchableOpacity
              key={day.isoDate}
              style={[styles.dayChip, isSelected ? styles.dayChipActive : null]}
              onPress={() => setSelectedDate(day.isoDate)}
            >
              <Text style={[styles.dayChipText, isSelected ? styles.dayChipTextActive : null]}>{day.label}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <Text style={styles.sectionTitle}>2) Horario</Text>
      <View style={styles.row}>
        <View style={styles.timeBox}>
          <Text style={styles.label}>Desde (HH:mm)</Text>
          <TextInput
            style={styles.input}
            value={startTime}
            onChangeText={setStartTime}
            placeholder="09:00"
          />
        </View>
        <View style={styles.timeBox}>
          <Text style={styles.label}>Hasta (HH:mm)</Text>
          <TextInput
            style={styles.input}
            value={endTime}
            onChangeText={setEndTime}
            placeholder="13:00"
          />
        </View>
      </View>

      <Text style={styles.sectionTitle}>3) Duración del turno</Text>
      <View style={styles.row}>
        {DURATION_OPTIONS.map((minutes) => {
          const active = durationMinutes === minutes;
          return (
            <TouchableOpacity
              key={minutes}
              style={[styles.durationChip, active ? styles.durationChipActive : null]}
              onPress={() => setDurationMinutes(minutes)}
              disabled={Boolean(editingSlotId)}
            >
              <Text style={[styles.durationChipText, active ? styles.durationChipTextActive : null]}>
                {minutes} min
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {!editingSlotId ? (
        <>
          <Text style={styles.sectionTitle}>4) Plantillas semanales</Text>
          <View style={styles.templateCreateRow}>
            <TextInput
              style={[styles.input, styles.templateInput]}
              placeholder="Nombre plantilla"
              value={templateName}
              onChangeText={setTemplateName}
            />
            <TouchableOpacity style={styles.templateSaveButton} onPress={saveCurrentAsTemplate}>
              <Text style={styles.templateSaveText}>{editingTemplateId ? 'Actualizar' : 'Guardar'}</Text>
            </TouchableOpacity>
          </View>
          {editingTemplateId ? (
            <TouchableOpacity onPress={cancelTemplateEdit}>
              <Text style={styles.templateCancelEdit}>Cancelar edición de plantilla</Text>
            </TouchableOpacity>
          ) : null}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.optionsWrap}>
            {templates.map((template) => (
              <View key={template.id} style={styles.templateCard}>
                <TouchableOpacity onPress={() => applyTemplate(template)}>
                  <Text style={styles.templateTitle}>{template.name}</Text>
                  <Text style={styles.templateMeta}>
                    {template.startTime} a {template.endTime} · {template.durationMinutes} min
                  </Text>
                </TouchableOpacity>
                {!template.isSuggested ? (
                  <View style={styles.templateActionsRow}>
                    <TouchableOpacity onPress={() => handleEditTemplate(template)}>
                      <Text style={styles.templateEdit}>Editar</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => deleteTemplate(template.id)}>
                      <Text style={styles.templateDelete}>Eliminar</Text>
                    </TouchableOpacity>
                  </View>
                ) : null}
              </View>
            ))}
          </ScrollView>

          <Text style={styles.sectionTitle}>5) Repetición</Text>
          <View style={styles.row}>
            {REPEAT_MODE_OPTIONS.map((option) => {
              const active = repeatMode === option.key;
              return (
                <TouchableOpacity
                  key={option.key}
                  style={[styles.durationChip, active ? styles.durationChipActive : null]}
                  onPress={() => setRepeatMode(option.key)}
                >
                  <Text style={[styles.durationChipText, active ? styles.durationChipTextActive : null]}>
                    {option.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {repeatMode !== 'none' ? (
            <>
              <Text style={styles.label}>Semanas a repetir (1-12)</Text>
              <TextInput
                style={styles.input}
                value={repeatWeeks}
                onChangeText={setRepeatWeeks}
                keyboardType="numeric"
                placeholder="4"
              />
            </>
          ) : null}

          {repeatMode === 'custom' ? (
            <>
              <Text style={styles.label}>Días seleccionados</Text>
              <View style={styles.optionsWrap}>
                {WEEKDAY_OPTIONS.map((day) => {
                  const selected = customWeekdays.includes(day.key);
                  return (
                    <TouchableOpacity
                      key={day.key}
                      style={[styles.optionChip, selected ? styles.optionChipActive : null]}
                      onPress={() =>
                        setCustomWeekdays((prev) =>
                          prev.includes(day.key)
                            ? prev.filter((item) => item !== day.key)
                            : [...prev, day.key]
                        )
                      }
                    >
                      <Text style={[styles.optionChipText, selected ? styles.optionChipTextActive : null]}>
                        {day.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </>
          ) : null}
        </>
      ) : null}

      <Text style={styles.sectionTitle}>{editingSlotId ? '4) Lugar de atención' : '6) Lugar de atención'}</Text>
      <TextInput
        style={styles.input}
        placeholder="Nombre del lugar (ej: Consultorio Recoleta)"
        value={locationName}
        onChangeText={setLocationName}
      />
      <TextInput
        style={styles.input}
        placeholder="Dirección (opcional)"
        value={locationAddress}
        onChangeText={setLocationAddress}
      />

      <View style={styles.previewCard}>
        <Text style={styles.previewTitle}>Vista previa</Text>
        <Text style={styles.previewText}>
          {editingSlotId
            ? 'Se actualizará 1 bloque de disponibilidad.'
            : `Se crearán ${totalBlocksPreview} bloques en ${targetDates.length} día(s).`}
        </Text>
      </View>

      <TouchableOpacity
        style={[styles.createButton, isCreating ? styles.createButtonDisabled : null]}
        onPress={handleSubmit}
        disabled={isCreating}
      >
        <Text style={styles.createButtonText}>
          {isCreating
            ? editingSlotId
              ? 'Guardando...'
              : 'Creando bloques...'
            : editingSlotId
              ? 'Guardar cambios del bloque'
              : 'Crear bloques de disponibilidad'}
        </Text>
      </TouchableOpacity>

      <Text style={styles.sectionTitle}>Bloques futuros</Text>
      <FlatList
        data={slots}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.slotCard}>
            <Text style={styles.slotText}>
              {new Date(item.start_time).toLocaleDateString('es-AR')} -{' '}
              {new Date(item.start_time).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })} a{' '}
              {new Date(item.end_time).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })}
            </Text>
            <Text style={styles.slotMeta}>Lugar: {item.location_name || 'Consultorio'}</Text>
            <Text style={styles.slotMeta}>{item.location_address || 'Sin dirección cargada'}</Text>

            <View style={styles.slotActions}>
              <TouchableOpacity style={[styles.slotButton, styles.editButton]} onPress={() => handleEditSlot(item)}>
                <Text style={styles.slotButtonText}>Editar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.slotButton, styles.deleteButton]} onPress={() => handleDeleteSlot(item)}>
                <Text style={styles.slotButtonText}>Eliminar</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
        ListEmptyComponent={<Text style={styles.empty}>No hay bloques creados.</Text>}
        contentContainerStyle={{ paddingBottom: 16 }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', padding: 16 },
  title: { fontSize: 26, fontWeight: '800', color: '#2E8B57' },
  subtitle: { color: '#5d6b63', marginTop: 4, marginBottom: 12 },
  editBanner: {
    backgroundColor: '#eaf6ef',
    borderWidth: 1,
    borderColor: '#cbe4d5',
    borderRadius: 10,
    padding: 10,
    marginBottom: 4,
  },
  editBannerText: { color: '#21563a', fontWeight: '700' },
  editCancelText: { color: '#1f6a46', marginTop: 6, fontWeight: '600' },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: '#1e6440', marginTop: 12, marginBottom: 8 },
  optionsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6, marginBottom: 8 },
  templateCreateRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  templateInput: { flex: 1, marginBottom: 0 },
  templateSaveButton: {
    backgroundColor: '#2E8B57',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  templateSaveText: { color: '#fff', fontWeight: '700' },
  templateCancelEdit: { color: '#1f6a46', marginTop: 6, marginBottom: 4, fontWeight: '600' },
  templateCard: {
    borderWidth: 1,
    borderColor: '#d7e2db',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    backgroundColor: '#f8fbf9',
    minWidth: 160,
  },
  templateTitle: { color: '#245f3e', fontWeight: '700' },
  templateMeta: { marginTop: 4, color: '#4d5f55', fontSize: 12 },
  templateActionsRow: { marginTop: 8, flexDirection: 'row', justifyContent: 'space-between' },
  templateEdit: { color: '#1f6a46', fontWeight: '700', fontSize: 12 },
  templateDelete: { color: '#c94a4a', fontWeight: '700', fontSize: 12 },
  optionChip: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  optionChipActive: {
    borderColor: '#2E8B57',
    backgroundColor: '#E8F5E9',
  },
  optionChipText: {
    color: '#666',
    fontSize: 13,
  },
  optionChipTextActive: {
    color: '#2E8B57',
    fontWeight: '700',
  },
  dayRow: { paddingBottom: 4, gap: 8 },
  dayChip: {
    borderWidth: 1,
    borderColor: '#d7e2db',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#f8fbf9',
  },
  dayChipActive: {
    backgroundColor: '#2E8B57',
    borderColor: '#2E8B57',
  },
  dayChipText: { color: '#345848', fontWeight: '600' },
  dayChipTextActive: { color: '#fff' },
  row: { flexDirection: 'row', gap: 8, marginBottom: 4 },
  timeBox: { flex: 1 },
  label: { color: '#4d5f55', marginBottom: 6, fontSize: 12 },
  input: {
    borderWidth: 1,
    borderColor: '#d9e4dd',
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
    backgroundColor: '#fff',
  },
  durationChip: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#d7e2db',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
    backgroundColor: '#f8fbf9',
  },
  durationChipActive: {
    backgroundColor: '#e9f7ef',
    borderColor: '#2E8B57',
  },
  durationChipText: { color: '#3f5a4d', fontWeight: '700' },
  durationChipTextActive: { color: '#205838' },
  previewCard: {
    borderWidth: 1,
    borderColor: '#dce7e1',
    borderRadius: 10,
    padding: 12,
    backgroundColor: '#f6faf7',
    marginTop: 8,
  },
  previewTitle: { fontWeight: '700', color: '#245f3e' },
  previewText: { marginTop: 4, color: '#4d5f55' },
  createButton: {
    backgroundColor: '#2E8B57',
    borderRadius: 10,
    padding: 12,
    alignItems: 'center',
    marginTop: 10,
  },
  createButtonDisabled: { opacity: 0.7 },
  createButtonText: { color: '#fff', fontWeight: '700' },
  slotCard: {
    borderWidth: 1,
    borderColor: '#e4e4e4',
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
    marginTop: 2,
  },
  slotText: { color: '#2E8B57', fontWeight: '700' },
  slotMeta: { color: '#4b5a52', marginTop: 4, fontSize: 12 },
  slotActions: { flexDirection: 'row', gap: 8, marginTop: 10 },
  slotButton: {
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  editButton: { backgroundColor: '#2f8d5f' },
  deleteButton: { backgroundColor: '#c94a4a' },
  slotButtonText: { color: '#fff', fontWeight: '700' },
  empty: { color: '#777', textAlign: 'center', marginTop: 20 },
});
