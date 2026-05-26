import { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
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
import { useNavigation, useRoute } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { apiRequest } from '../services/api';
import { showToast } from '../services/feedback';
import { colors, getThemeColors, radius, shadows } from '../theme';
import { useAppTheme } from '../components/theme/AppThemeProvider';
import AppCard from '../components/ui/AppCard';
import PrimaryButton from '../components/ui/PrimaryButton';

// ─── Constants ──────────────────────────────────────────────────────────────

const AMENITY_OPTIONS = [
  { key: 'wifi', label: 'WiFi', icon: 'wifi-outline' },
  { key: 'parking', label: 'Estacionamiento', icon: 'car-outline' },
  { key: 'bathroom', label: 'Baño privado', icon: 'water-outline' },
  { key: 'ac', label: 'Climatización', icon: 'thermometer-outline' },
  { key: 'couch', label: 'Camilla', icon: 'bed-outline' },
  { key: 'scale', label: 'Balanza', icon: 'scale-outline' },
  { key: 'printer', label: 'Impresora', icon: 'print-outline' },
  { key: 'projector', label: 'Proyector', icon: 'tv-outline' },
];

const EMPTY_FORM = {
  title: '',
  neighborhood: '',
  address: '',
  description: '',
  price_per_module: '',
  price_per_day: '',
  price_per_week: '',
  modules_per_day: '',
  module_hours: '',
  available_from: '',
  available_to: '',
  photo1: '',
  photo2: '',
  photo3: '',
};

// ─── Sub-components ─────────────────────────────────────────────────────────

function SectionTitle({ label, themeColors }) {
  return <Text style={[s.sectionTitle, { color: themeColors.gray }]}>{label}</Text>;
}

function FieldLabel({ label, required, themeColors }) {
  return (
    <Text style={[s.fieldLabel, { color: themeColors.darkMid }]}>
      {label}
      {required ? <Text style={{ color: themeColors.error }}> *</Text> : null}
    </Text>
  );
}

function StyledInput({ value, onChangeText, placeholder, multiline, keyboardType, themeColors, isDark }) {
  const [focused, setFocused] = useState(false);
  return (
    <TextInput
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={themeColors.grayMid}
      multiline={multiline}
      keyboardType={keyboardType || 'default'}
      style={[
        s.input,
        multiline && s.inputMultiline,
        { backgroundColor: themeColors.grayLight, color: themeColors.dark, borderColor: focused ? themeColors.primary : themeColors.border },
        isDark && { backgroundColor: '#111827', borderColor: focused ? themeColors.primary : themeColors.border },
      ]}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
    />
  );
}

function AmenityToggle({ item, selected, onToggle, themeColors, isDark }) {
  return (
    <Pressable
      onPress={onToggle}
      style={({ pressed }) => [
        s.amenityChip,
        selected && { backgroundColor: themeColors.primaryLight, borderColor: themeColors.primary },
        !selected && { backgroundColor: isDark ? '#111827' : themeColors.grayLight, borderColor: themeColors.border },
        pressed && { opacity: 0.8 },
        Platform.OS === 'web' && { cursor: 'pointer' },
      ]}
      accessibilityRole="checkbox"
      accessibilityLabel={item.label}
      accessibilityState={{ checked: selected }}
    >
      <Ionicons name={item.icon} size={14} color={selected ? themeColors.primary : themeColors.gray} />
      <Text style={[s.amenityLabel, { color: selected ? themeColors.primary : themeColors.gray, fontWeight: selected ? '700' : '500' }]}>
        {item.label}
      </Text>
    </Pressable>
  );
}

// ─── DatePickerField ─────────────────────────────────────────────────────────

const MONTH_NAMES = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
const DOW = ['Do','Lu','Ma','Mi','Ju','Vi','Sá'];

function buildCalendarGrid(year, month) {
  // month: 1-12
  const firstDay = new Date(year, month - 1, 1).getDay(); // 0=Sun
  const daysInMonth = new Date(year, month, 0).getDate();
  const daysInPrev = new Date(year, month - 1, 0).getDate();
  const cells = [];
  for (let i = firstDay - 1; i >= 0; i--) {
    cells.push({ d: daysInPrev - i, current: false });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({ d, current: true });
  }
  while (cells.length < 42) cells.push({ d: cells.length - daysInMonth - firstDay + 1, current: false });
  return cells;
}

function isoToYMD(iso) {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split('-').map(Number);
  return { y, m, d };
}

function ymdToIso(y, m, d) {
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

function fmtDisplay(iso) {
  const p = isoToYMD(iso);
  if (!p) return null;
  return `${String(p.d).padStart(2, '0')}/${String(p.m).padStart(2, '0')}/${p.y}`;
}

function DatePickerField({ value, onChange, placeholder, themeColors, isDark }) {
  const today = new Date();
  const parsed = isoToYMD(value);
  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(parsed?.y || today.getFullYear());
  const [viewMonth, setViewMonth] = useState(parsed?.m || today.getMonth() + 1);
  const [selected, setSelected] = useState(parsed || null);

  function openPicker() {
    const p = isoToYMD(value);
    setSelected(p);
    setViewYear(p?.y || today.getFullYear());
    setViewMonth(p?.m || today.getMonth() + 1);
    setOpen(true);
  }

  function confirm() {
    if (selected) onChange(ymdToIso(selected.y, selected.m, selected.d));
    setOpen(false);
  }

  function clear() {
    onChange('');
    setOpen(false);
  }

  function prevMonth() {
    if (viewMonth === 1) { setViewMonth(12); setViewYear((y) => y - 1); }
    else setViewMonth((m) => m - 1);
  }
  function nextMonth() {
    if (viewMonth === 12) { setViewMonth(1); setViewYear((y) => y + 1); }
    else setViewMonth((m) => m + 1);
  }

  const grid = buildCalendarGrid(viewYear, viewMonth);
  const displayText = fmtDisplay(value);

  return (
    <>
      <Pressable
        onPress={openPicker}
        style={({ pressed }) => [
          dp.trigger,
          { backgroundColor: isDark ? '#111827' : themeColors.grayLight, borderColor: themeColors.border },
          pressed && { opacity: 0.8 },
          Platform.OS === 'web' && { cursor: 'pointer' },
        ]}
        accessibilityRole="button"
        accessibilityLabel={placeholder}
      >
        <Ionicons name="calendar-outline" size={16} color={displayText ? themeColors.primary : themeColors.grayMid} />
        <Text style={[dp.triggerText, { color: displayText ? themeColors.dark : themeColors.grayMid }]}>
          {displayText || placeholder}
        </Text>
        {displayText ? (
          <Pressable
            onPress={(e) => { e.stopPropagation?.(); clear(); }}
            hitSlop={8}
            style={Platform.OS === 'web' && { cursor: 'pointer' }}
          >
            <Ionicons name="close-circle" size={16} color={themeColors.grayMid} />
          </Pressable>
        ) : (
          <Ionicons name="chevron-down" size={14} color={themeColors.grayMid} />
        )}
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)} statusBarTranslucent>
        <Pressable style={dp.overlay} onPress={() => setOpen(false)}>
          <Pressable style={[dp.sheet, { backgroundColor: themeColors.white }]} onPress={(e) => e.stopPropagation?.()}>
            {/* Month nav */}
            <View style={dp.navRow}>
              <Pressable onPress={prevMonth} style={[dp.navBtn, Platform.OS === 'web' && { cursor: 'pointer' }]}>
                <Ionicons name="chevron-back" size={20} color={themeColors.dark} />
              </Pressable>
              <Text style={[dp.monthLabel, { color: themeColors.dark }]}>
                {MONTH_NAMES[viewMonth - 1]} {viewYear}
              </Text>
              <Pressable onPress={nextMonth} style={[dp.navBtn, Platform.OS === 'web' && { cursor: 'pointer' }]}>
                <Ionicons name="chevron-forward" size={20} color={themeColors.dark} />
              </Pressable>
            </View>

            {/* DOW header */}
            <View style={dp.dowRow}>
              {DOW.map((d) => (
                <Text key={d} style={[dp.dowText, { color: themeColors.gray }]}>{d}</Text>
              ))}
            </View>

            {/* Grid */}
            <View style={dp.grid}>
              {grid.map((cell, i) => {
                const isSelected = selected && cell.current && selected.y === viewYear && selected.m === viewMonth && selected.d === cell.d;
                const isToday = cell.current && viewYear === today.getFullYear() && viewMonth === today.getMonth() + 1 && cell.d === today.getDate();
                return (
                  <Pressable
                    key={i}
                    onPress={() => cell.current && setSelected({ y: viewYear, m: viewMonth, d: cell.d })}
                    style={({ pressed }) => [
                      dp.cell,
                      isSelected && { backgroundColor: themeColors.primary, borderRadius: 10 },
                      !isSelected && pressed && cell.current && { backgroundColor: themeColors.primaryLight, borderRadius: 10 },
                      Platform.OS === 'web' && cell.current && { cursor: 'pointer' },
                    ]}
                  >
                    <Text style={[
                      dp.cellText,
                      { color: cell.current ? (isSelected ? '#fff' : themeColors.dark) : themeColors.grayMid },
                      isToday && !isSelected && { color: themeColors.primary, fontWeight: '800' },
                    ]}>
                      {cell.d}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Actions */}
            <View style={dp.sheetActions}>
              <Pressable onPress={clear} style={[dp.sheetBtn, Platform.OS === 'web' && { cursor: 'pointer' }]}>
                <Text style={[dp.sheetBtnText, { color: themeColors.gray }]}>Limpiar</Text>
              </Pressable>
              <Pressable
                onPress={confirm}
                style={[dp.sheetConfirm, { backgroundColor: selected ? themeColors.primary : themeColors.grayMid }, Platform.OS === 'web' && { cursor: 'pointer' }]}
              >
                <Text style={dp.sheetConfirmText}>Confirmar</Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

// ─── Main Screen ─────────────────────────────────────────────────────────────

export default function ConsultorioPublishScreen({ user }) {
  const navigation = useNavigation();
  const route = useRoute();
  const existingRoom = route.params?.room || null;
  const isEdit = !!existingRoom;

  const { resolvedTheme, isDark } = useAppTheme();
  const themeColors = getThemeColors(resolvedTheme);

  const [form, setForm] = useState(EMPTY_FORM);
  const [amenities, setAmenities] = useState([]);
  const [saving, setSaving] = useState(false);
  const scrollRef = useRef(null);

  // Populate form in edit mode
  useEffect(() => {
    if (!existingRoom) return;
    const r = existingRoom;
    setForm({
      title: r.title || '',
      neighborhood: r.neighborhood || '',
      address: r.address || '',
      description: r.description || '',
      price_per_module: r.price_per_module ? String(r.price_per_module) : '',
      price_per_day: r.price_per_day ? String(r.price_per_day) : '',
      price_per_week: r.price_per_week ? String(r.price_per_week) : '',
      modules_per_day: r.modules_per_day ? String(r.modules_per_day) : '',
      module_hours: r.module_hours ? String(r.module_hours) : '',
      available_from: r.available_from || '',
      available_to: r.available_to || '',
      photo1: (r.photos && r.photos[0]) || '',
      photo2: (r.photos && r.photos[1]) || '',
      photo3: (r.photos && r.photos[2]) || '',
    });
    setAmenities(r.amenities || []);
  }, [existingRoom]);

  function setField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function toggleAmenity(key) {
    setAmenities((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  }

  function buildPayload() {
    const photos = [form.photo1, form.photo2, form.photo3].filter(Boolean);
    return {
      nutritionist_id: user.id,
      title: form.title.trim(),
      neighborhood: form.neighborhood.trim(),
      address: form.address.trim(),
      description: form.description.trim(),
      price_per_module: form.price_per_module ? Number(form.price_per_module) : null,
      price_per_day: form.price_per_day ? Number(form.price_per_day) : null,
      price_per_week: form.price_per_week ? Number(form.price_per_week) : null,
      modules_per_day: form.modules_per_day ? Number(form.modules_per_day) : null,
      module_hours: form.module_hours ? Number(form.module_hours) : null,
      available_from: form.available_from || null,
      available_to: form.available_to || null,
      photos,
      amenities,
    };
  }

  async function handleSave() {
    if (!form.title.trim()) {
      showToast({ type: 'error', title: 'Falta el título', message: 'Ingresá un nombre para el consultorio.' });
      return;
    }
    if (!form.address.trim()) {
      showToast({ type: 'error', title: 'Falta la dirección', message: 'Ingresá la dirección del consultorio.' });
      return;
    }
    const hasSomePrice = form.price_per_module || form.price_per_day || form.price_per_week;
    if (!hasSomePrice) {
      showToast({ type: 'error', title: 'Falta el precio', message: 'Ingresá al menos un precio (módulo, día o semana).' });
      return;
    }

    setSaving(true);
    try {
      const payload = buildPayload();
      if (isEdit) {
        await apiRequest(`/consultorio-rooms/${existingRoom.id}`, { method: 'PUT', body: JSON.stringify(payload) });
        showToast({ type: 'success', title: 'Consultorio actualizado', message: 'Los cambios fueron guardados.' });
      } else {
        await apiRequest('/consultorio-rooms', { method: 'POST', body: JSON.stringify(payload) });
        showToast({ type: 'success', title: 'Consultorio publicado', message: 'Tu consultorio ya está disponible.' });
      }
      navigation.goBack();
    } catch (error) {
      showToast({
        type: 'error',
        title: 'No se pudo guardar',
        message: error instanceof Error ? error.message : 'Intentá nuevamente.',
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <SafeAreaView style={[s.root, { backgroundColor: themeColors.background }]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView ref={scrollRef} contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

          {/* Header */}
          <LinearGradient colors={themeColors.gradients.blue} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.header}>
            <View style={s.hCircle} />
            <View style={s.headerInner}>
              <View style={s.headerIcon}>
                <Ionicons name={isEdit ? 'create-outline' : 'add-circle-outline'} size={24} color="#fff" />
              </View>
              <View>
                <Text style={s.headerTitle}>{isEdit ? 'Editar consultorio' : 'Publicar consultorio'}</Text>
                <Text style={s.headerSub}>{isEdit ? 'Actualizá los datos de tu espacio' : 'Completá los datos de tu espacio'}</Text>
              </View>
            </View>
          </LinearGradient>

          {/* Basic info */}
          <AppCard style={[s.card, { borderColor: themeColors.border, borderWidth: isDark ? 1 : 0 }]}>
            <SectionTitle label="INFORMACIÓN BÁSICA" themeColors={themeColors} />

            <FieldLabel label="Nombre del consultorio" required themeColors={themeColors} />
            <StyledInput value={form.title} onChangeText={(v) => setField('title', v)} placeholder="Ej: Consultorio luminoso en Palermo" themeColors={themeColors} isDark={isDark} />

            <FieldLabel label="Barrio" themeColors={themeColors} />
            <StyledInput value={form.neighborhood} onChangeText={(v) => setField('neighborhood', v)} placeholder="Ej: Palermo, Belgrano, Recoleta..." themeColors={themeColors} isDark={isDark} />

            <FieldLabel label="Dirección" required themeColors={themeColors} />
            <StyledInput value={form.address} onChangeText={(v) => setField('address', v)} placeholder="Ej: Av. Santa Fe 1234, CABA" themeColors={themeColors} isDark={isDark} />

            <FieldLabel label="Descripción" themeColors={themeColors} />
            <StyledInput value={form.description} onChangeText={(v) => setField('description', v)} placeholder="Describí el espacio, sus características y qué lo hace especial..." multiline themeColors={themeColors} isDark={isDark} />
          </AppCard>

          {/* Pricing */}
          <AppCard style={[s.card, { borderColor: themeColors.border, borderWidth: isDark ? 1 : 0 }]}>
            <SectionTitle label="PRECIOS (ARS)" themeColors={themeColors} />
            <Text style={[s.pricingHint, { color: themeColors.gray }]}>Completá al menos un precio</Text>

            <View style={s.priceRow}>
              <View style={s.priceCol}>
                <FieldLabel label="Por módulo" themeColors={themeColors} />
                <StyledInput value={form.price_per_module} onChangeText={(v) => setField('price_per_module', v)} placeholder="0" keyboardType="numeric" themeColors={themeColors} isDark={isDark} />
              </View>
              <View style={s.priceCol}>
                <FieldLabel label="Por día" themeColors={themeColors} />
                <StyledInput value={form.price_per_day} onChangeText={(v) => setField('price_per_day', v)} placeholder="0" keyboardType="numeric" themeColors={themeColors} isDark={isDark} />
              </View>
              <View style={s.priceCol}>
                <FieldLabel label="Por semana" themeColors={themeColors} />
                <StyledInput value={form.price_per_week} onChangeText={(v) => setField('price_per_week', v)} placeholder="0" keyboardType="numeric" themeColors={themeColors} isDark={isDark} />
              </View>
            </View>

            <View style={s.priceRow}>
              <View style={s.priceCol}>
                <FieldLabel label="Módulos por día" themeColors={themeColors} />
                <StyledInput value={form.modules_per_day} onChangeText={(v) => setField('modules_per_day', v)} placeholder="Ej: 4" keyboardType="numeric" themeColors={themeColors} isDark={isDark} />
              </View>
              <View style={s.priceCol}>
                <FieldLabel label="Horas por módulo" themeColors={themeColors} />
                <StyledInput value={form.module_hours} onChangeText={(v) => setField('module_hours', v)} placeholder="Ej: 2" keyboardType="numeric" themeColors={themeColors} isDark={isDark} />
              </View>
            </View>
          </AppCard>

          {/* Availability */}
          <AppCard style={[s.card, { borderColor: themeColors.border, borderWidth: isDark ? 1 : 0 }]}>
            <SectionTitle label="DISPONIBILIDAD" themeColors={themeColors} />

            <View style={s.priceRow}>
              <View style={s.priceCol}>
                <FieldLabel label="Disponible desde" themeColors={themeColors} />
                <DatePickerField
                  value={form.available_from}
                  onChange={(v) => setField('available_from', v)}
                  placeholder="Seleccionar fecha"
                  themeColors={themeColors}
                  isDark={isDark}
                />
              </View>
              <View style={s.priceCol}>
                <FieldLabel label="Disponible hasta" themeColors={themeColors} />
                <DatePickerField
                  value={form.available_to}
                  onChange={(v) => setField('available_to', v)}
                  placeholder="Seleccionar fecha"
                  themeColors={themeColors}
                  isDark={isDark}
                />
              </View>
            </View>
          </AppCard>

          {/* Amenities */}
          <AppCard style={[s.card, { borderColor: themeColors.border, borderWidth: isDark ? 1 : 0 }]}>
            <SectionTitle label="SERVICIOS E INSTALACIONES" themeColors={themeColors} />
            <View style={s.amenitiesWrap}>
              {AMENITY_OPTIONS.map((item) => (
                <AmenityToggle
                  key={item.key}
                  item={item}
                  selected={amenities.includes(item.key)}
                  onToggle={() => toggleAmenity(item.key)}
                  themeColors={themeColors}
                  isDark={isDark}
                />
              ))}
            </View>
          </AppCard>

          {/* Photos */}
          <AppCard style={[s.card, { borderColor: themeColors.border, borderWidth: isDark ? 1 : 0 }]}>
            <SectionTitle label="FOTOS (URLs)" themeColors={themeColors} />
            <Text style={[s.pricingHint, { color: themeColors.gray }]}>Podés agregar hasta 3 fotos con URL</Text>

            <FieldLabel label="Foto 1" themeColors={themeColors} />
            <StyledInput value={form.photo1} onChangeText={(v) => setField('photo1', v)} placeholder="https://..." keyboardType="url" themeColors={themeColors} isDark={isDark} />

            <FieldLabel label="Foto 2" themeColors={themeColors} />
            <StyledInput value={form.photo2} onChangeText={(v) => setField('photo2', v)} placeholder="https://..." keyboardType="url" themeColors={themeColors} isDark={isDark} />

            <FieldLabel label="Foto 3" themeColors={themeColors} />
            <StyledInput value={form.photo3} onChangeText={(v) => setField('photo3', v)} placeholder="https://..." keyboardType="url" themeColors={themeColors} isDark={isDark} />
          </AppCard>

          {/* Save */}
          <View style={s.actions}>
            <PrimaryButton
              label={saving ? 'Guardando...' : isEdit ? 'Guardar cambios' : 'Publicar consultorio'}
              onPress={handleSave}
              disabled={saving}
              icon={<Ionicons name={isEdit ? 'save-outline' : 'cloud-upload-outline'} size={16} color="#fff" />}
              gradient={themeColors.gradients.blue}
            />
            <Pressable
              onPress={() => navigation.goBack()}
              style={({ pressed }) => [s.cancelBtn, { borderColor: themeColors.border }, pressed && { opacity: 0.7 }, Platform.OS === 'web' && { cursor: 'pointer' }]}
              accessibilityRole="button"
              accessibilityLabel="Cancelar"
            >
              <Text style={[s.cancelText, { color: themeColors.gray }]}>Cancelar</Text>
            </Pressable>
          </View>

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  scroll: { paddingBottom: 32 },

  // Header
  header: { paddingTop: 24, paddingBottom: 32, paddingHorizontal: 24, overflow: 'hidden' },
  hCircle: { position: 'absolute', width: 160, height: 160, borderRadius: 80, backgroundColor: 'rgba(255,255,255,0.07)', top: -50, right: -30 },
  headerInner: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  headerIcon: { width: 52, height: 52, borderRadius: 17, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 20, fontWeight: '900', color: '#fff' },
  headerSub: { fontSize: 13, color: 'rgba(255,255,255,0.82)', marginTop: 2 },

  // Card
  card: { marginHorizontal: 16, marginTop: 14, padding: 16 },

  // Section title
  sectionTitle: { fontSize: 11, fontWeight: '800', color: colors.gray, letterSpacing: 1, textTransform: 'uppercase', marginBottom: 14 },

  // Field
  fieldLabel: { fontSize: 13, fontWeight: '600', color: colors.darkMid, marginBottom: 6, marginTop: 10 },
  input: {
    borderWidth: 1.5,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: Platform.OS === 'web' ? 10 : 11,
    fontSize: 14,
    color: colors.dark,
    backgroundColor: colors.grayLight,
  },
  inputMultiline: { minHeight: 88, textAlignVertical: 'top', paddingTop: 10 },

  // Pricing
  pricingHint: { fontSize: 12, color: colors.gray, marginBottom: 8, marginTop: -4 },
  priceRow: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  priceCol: { flex: 1, minWidth: 100 },

  // Amenities
  amenitiesWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  amenityChip: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 12, paddingVertical: 8,
    borderRadius: radius.full, borderWidth: 1.5,
  },
  amenityLabel: { fontSize: 13 },

  // Actions
  actions: { marginHorizontal: 16, marginTop: 20, gap: 10 },
  cancelBtn: { alignItems: 'center', paddingVertical: 12, borderRadius: radius.md, borderWidth: 1.5 },
  cancelText: { fontSize: 14, fontWeight: '600' },
});

// DatePickerField styles
const dp = StyleSheet.create({
  // Trigger button
  trigger: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    borderWidth: 1.5, borderRadius: radius.md,
    paddingHorizontal: 12, paddingVertical: 11,
    minHeight: 46,
  },
  triggerText: { flex: 1, fontSize: 14 },

  // Modal overlay
  overlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center', alignItems: 'center',
  },
  sheet: {
    width: 308, borderRadius: 20, padding: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.25, shadowRadius: 32, elevation: 16,
  },

  // Navigation row
  navRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  navBtn: { padding: 6 },
  monthLabel: { fontSize: 15, fontWeight: '800' },

  // Day-of-week header
  dowRow: { flexDirection: 'row', marginBottom: 4 },
  dowText: { width: 40, textAlign: 'center', fontSize: 11, fontWeight: '700', textTransform: 'uppercase' },

  // Day grid
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: 40, height: 36, alignItems: 'center', justifyContent: 'center' },
  cellText: { fontSize: 13, fontWeight: '600' },

  // Bottom actions
  sheetActions: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 14 },
  sheetBtn: { paddingHorizontal: 12, paddingVertical: 8 },
  sheetBtnText: { fontSize: 14, fontWeight: '600' },
  sheetConfirm: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: radius.full },
  sheetConfirmText: { color: '#fff', fontSize: 14, fontWeight: '800' },
});
