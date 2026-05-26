// LabResultsScreen.js — Análisis clínicos del paciente
import { useCallback, useRef, useState } from 'react';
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
import { SkeletonCard } from '../components/ui/Skeleton';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmtDate(dateStr) {
  try {
    return new Date(dateStr + 'T12:00:00').toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' });
  } catch { return dateStr; }
}

// Parses reference_range strings like "70-100", "> 5", "< 120", "3.5 - 5.5"
function parseReferenceRange(refStr) {
  if (!refStr) return null;
  const s = String(refStr).trim();
  // Range: "70-100" or "3.5 - 5.5"
  const rangeMatch = s.match(/^([\d.,]+)\s*[-–]\s*([\d.,]+)$/);
  if (rangeMatch) {
    return { min: parseFloat(rangeMatch[1].replace(',', '.')), max: parseFloat(rangeMatch[2].replace(',', '.')) };
  }
  // Greater than: "> 5" or ">= 5"
  const gtMatch = s.match(/^>=?\s*([\d.,]+)$/);
  if (gtMatch) return { min: parseFloat(gtMatch[1].replace(',', '.')), max: Infinity };
  // Less than: "< 120" or "<= 120"
  const ltMatch = s.match(/^<=?\s*([\d.,]+)$/);
  if (ltMatch) return { min: -Infinity, max: parseFloat(ltMatch[1].replace(',', '.')) };
  return null;
}

function isOutOfRange(value, referenceRange) {
  const num = parseFloat(String(value).replace(',', '.'));
  if (isNaN(num)) return false;
  const range = parseReferenceRange(referenceRange);
  if (!range) return false;
  return num < range.min || num > range.max;
}

// ─── Parameter Evolution Chart ────────────────────────────────────────────────

function ParameterEvolutionChart({ results, themeColors, isDark }) {
  const [selectedParam, setSelectedParam] = useState(null);

  // Collect all unique parameter names across all results
  const allParams = [];
  const seen = new Set();
  (results || []).forEach((r) => {
    (r.lab_values || []).forEach((lv) => {
      if (lv.name && !seen.has(lv.name)) {
        seen.add(lv.name);
        allParams.push(lv.name);
      }
    });
  });

  if (allParams.length === 0) return null;

  const active = selectedParam || allParams[0];

  // Collect data points for the selected param, sorted by date
  const dataPoints = [];
  (results || []).forEach((r) => {
    const lv = (r.lab_values || []).find((v) => v.name === active);
    if (lv) {
      const num = parseFloat(String(lv.value).replace(',', '.'));
      if (!isNaN(num)) dataPoints.push({ date: r.date, value: num, unit: lv.unit, referenceRange: lv.reference_range });
    }
  });
  dataPoints.sort((a, b) => a.date.localeCompare(b.date));

  if (dataPoints.length < 2) {
    return (
      <View style={[evoStyles.card, { backgroundColor: themeColors.white, borderColor: themeColors.border, borderWidth: isDark ? 1 : 0 }]}>
        <Text style={[evoStyles.title, { color: themeColors.dark }]}>Evolución de parámetros</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={evoStyles.paramScroll}>
          {allParams.map((p) => (
            <Pressable
              key={p}
              style={[evoStyles.paramChip, { backgroundColor: p === active ? '#7C3AED' : (isDark ? '#1e1e1e' : '#F3F4F6'), borderColor: p === active ? '#7C3AED' : themeColors.border }]}
              onPress={() => setSelectedParam(p)}
            >
              <Text style={[evoStyles.paramChipText, { color: p === active ? '#fff' : themeColors.gray }]} numberOfLines={1}>{p}</Text>
            </Pressable>
          ))}
        </ScrollView>
        <Text style={[evoStyles.noDataText, { color: themeColors.grayMid }]}>Se necesitan al menos 2 registros para mostrar la evolución.</Text>
      </View>
    );
  }

  const values = dataPoints.map((d) => d.value);
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const range = maxVal - minVal || 1;
  const chartH = 80;
  const chartW = 280;
  const n = dataPoints.length;

  const pts = dataPoints.map((d, i) => ({
    x: n === 1 ? chartW / 2 : (i / (n - 1)) * chartW,
    y: chartH - ((d.value - minVal) / range) * (chartH - 8),
    ...d,
  }));

  const refRange = dataPoints[dataPoints.length - 1].referenceRange;
  const parsedRef = parseReferenceRange(refRange);

  return (
    <View style={[evoStyles.card, { backgroundColor: themeColors.white, borderColor: themeColors.border, borderWidth: isDark ? 1 : 0 }]}>
      <Text style={[evoStyles.title, { color: themeColors.dark }]}>Evolución de parámetros</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={evoStyles.paramScroll}>
        {allParams.map((p) => (
          <Pressable
            key={p}
            style={[evoStyles.paramChip, { backgroundColor: p === active ? '#7C3AED' : (isDark ? '#1e1e1e' : '#F3F4F6'), borderColor: p === active ? '#7C3AED' : themeColors.border }]}
            onPress={() => setSelectedParam(p)}
          >
            <Text style={[evoStyles.paramChipText, { color: p === active ? '#fff' : themeColors.gray }]} numberOfLines={1}>{p}</Text>
          </Pressable>
        ))}
      </ScrollView>

      <View style={evoStyles.chartWrap}>
        <View style={{ width: chartW, height: chartH }}>
          {pts.slice(0, -1).map((p, i) => {
            const next = pts[i + 1];
            const dx = next.x - p.x;
            const dy = next.y - p.y;
            const len = Math.sqrt(dx * dx + dy * dy);
            const angle = Math.atan2(dy, dx) * (180 / Math.PI);
            const outNow = isOutOfRange(p.value, p.referenceRange);
            const outNext = isOutOfRange(next.value, next.referenceRange);
            return (
              <View
                key={i}
                style={{
                  position: 'absolute',
                  left: p.x,
                  top: p.y - 1,
                  width: len,
                  height: 2,
                  backgroundColor: outNow || outNext ? '#EF4444' : '#7C3AED',
                  transformOrigin: 'left center',
                  transform: [{ rotate: `${angle}deg` }],
                  opacity: 0.8,
                }}
              />
            );
          })}
          {pts.map((p, i) => {
            const isLast = i === pts.length - 1;
            const out = isOutOfRange(p.value, p.referenceRange);
            const dotColor = out ? '#EF4444' : '#7C3AED';
            return (
              <View key={i}>
                <View
                  style={{
                    position: 'absolute',
                    left: p.x - (isLast ? 5 : 3),
                    top: p.y - (isLast ? 5 : 3),
                    width: isLast ? 10 : 6,
                    height: isLast ? 10 : 6,
                    borderRadius: isLast ? 5 : 3,
                    backgroundColor: dotColor,
                    borderWidth: isLast ? 2 : 0,
                    borderColor: themeColors.white,
                  }}
                />
                {isLast && (
                  <Text style={{ position: 'absolute', left: p.x - 20, top: p.y - 20, fontSize: 10, fontWeight: '800', color: dotColor, width: 40, textAlign: 'center' }}>
                    {p.value} {p.unit}
                  </Text>
                )}
              </View>
            );
          })}
        </View>
        <View style={{ height: 16, width: chartW, position: 'relative', marginTop: 4 }}>
          {pts.map((p, i) => {
            const showLabel = n <= 5 || i === 0 || i === n - 1;
            return showLabel ? (
              <Text
                key={i}
                style={{ position: 'absolute', left: Math.min(p.x - 18, chartW - 36), fontSize: 9, color: themeColors.grayMid, width: 36, textAlign: 'center' }}
                numberOfLines={1}
              >
                {new Date(p.date + 'T12:00:00').toLocaleDateString('es-AR', { day: 'numeric', month: 'short' })}
              </Text>
            ) : null;
          })}
        </View>
      </View>

      {parsedRef && (
        <Text style={[evoStyles.refText, { color: themeColors.gray }]}>
          Referencia: {refRange} · {dataPoints[dataPoints.length - 1].unit}
        </Text>
      )}
    </View>
  );
}

const evoStyles = StyleSheet.create({
  card: { marginHorizontal: 16, marginBottom: 12, borderRadius: 16, padding: 16, gap: 10 },
  title: { fontSize: 13, fontWeight: '700' },
  paramScroll: { flexGrow: 0 },
  paramChip: { borderWidth: 1, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5, marginRight: 6 },
  paramChipText: { fontSize: 12, fontWeight: '600' },
  chartWrap: { alignItems: 'center' },
  refText: { fontSize: 11, fontStyle: 'italic' },
  noDataText: { fontSize: 12, textAlign: 'center', paddingVertical: 8 },
});

// ─── Standard lab templates (nutritionist-focused) ────────────────────────────

function getLabTemplates(gender, age) {
  const isF = gender === 'Femenino';
  const isM = gender === 'Masculino';
  const isElderly = age != null && age >= 65;
  const isPostMenopause = isF && age != null && age >= 50;

  return [
    {
      id: 'hemograma',
      title: 'Hemograma completo',
      icon: 'water-outline',
      color: '#EF4444',
      values: [
        { name: 'Hemoglobina', unit: 'g/dL', reference_range: isF ? '12-16' : isM ? '13.5-17.5' : '12-17.5' },
        { name: 'Hematocrito', unit: '%', reference_range: isF ? '36-46' : isM ? '41-53' : '36-53' },
        { name: 'Glóbulos rojos', unit: 'mill/µL', reference_range: isF ? '3.8-5.2' : isM ? '4.5-5.9' : '3.8-5.9' },
        { name: 'Glóbulos blancos', unit: 'mil/µL', reference_range: '4.5-11' },
        { name: 'Plaquetas', unit: 'mil/µL', reference_range: '150-400' },
        { name: 'VCM', unit: 'fL', reference_range: '80-100' },
        { name: 'HCM', unit: 'pg', reference_range: '27-33' },
        { name: 'Ferritina', unit: 'ng/mL', reference_range: isM || isPostMenopause ? '30-400' : isF ? '12-150' : '12-400' },
        { name: 'Hierro sérico', unit: 'µg/dL', reference_range: '60-170' },
      ],
    },
    {
      id: 'lipidos',
      title: 'Perfil lipídico',
      icon: 'heart-outline',
      color: '#F59E0B',
      values: [
        { name: 'Colesterol total', unit: 'mg/dL', reference_range: '< 200' },
        { name: 'LDL', unit: 'mg/dL', reference_range: '< 130' },
        { name: 'HDL', unit: 'mg/dL', reference_range: isF ? '> 50' : '> 40' },
        { name: 'Triglicéridos', unit: 'mg/dL', reference_range: '< 150' },
        { name: 'VLDL', unit: 'mg/dL', reference_range: '< 30' },
        { name: 'Colesterol/HDL (ratio)', unit: '', reference_range: '< 5' },
      ],
    },
    {
      id: 'glucemia',
      title: 'Glucemia y metabolismo',
      icon: 'stats-chart-outline',
      color: '#10B981',
      values: [
        { name: 'Glucemia en ayunas', unit: 'mg/dL', reference_range: '70-100' },
        { name: 'HbA1c', unit: '%', reference_range: '< 5.7' },
        { name: 'Insulina basal', unit: 'µUI/mL', reference_range: '2-25' },
        { name: 'HOMA-IR', unit: '', reference_range: '< 2.5' },
        { name: 'Urea', unit: 'mg/dL', reference_range: isElderly ? '15-50' : '10-50' },
        { name: 'Creatinina', unit: 'mg/dL', reference_range: isF ? '0.5-1.1' : isM ? '0.7-1.3' : '0.5-1.3' },
        { name: 'Ácido úrico', unit: 'mg/dL', reference_range: isF ? '2.4-6.0' : isM ? '3.4-7.0' : '2.4-7.0' },
      ],
    },
    {
      id: 'tiroideo',
      title: 'Perfil tiroideo',
      icon: 'fitness-outline',
      color: '#8B5CF6',
      values: [
        { name: 'TSH', unit: 'µUI/mL', reference_range: isElderly ? '0.4-6.0' : '0.4-4.0' },
        { name: 'T4 libre', unit: 'ng/dL', reference_range: '0.8-1.9' },
        { name: 'T3 libre', unit: 'pg/mL', reference_range: '2.3-4.2' },
      ],
    },
    {
      id: 'vitaminas',
      title: 'Vitaminas y minerales',
      icon: 'leaf-outline',
      color: '#06B6D4',
      values: [
        { name: 'Vitamina D (25-OH)', unit: 'ng/mL', reference_range: '30-100' },
        { name: 'Vitamina B12', unit: 'pg/mL', reference_range: '200-900' },
        { name: 'Ácido fólico', unit: 'ng/mL', reference_range: '3-17' },
        { name: 'Zinc', unit: 'µg/dL', reference_range: '70-120' },
        { name: 'Magnesio', unit: 'mg/dL', reference_range: '1.7-2.2' },
        { name: 'Calcio', unit: 'mg/dL', reference_range: '8.5-10.5' },
        { name: 'Fósforo', unit: 'mg/dL', reference_range: '2.5-4.5' },
      ],
    },
    {
      id: 'hepatograma',
      title: 'Hepatograma',
      icon: 'analytics-outline',
      color: '#F97316',
      values: [
        { name: 'TGO (AST)', unit: 'U/L', reference_range: '10-40' },
        { name: 'TGP (ALT)', unit: 'U/L', reference_range: isF ? '7-35' : '7-56' },
        { name: 'GGT', unit: 'U/L', reference_range: isF ? '9-35' : '9-48' },
        { name: 'Fosfatasa alcalina', unit: 'U/L', reference_range: isElderly ? '44-200' : '44-147' },
        { name: 'Bilirrubina total', unit: 'mg/dL', reference_range: '0.2-1.2' },
        { name: 'Albúmina', unit: 'g/dL', reference_range: '3.5-5.0' },
        { name: 'Proteínas totales', unit: 'g/dL', reference_range: '6.3-8.2' },
      ],
    },
    {
      id: 'orina',
      title: 'Análisis de orina',
      icon: 'flask-outline',
      color: '#FBBF24',
      values: [
        { name: 'pH urinario', unit: '', reference_range: '4.5-8.0' },
        { name: 'Densidad', unit: '', reference_range: '1.010-1.030' },
        { name: 'Glucosa en orina', unit: '', reference_range: '' },
        { name: 'Proteínas en orina', unit: '', reference_range: '' },
        { name: 'Cetonas', unit: '', reference_range: '' },
        { name: 'Leucocitos', unit: '/campo', reference_range: '0-5' },
        { name: 'Hematíes', unit: '/campo', reference_range: '0-2' },
      ],
    },
  ];
}

function emptyForm() {
  return { title: '', date: new Date().toISOString().split('T')[0], notes: '', photo_url: null, lab_values: [] };
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function LabResultsScreen({ user, route }) {
  const { resolvedTheme, isDark } = useAppTheme();
  const themeColors = getThemeColors(resolvedTheme);
  const fileInputRef = useRef(null);

  // Route params: patientId (if viewing as nutritionist), otherwise it's the patient's own screen
  const { patientId, patientName, isNutritionist, patientAge: routeAge, patientGender: routeGender } = route?.params || {};
  const targetId = patientId || user?.id;
  const isReadOnly = !!isNutritionist && patientId !== user?.id;

  // Age and gender for reference ranges: from route params (nutritionist view) or own profile
  const patientGender = routeGender ?? user?.gender ?? null;
  const patientAge = routeAge ?? user?.age ?? null;
  const labTemplates = getLabTemplates(patientGender, patientAge);

  const [results, setResults] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingResult, setEditingResult] = useState(null);
  const [form, setForm] = useState(emptyForm());
  const [isSaving, setIsSaving] = useState(false);
  const [expandedId, setExpandedId] = useState(null);
  const [selectedTemplate, setSelectedTemplate] = useState(null);

  const load = useCallback(async () => {
    if (!targetId) return;
    setIsLoading(true);
    try {
      const data = await apiRequest(`/patients/${targetId}/lab-results`);
      setResults(data.results || []);
    } catch (err) {
      showToast({ type: 'error', title: 'No se pudieron cargar los análisis', message: err?.message });
    } finally {
      setIsLoading(false);
    }
  }, [targetId]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  // ─── Photo helpers ──────────────────────────────────────────────────────────

  const handlePickPhotoWeb = () => fileInputRef.current?.click();

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => { if (evt.target?.result) setForm((f) => ({ ...f, photo_url: evt.target.result })); };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handlePickPhotoNative = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') { Alert.alert('Permiso requerido', 'Necesitamos acceso a tu galería.'); return; }
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsEditing: true, quality: 0.8 });
      if (!result.canceled && result.assets?.[0]) {
        const manipulated = await ImageManipulator.manipulateAsync(result.assets[0].uri, [{ resize: { width: 800 } }], { compress: 0.8, format: ImageManipulator.SaveFormat.JPEG, base64: true });
        if (manipulated.base64) setForm((f) => ({ ...f, photo_url: `data:image/jpeg;base64,${manipulated.base64}` }));
      }
    } catch { showToast({ type: 'error', title: 'No se pudo seleccionar la foto' }); }
  };

  const handlePickPhoto = Platform.OS === 'web' ? handlePickPhotoWeb : handlePickPhotoNative;

  // ─── Form helpers ───────────────────────────────────────────────────────────

  const openAdd = () => {
    setEditingResult(null);
    setForm(emptyForm());
    setSelectedTemplate(null);
    setModalVisible(true);
  };

  const applyTemplate = (tpl) => {
    setSelectedTemplate(tpl.id);
    setForm((f) => ({
      ...f,
      title: f.title.trim() ? f.title : tpl.title,
      lab_values: tpl.values.map((v) => ({ name: v.name, value: '', unit: v.unit, reference_range: v.reference_range })),
    }));
  };

  const openEdit = (result) => {
    setEditingResult(result);
    setForm({
      title: result.title || '',
      date: result.date || new Date().toISOString().split('T')[0],
      notes: result.notes || '',
      photo_url: result.photo_url || null,
      lab_values: Array.isArray(result.lab_values) ? result.lab_values.map((v) => ({ ...v })) : [],
    });
    setModalVisible(true);
  };

  const addLabValue = () => {
    setForm((f) => ({
      ...f,
      lab_values: [...f.lab_values, { name: '', value: '', unit: '', reference_range: '' }],
    }));
  };

  const updateLabValue = (idx, field, val) => {
    setForm((f) => {
      const lv = f.lab_values.map((v, i) => i === idx ? { ...v, [field]: val } : v);
      return { ...f, lab_values: lv };
    });
  };

  const removeLabValue = (idx) => {
    setForm((f) => ({ ...f, lab_values: f.lab_values.filter((_, i) => i !== idx) }));
  };

  const handleSave = async () => {
    if (!form.title.trim()) { showToast({ type: 'error', title: 'El título es obligatorio' }); return; }
    setIsSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        date: form.date,
        notes: form.notes.trim() || null,
        photo_url: form.photo_url || null,
        lab_values: form.lab_values.filter((v) => v.name.trim()),
      };
      if (editingResult) {
        const data = await apiRequest(`/patients/${targetId}/lab-results/${editingResult.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        setResults((prev) => prev.map((r) => r.id === editingResult.id ? data.result : r));
        showToast({ type: 'success', title: 'Análisis actualizado' });
      } else {
        const data = await apiRequest(`/patients/${targetId}/lab-results`, {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setResults((prev) => [data.result, ...prev]);
        showToast({ type: 'success', title: 'Análisis registrado' });
      }
      setModalVisible(false);
    } catch (err) {
      showToast({ type: 'error', title: 'No se pudo guardar', message: err?.message });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = (result) => {
    const doDelete = async () => {
      try {
        await apiRequest(`/patients/${targetId}/lab-results/${result.id}`, { method: 'DELETE' });
        setResults((prev) => prev.filter((r) => r.id !== result.id));
        showToast({ type: 'success', title: 'Análisis eliminado' });
      } catch { showToast({ type: 'error', title: 'No se pudo eliminar' }); }
    };
    if (Platform.OS === 'web') {
      if (window.confirm('¿Eliminar este análisis?')) doDelete();
    } else {
      Alert.alert('Eliminar', '¿Eliminar este análisis?', [{ text: 'Cancelar', style: 'cancel' }, { text: 'Eliminar', style: 'destructive', onPress: doDelete }]);
    }
  };

  // ─── Render ─────────────────────────────────────────────────────────────────

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: themeColors.background }]}>
      {Platform.OS === 'web' && (
        <input ref={fileInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleFileChange} />
      )}

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <LinearGradient colors={themeColors.gradients.purple} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.header}>
          <View style={styles.hCircle} />
          <View style={styles.headerInner}>
            <View style={styles.headerIconWrap}>
              <Ionicons name="flask-outline" size={26} color="#fff" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.headerTitle}>
                {isReadOnly ? `Análisis de ${patientName || 'Paciente'}` : 'Mis Análisis Clínicos'}
              </Text>
              <Text style={styles.headerSub}>Resultados de laboratorio · Estudios médicos</Text>
            </View>
          </View>
          {!isReadOnly && (
            <Pressable style={styles.addBtn} onPress={openAdd}>
              <Ionicons name="add" size={18} color="#fff" />
              <Text style={styles.addBtnText}>Agregar análisis</Text>
            </Pressable>
          )}
        </LinearGradient>

        {isReadOnly && (
          <View style={[styles.readOnlyBanner, { backgroundColor: themeColors.primaryLight }]}>
            <Ionicons name="eye-outline" size={14} color={themeColors.primary} />
            <Text style={[styles.readOnlyText, { color: themeColors.primary }]}>Vista del nutricionista · Solo lectura</Text>
          </View>
        )}

        {isLoading ? (
          <>
            <SkeletonCard style={{ marginHorizontal: 16, marginBottom: 10 }} />
            <SkeletonCard style={{ marginHorizontal: 16, marginBottom: 10 }} />
          </>
        ) : results.length === 0 ? (
          <AppCard style={[styles.emptyCard, { backgroundColor: themeColors.white, borderColor: themeColors.border, borderWidth: isDark ? 1 : 0 }]}>
            <Ionicons name="flask-outline" size={48} color={themeColors.grayMid} />
            <Text style={[styles.emptyTitle, { color: themeColors.dark }]}>Sin análisis registrados</Text>
            <Text style={[styles.emptyDesc, { color: themeColors.gray }]}>
              {isReadOnly ? 'El paciente aún no cargó análisis.' : 'Podés cargar fotos de tus análisis o ingresar los valores manualmente.'}
            </Text>
            {!isReadOnly && (
              <Pressable style={[styles.emptyAddBtn, { backgroundColor: themeColors.primary }]} onPress={openAdd}>
                <Ionicons name="add" size={16} color="#fff" />
                <Text style={styles.emptyAddBtnText}>Agregar primer análisis</Text>
              </Pressable>
            )}
          </AppCard>
        ) : (
          <>
          <ParameterEvolutionChart results={results} themeColors={themeColors} isDark={isDark} />
          {results.map((result) => {
            const isExpanded = expandedId === result.id;
            const valueCount = Array.isArray(result.lab_values) ? result.lab_values.length : 0;
            const hasAlert = (result.lab_values || []).some((lv) => isOutOfRange(lv.value, lv.reference_range));
            return (
              <AppCard key={result.id} style={[styles.resultCard, { backgroundColor: themeColors.white, borderColor: hasAlert ? '#EF4444' : themeColors.border, borderWidth: hasAlert ? 1.5 : (isDark ? 1 : 0) }]}>
                <Pressable style={styles.resultHeader} onPress={() => setExpandedId(isExpanded ? null : result.id)}>
                  <View style={[styles.resultIconWrap, { backgroundColor: '#7C3AED20' }]}>
                    <Ionicons name="flask-outline" size={22} color="#7C3AED" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Text style={[styles.resultTitle, { color: themeColors.dark }]} numberOfLines={1}>{result.title}</Text>
                      {hasAlert && <Ionicons name="warning" size={14} color="#EF4444" />}
                    </View>
                    <Text style={[styles.resultMeta, { color: themeColors.gray }]}>
                      {fmtDate(result.date)}{valueCount > 0 ? ` · ${valueCount} valor${valueCount !== 1 ? 'es' : ''}` : ''}
                    </Text>
                  </View>
                  <View style={styles.resultActions}>
                    {!isReadOnly && (
                      <>
                        <Pressable style={[styles.actionBtn, { backgroundColor: themeColors.background }]} onPress={() => openEdit(result)}>
                          <Ionicons name="pencil-outline" size={15} color={themeColors.primary} />
                        </Pressable>
                        <Pressable style={[styles.actionBtn, { backgroundColor: '#FEF2F2' }]} onPress={() => handleDelete(result)}>
                          <Ionicons name="trash-outline" size={15} color={colors.error} />
                        </Pressable>
                      </>
                    )}
                    <Ionicons name={isExpanded ? 'chevron-up' : 'chevron-down'} size={18} color={themeColors.gray} />
                  </View>
                </Pressable>

                {isExpanded && (
                  <View style={[styles.resultBody, { borderTopColor: themeColors.border }]}>
                    {result.notes ? (
                      <Text style={[styles.resultNotes, { color: themeColors.darkMid }]}>{result.notes}</Text>
                    ) : null}
                    {result.photo_url ? (
                      <Image source={{ uri: result.photo_url }} style={styles.resultPhoto} resizeMode="contain" />
                    ) : null}
                    {valueCount > 0 && (
                      <View style={[styles.labValuesTable, { borderColor: themeColors.border }]}>
                        <View style={[styles.labValuesHeader, { backgroundColor: '#7C3AED15' }]}>
                          <Text style={[styles.lvHdr, { color: '#7C3AED', flex: 2 }]}>Parámetro</Text>
                          <Text style={[styles.lvHdr, { color: '#7C3AED', flex: 1 }]}>Valor</Text>
                          <Text style={[styles.lvHdr, { color: '#7C3AED', flex: 1 }]}>Unidad</Text>
                          <Text style={[styles.lvHdr, { color: '#7C3AED', flex: 2 }]}>Referencia</Text>
                        </View>
                        {result.lab_values.map((lv, idx) => {
                          const outOfRange = isOutOfRange(lv.value, lv.reference_range);
                          return (
                            <View key={idx} style={[styles.labValueRow, { borderTopColor: themeColors.border, backgroundColor: idx % 2 === 0 ? themeColors.white : (isDark ? '#1a1a1a' : '#F9FAFB') }]}>
                              <Text style={[styles.lvCell, { color: themeColors.dark, flex: 2, fontWeight: '600' }]} numberOfLines={2}>{lv.name}</Text>
                              <View style={[styles.lvValueWrap, { flex: 1 }]}>
                                {outOfRange && <Ionicons name="warning-outline" size={11} color="#EF4444" style={{ marginRight: 2 }} />}
                                <Text style={[styles.lvCell, { color: outOfRange ? '#EF4444' : '#7C3AED', fontWeight: '800' }]}>{lv.value}</Text>
                              </View>
                              <Text style={[styles.lvCell, { color: themeColors.gray, flex: 1 }]}>{lv.unit}</Text>
                              <Text style={[styles.lvCell, { color: themeColors.grayMid, flex: 2 }]}>{lv.reference_range}</Text>
                            </View>
                          );
                        })}
                      </View>
                    )}
                  </View>
                )}
              </AppCard>
            );
          })}
          </>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Add / Edit Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent onRequestClose={() => setModalVisible(false)}>
        <Pressable style={styles.modalOverlay} onPress={() => setModalVisible(false)}>
          <Pressable style={[styles.modalSheet, { backgroundColor: themeColors.white }]} onPress={() => {}}>
            <View style={[styles.modalHandle, { backgroundColor: themeColors.border }]} />
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.modalScroll}>
              <Text style={[styles.modalTitle, { color: themeColors.dark }]}>
                {editingResult ? 'Editar análisis' : 'Nuevo análisis clínico'}
              </Text>

              {/* Template picker — only when adding */}
              {!editingResult && (
                <View style={styles.templateSection}>
                  <View style={styles.templateSectionHeader}>
                    <Ionicons name="copy-outline" size={15} color="#7C3AED" />
                    <Text style={[styles.templateSectionTitle, { color: themeColors.darkMid }]}>Plantillas estándar</Text>
                  </View>
                  <Text style={[styles.templateHint, { color: themeColors.gray }]}>
                    Seleccioná una plantilla para pre-cargar los parámetros con valores de referencia, o completá manualmente.
                  </Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.templateScroll}>
                    {labTemplates.map((tpl) => {
                      const isActive = selectedTemplate === tpl.id;
                      return (
                        <Pressable
                          key={tpl.id}
                          style={[
                            styles.templateChip,
                            { borderColor: isActive ? tpl.color : themeColors.border, backgroundColor: isActive ? tpl.color + '18' : themeColors.background },
                          ]}
                          onPress={() => applyTemplate(tpl)}
                        >
                          <Ionicons name={tpl.icon} size={14} color={isActive ? tpl.color : themeColors.gray} />
                          <Text style={[styles.templateChipText, { color: isActive ? tpl.color : themeColors.gray }]}>{tpl.title}</Text>
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                  {selectedTemplate && (
                    <Pressable onPress={() => { setSelectedTemplate(null); setForm((f) => ({ ...f, lab_values: [] })); }}>
                      <Text style={[styles.templateClearText, { color: themeColors.grayMid }]}>✕ Limpiar plantilla</Text>
                    </Pressable>
                  )}
                </View>
              )}

              <Text style={[styles.fieldLabel, { color: themeColors.gray }]}>Título *</Text>
              <TextInput
                style={[styles.input, { borderColor: themeColors.border, backgroundColor: themeColors.background, color: themeColors.dark }]}
                placeholder="Ej: Análisis de sangre completo, Orina, Perfil tiroideo..."
                placeholderTextColor={themeColors.grayMid}
                value={form.title}
                onChangeText={(v) => setForm((f) => ({ ...f, title: v }))}
              />

              <Text style={[styles.fieldLabel, { color: themeColors.gray }]}>Fecha</Text>
              <TextInput
                style={[styles.input, { borderColor: themeColors.border, backgroundColor: themeColors.background, color: themeColors.dark }]}
                placeholder="AAAA-MM-DD"
                placeholderTextColor={themeColors.grayMid}
                value={form.date}
                onChangeText={(v) => setForm((f) => ({ ...f, date: v }))}
              />

              <Text style={[styles.fieldLabel, { color: themeColors.gray }]}>Notas (opcional)</Text>
              <TextInput
                style={[styles.textArea, { borderColor: themeColors.border, backgroundColor: themeColors.background, color: themeColors.dark }]}
                placeholder="Ej: En ayunas, post ejercicio, laboratorio central..."
                placeholderTextColor={themeColors.grayMid}
                multiline numberOfLines={3}
                value={form.notes}
                onChangeText={(v) => setForm((f) => ({ ...f, notes: v }))}
                textAlignVertical="top"
              />

              <Text style={[styles.fieldLabel, { color: themeColors.gray }]}>Foto (opcional)</Text>
              {form.photo_url ? (
                <View style={styles.photoPreviewWrap}>
                  <Image source={{ uri: form.photo_url }} style={styles.photoPreview} resizeMode="cover" />
                  <Pressable style={styles.removePhotoBtn} onPress={() => setForm((f) => ({ ...f, photo_url: null }))}>
                    <Ionicons name="close-circle" size={22} color={colors.error} />
                  </Pressable>
                </View>
              ) : (
                <Pressable style={[styles.photoPickBtn, { borderColor: themeColors.border, backgroundColor: themeColors.background }]} onPress={handlePickPhoto}>
                  <Ionicons name="camera-outline" size={20} color={themeColors.gray} />
                  <Text style={[styles.photoPickText, { color: themeColors.gray }]}>Agregar foto del análisis</Text>
                </Pressable>
              )}

              {/* Lab values */}
              <View style={styles.labSection}>
                <View style={styles.labSectionHeader}>
                  <Ionicons name="list-outline" size={16} color={themeColors.darkMid} />
                  <Text style={[styles.labSectionTitle, { color: themeColors.darkMid }]}>Valores del análisis (opcional)</Text>
                </View>
                {form.lab_values.map((lv, idx) => {
                  const out = lv.value !== '' && isOutOfRange(lv.value, lv.reference_range);
                  const inRange = lv.value !== '' && !out && lv.reference_range && parseReferenceRange(lv.reference_range);
                  return (
                    <View key={idx} style={[styles.lvRow, { borderColor: out ? '#EF4444' : themeColors.border, backgroundColor: out ? '#FEF2F2' : themeColors.background }]}>
                      <View style={styles.lvFields}>
                        <View style={styles.lvTopRow}>
                          <TextInput
                            style={[styles.lvInput, { borderColor: themeColors.border, color: themeColors.dark, flex: 2 }]}
                            placeholder="Parámetro"
                            placeholderTextColor={themeColors.grayMid}
                            value={lv.name}
                            onChangeText={(v) => updateLabValue(idx, 'name', v)}
                          />
                          <TextInput
                            style={[styles.lvInput, { borderColor: out ? '#EF4444' : themeColors.border, color: out ? '#EF4444' : themeColors.dark, fontWeight: lv.value ? '700' : '400', flex: 1 }]}
                            placeholder="Valor"
                            placeholderTextColor={themeColors.grayMid}
                            keyboardType="decimal-pad"
                            value={lv.value}
                            onChangeText={(v) => updateLabValue(idx, 'value', v)}
                          />
                          <TextInput
                            style={[styles.lvInput, { borderColor: themeColors.border, color: themeColors.gray, flex: 1 }]}
                            placeholder="Unidad"
                            placeholderTextColor={themeColors.grayMid}
                            value={lv.unit}
                            onChangeText={(v) => updateLabValue(idx, 'unit', v)}
                          />
                        </View>
                        <View style={styles.lvRefRow}>
                          <Ionicons name="information-circle-outline" size={11} color={out ? '#EF4444' : inRange ? '#10B981' : themeColors.grayMid} />
                          <Text style={[styles.lvRefLabel, { color: themeColors.grayMid }]}>Ref:</Text>
                          <TextInput
                            style={[styles.lvInput, { borderColor: themeColors.border, color: themeColors.gray, flex: 1, paddingVertical: 3 }]}
                            placeholder="ej: 70-100"
                            placeholderTextColor={themeColors.grayMid}
                            value={lv.reference_range}
                            onChangeText={(v) => updateLabValue(idx, 'reference_range', v)}
                          />
                          {out && <Text style={[styles.lvRefValue, { color: '#EF4444' }]}>Fuera de rango</Text>}
                          {inRange && <Text style={[styles.lvRefValue, { color: '#10B981' }]}>Normal</Text>}
                        </View>
                      </View>
                      <Pressable style={[styles.lvRemoveBtn, { backgroundColor: '#FEF2F2' }]} onPress={() => removeLabValue(idx)}>
                        <Ionicons name="close" size={14} color={colors.error} />
                      </Pressable>
                    </View>
                  );
                })}
                <Pressable style={[styles.addLvBtn, { borderColor: '#7C3AED', backgroundColor: '#7C3AED10' }]} onPress={addLabValue}>
                  <Ionicons name="add" size={16} color="#7C3AED" />
                  <Text style={[styles.addLvBtnText, { color: '#7C3AED' }]}>Agregar valor</Text>
                </Pressable>
              </View>

              {/* Actions */}
              <View style={styles.modalActions}>
                <Pressable
                  style={[styles.saveBtn, { backgroundColor: themeColors.primary }]}
                  onPress={handleSave}
                  disabled={isSaving}
                >
                  {isSaving ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <Text style={styles.saveBtnText}>{editingResult ? 'Guardar cambios' : 'Registrar análisis'}</Text>
                  )}
                </Pressable>
                <Pressable style={[styles.cancelBtn, { borderColor: themeColors.border }]} onPress={() => setModalVisible(false)}>
                  <Text style={[styles.cancelBtnText, { color: themeColors.darkMid }]}>Cancelar</Text>
                </Pressable>
              </View>
              <View style={{ height: 40 }} />
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 24 },

  header: { paddingTop: 24, paddingBottom: 24, paddingHorizontal: 24, overflow: 'hidden' },
  hCircle: { position: 'absolute', width: 200, height: 200, borderRadius: 100, backgroundColor: 'rgba(255,255,255,0.07)', top: -70, right: -50 },
  headerInner: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 14 },
  headerIconWrap: { width: 50, height: 50, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  headerTitle: { fontSize: 20, fontWeight: '900', color: '#fff' },
  headerSub: { fontSize: 12, color: 'rgba(255,255,255,0.85)', marginTop: 2 },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: radius.full, paddingHorizontal: 14, paddingVertical: 8 },
  addBtnText: { color: '#fff', fontSize: 13, fontWeight: '700' },

  readOnlyBanner: { flexDirection: 'row', alignItems: 'center', gap: 6, marginHorizontal: 16, marginTop: 10, marginBottom: 4, borderRadius: radius.full, paddingHorizontal: 12, paddingVertical: 7 },
  readOnlyText: { fontSize: 12, fontWeight: '600' },

  emptyCard: { marginHorizontal: 16, marginTop: 16, borderRadius: radius.xl, padding: 32, alignItems: 'center', gap: 10 },
  emptyTitle: { fontSize: 18, fontWeight: '800' },
  emptyDesc: { fontSize: 14, textAlign: 'center', lineHeight: 20 },
  emptyAddBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: radius.full, paddingHorizontal: 16, paddingVertical: 10, marginTop: 4 },
  emptyAddBtnText: { color: '#fff', fontSize: 14, fontWeight: '700' },

  resultCard: { marginHorizontal: 16, marginBottom: 8, borderRadius: radius.xl, overflow: 'hidden' },
  resultHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  resultIconWrap: { width: 42, height: 42, borderRadius: 13, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  resultTitle: { fontSize: 14, fontWeight: '700', marginBottom: 2 },
  resultMeta: { fontSize: 12 },
  resultActions: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  actionBtn: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },

  resultBody: { borderTopWidth: 1, padding: 14, gap: 10 },
  resultNotes: { fontSize: 13, lineHeight: 19, fontStyle: 'italic' },
  resultPhoto: { width: '100%', height: 220, borderRadius: radius.lg },

  labValuesTable: { borderWidth: 1, borderRadius: radius.lg, overflow: 'hidden' },
  labValuesHeader: { flexDirection: 'row', paddingHorizontal: 10, paddingVertical: 8 },
  lvHdr: { fontSize: 11, fontWeight: '800', textTransform: 'uppercase' },
  labValueRow: { flexDirection: 'row', paddingHorizontal: 10, paddingVertical: 8, borderTopWidth: StyleSheet.hairlineWidth },
  lvCell: { fontSize: 13 },
  lvValueWrap: { flexDirection: 'row', alignItems: 'center' },

  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modalSheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '90%', ...shadows.card },
  modalHandle: { width: 40, height: 4, borderRadius: 2, alignSelf: 'center', marginTop: 10, marginBottom: 4 },
  modalScroll: { paddingHorizontal: 20, paddingTop: 8 },
  modalTitle: { fontSize: 18, fontWeight: '900', marginBottom: 14 },

  fieldLabel: { fontSize: 12, fontWeight: '700', marginBottom: 6, marginTop: 10 },
  input: { borderWidth: 1.5, borderRadius: radius.lg, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14 },
  textArea: { borderWidth: 1.5, borderRadius: radius.lg, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, minHeight: 72 },

  photoPickBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1.5, borderStyle: 'dashed', borderRadius: radius.lg, paddingHorizontal: 16, paddingVertical: 12 },
  photoPickText: { fontSize: 14, fontWeight: '600' },
  photoPreviewWrap: { position: 'relative', borderRadius: radius.lg, overflow: 'hidden' },
  photoPreview: { width: '100%', height: 200, borderRadius: radius.lg },
  removePhotoBtn: { position: 'absolute', top: 8, right: 8, backgroundColor: 'rgba(255,255,255,0.9)', borderRadius: 12 },

  // Template picker
  templateSection: { marginBottom: 6, gap: 6, padding: 12, borderRadius: radius.lg, backgroundColor: '#7C3AED0A', borderWidth: 1, borderColor: '#7C3AED30' },
  templateSectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  templateSectionTitle: { fontSize: 13, fontWeight: '700' },
  templateHint: { fontSize: 11, lineHeight: 15 },
  templateScroll: { flexGrow: 0, marginTop: 2 },
  templateChip: { flexDirection: 'row', alignItems: 'center', gap: 5, borderWidth: 1.5, borderRadius: radius.full, paddingHorizontal: 10, paddingVertical: 6, marginRight: 6 },
  templateChipText: { fontSize: 12, fontWeight: '600' },
  templateClearText: { fontSize: 11, marginTop: 4, textAlign: 'right' },

  labSection: { marginTop: 10, gap: 8 },
  labSectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  labSectionTitle: { fontSize: 13, fontWeight: '700' },
  lvRow: { borderWidth: 1, borderRadius: radius.lg, padding: 8, flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  lvFields: { flex: 1, gap: 4 },
  lvTopRow: { flexDirection: 'row', gap: 4 },
  lvInput: { borderWidth: 1, borderRadius: radius.md, paddingHorizontal: 6, paddingVertical: 6, fontSize: 12 },
  lvRefRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  lvRefLabel: { fontSize: 10 },
  lvRefValue: { fontSize: 10, fontWeight: '700' },
  lvRemoveBtn: { width: 26, height: 26, borderRadius: 8, alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 2 },
  addLvBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1.5, borderStyle: 'dashed', borderRadius: radius.lg, paddingHorizontal: 12, paddingVertical: 10 },
  addLvBtnText: { fontSize: 13, fontWeight: '700' },

  modalActions: { gap: 10, marginTop: 16 },
  saveBtn: { borderRadius: radius.md, paddingVertical: 14, alignItems: 'center' },
  saveBtnText: { color: '#fff', fontSize: 15, fontWeight: '800' },
  cancelBtn: { borderWidth: 1.5, borderRadius: radius.md, paddingVertical: 12, alignItems: 'center' },
  cancelBtnText: { fontSize: 14, fontWeight: '700' },
});
