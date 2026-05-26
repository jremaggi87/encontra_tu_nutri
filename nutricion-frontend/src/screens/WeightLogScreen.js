// WeightLogScreen.js — Seguimiento de peso
import { useMemo, useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { apiRequest } from '../services/api';
import { gestationalWeekFromLmp, gestationalWeekAtDate } from '../services/pregnancy';
import { getThemeColors, radius, shadows, spacing } from '../theme';
import { useAppTheme } from '../components/theme/AppThemeProvider';

// ── IOM 2009 gestational weight gain ─────────────────────────────────────────

const IOM_BANDS = {
  underweight: { minWeekly: 0.44, maxWeekly: 0.58, firstTrimMin: 0.5, firstTrimMax: 2.0, label: 'Bajo peso (<18.5)' },
  normal:      { minWeekly: 0.35, maxWeekly: 0.50, firstTrimMin: 0.5, firstTrimMax: 2.0, label: 'Peso normal (18.5–25)' },
  overweight:  { minWeekly: 0.23, maxWeekly: 0.33, firstTrimMin: 0.5, firstTrimMax: 2.0, label: 'Sobrepeso (25–30)' },
  obese:       { minWeekly: 0.17, maxWeekly: 0.27, firstTrimMin: 0.5, firstTrimMax: 2.0, label: 'Obesidad (≥30)' },
};

function getBmiCategory(bmi) {
  if (bmi < 18.5) return 'underweight';
  if (bmi < 25) return 'normal';
  if (bmi < 30) return 'overweight';
  return 'obese';
}

// Sample the IOM band curve at every 2 weeks (weeks 0–40)
function buildBandCurve(band) {
  return Array.from({ length: 21 }, (_, i) => {
    const w = i * 2;
    const minGain = w <= 13 ? (w / 13) * band.firstTrimMin : band.firstTrimMin + (w - 13) * band.minWeekly;
    const maxGain = w <= 13 ? (w / 13) * band.firstTrimMax : band.firstTrimMax + (w - 13) * band.maxWeekly;
    return { week: w, min: minGain, max: maxGain };
  });
}

function GestationalChart({ entries, pregnancyData, themeColors }) {
  const { lmpDate, preGestationalWeightKg, heightCm } = pregnancyData;
  const gestationalWeek = gestationalWeekFromLmp(lmpDate);

  // Show setup prompt if missing required data
  if (!lmpDate || !preGestationalWeightKg) {
    return (
      <View style={[gStyles.card, { backgroundColor: themeColors.white, borderColor: '#EC489940' }]}>
        <View style={gStyles.header}>
          <Ionicons name="heart" size={14} color="#EC4899" />
          <Text style={[gStyles.title, { color: themeColors.dark }]}>Seguimiento gestacional</Text>
        </View>
        <View style={[gStyles.setupBanner, { backgroundColor: '#FDF2F8', borderColor: '#EC489940' }]}>
          <Ionicons name="information-circle" size={18} color="#EC4899" />
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={[gStyles.setupTitle, { color: '#9D174D' }]}>Completá tus datos de embarazo</Text>
            <Text style={[gStyles.setupText, { color: '#BE185D' }]}>
              Para ver el gráfico de ganancia gestacional necesitás cargar en tu perfil:{'\n'}
              {!lmpDate ? '• Fecha de última menstruación (FUM)\n' : ''}
              {!preGestationalWeightKg ? '• Peso pregestacional (kg)' : ''}
            </Text>
            <Text style={[gStyles.setupHint, { color: '#9D174D' }]}>
              Perfil → Datos de salud → Estoy embarazada
            </Text>
          </View>
        </View>
      </View>
    );
  }

  if (!gestationalWeek) return null;

  let bmiCategory = 'normal';
  if (heightCm) {
    const bmi = preGestationalWeightKg / ((heightCm / 100) ** 2);
    bmiCategory = getBmiCategory(bmi);
  }
  const band = IOM_BANDS[bmiCategory];
  const curve = buildBandCurve(band);

  const CW = 300; const CH = 100;
  const yMax = curve[curve.length - 1].max + 3;
  const yMin = -3;
  const yRange = yMax - yMin;
  const toX = (w) => (w / 40) * CW;
  const toY = (g) => CH - ((g - yMin) / yRange) * (CH - 4) - 2;

  const dataPoints = entries
    .map((e) => {
      const week = gestationalWeekAtDate(e.date, lmpDate);
      if (week == null || week < 0 || week > 42) return null;
      return { week, delta: e.weight_kg - preGestationalWeightKg, id: e.id };
    })
    .filter(Boolean)
    .sort((a, b) => a.week - b.week);

  const zeroY = toY(0);
  const curWeekX = Math.min(toX(gestationalWeek), CW);

  // Find closest band point to current week for status
  const bandAtCurrent = curve.reduce((prev, curr) =>
    Math.abs(curr.week - gestationalWeek) < Math.abs(prev.week - gestationalWeek) ? curr : prev
  );
  const latestDelta = dataPoints.length > 0 ? dataPoints[dataPoints.length - 1].delta : null;
  const isInRange = latestDelta != null && latestDelta >= bandAtCurrent.min && latestDelta <= bandAtCurrent.max;
  const isBelow   = latestDelta != null && latestDelta < bandAtCurrent.min;

  return (
    <View style={[gStyles.card, { backgroundColor: themeColors.white, borderColor: '#EC489940' }]}>
      <View style={gStyles.header}>
        <Ionicons name="heart" size={14} color="#EC4899" />
        <Text style={[gStyles.title, { color: themeColors.gray }]}>Ganancia gestacional · IOM 2009</Text>
      </View>

      {!heightCm && (
        <View style={gStyles.infoBanner}>
          <Ionicons name="information-circle-outline" size={13} color="#B45309" />
          <Text style={gStyles.infoText}>Completá tu talla en el perfil para bandas según tu IMC. Usando peso normal.</Text>
        </View>
      )}

      <View style={gStyles.chartWrap}>
        {/* Y-axis label */}
        <View style={{ flexDirection: 'row', alignSelf: 'flex-start', marginBottom: 2 }}>
          <Text style={{ fontSize: 9, color: themeColors.grayMid, transform: [{ rotate: '-90deg' }], width: 14, marginRight: 2 }}>↑</Text>
          <Text style={{ fontSize: 9, color: themeColors.grayMid }}>Ganancia (kg)</Text>
        </View>
        <View style={{ width: CW, height: CH, position: 'relative' }}>
          {/* Shaded band */}
          {curve.slice(0, -1).map((p, i) => {
            const next = curve[i + 1];
            const x = toX(p.week); const xn = toX(next.week);
            const top = Math.min(toY(p.max), toY(next.max));
            const bottom = Math.max(toY(p.min), toY(next.min));
            return (
              <View key={`b${i}`} style={{ position: 'absolute', left: x, top, width: xn - x + 0.5, height: Math.max(0, bottom - top), backgroundColor: '#EC489918' }} />
            );
          })}

          {/* Y-axis ticks */}
          {[0, 5, 10, 15].map((kg) => {
            const ty = toY(kg);
            if (ty < 0 || ty > CH) return null;
            return (
              <View key={`yt${kg}`}>
                <View style={{ position: 'absolute', left: 0, top: ty, width: CW, height: 0.5, backgroundColor: themeColors.borderLight || themeColors.border, opacity: 0.4 }} />
                <Text style={{ position: 'absolute', left: 2, top: ty - 8, fontSize: 8, color: themeColors.grayMid }}>{kg > 0 ? `+${kg}` : kg}</Text>
              </View>
            );
          })}

          {/* Zero line */}
          <View style={{ position: 'absolute', left: 0, top: zeroY, width: CW, height: 1, backgroundColor: themeColors.border }} />

          {/* Min/max band lines */}
          {['min', 'max'].map((side) =>
            curve.slice(0, -1).map((p, i) => {
              const next = curve[i + 1];
              const x1 = toX(p.week); const x2 = toX(next.week);
              const y1 = toY(p[side]); const y2 = toY(next[side]);
              const dx = x2 - x1; const dy = y2 - y1;
              const len = Math.sqrt(dx * dx + dy * dy);
              const angle = Math.atan2(dy, dx) * (180 / Math.PI);
              return (
                <View key={`${side}${i}`} style={{ position: 'absolute', left: x1, top: y1, width: len, height: 1.5, backgroundColor: '#EC4899', opacity: 0.5, transformOrigin: 'left center', transform: [{ rotate: `${angle}deg` }] }} />
              );
            })
          )}

          {/* Actual weight gain line */}
          {dataPoints.slice(0, -1).map((p, i) => {
            const next = dataPoints[i + 1];
            const x1 = toX(p.week); const x2 = toX(next.week);
            const y1 = toY(p.delta); const y2 = toY(next.delta);
            const dx = x2 - x1; const dy = y2 - y1;
            const len = Math.sqrt(dx * dx + dy * dy);
            const angle = Math.atan2(dy, dx) * (180 / Math.PI);
            return (
              <View key={`al${i}`} style={{ position: 'absolute', left: x1, top: y1, width: len, height: 2.5, backgroundColor: themeColors.primary, transformOrigin: 'left center', transform: [{ rotate: `${angle}deg` }] }} />
            );
          })}
          {dataPoints.map((p, i) => {
            const isLast = i === dataPoints.length - 1;
            const sz = isLast ? 10 : 6;
            return (
              <View key={`ad${p.id}`} style={{ position: 'absolute', left: toX(p.week) - sz / 2, top: toY(p.delta) - sz / 2, width: sz, height: sz, borderRadius: sz / 2, backgroundColor: themeColors.primary, borderWidth: isLast ? 2 : 0, borderColor: themeColors.white }} />
            );
          })}

          {/* Current week marker */}
          <View style={{ position: 'absolute', left: curWeekX, top: 0, width: 1.5, height: CH, backgroundColor: '#F59E0B', opacity: 0.8 }} />
        </View>

        {/* X-axis */}
        <View style={{ width: CW, height: 16, position: 'relative', marginTop: 4 }}>
          {[0, 10, 20, 30, 40].map((w) => (
            <Text key={w} style={{ position: 'absolute', left: toX(w) - 8, width: 16, textAlign: 'center', fontSize: 9, color: themeColors.grayMid }}>{w}</Text>
          ))}
        </View>
        <Text style={{ fontSize: 9, color: themeColors.grayMid, textAlign: 'center', marginTop: 2 }}>→ Semanas de gestación</Text>
      </View>

      {/* Legend */}
      <View style={gStyles.legend}>
        <View style={gStyles.legendItem}>
          <View style={{ width: 12, height: 3, backgroundColor: '#EC4899', opacity: 0.5, borderRadius: 1 }} />
          <Text style={[gStyles.legendText, { color: themeColors.gray }]}>Rango IOM · {band.label}</Text>
        </View>
        <View style={gStyles.legendItem}>
          <View style={{ width: 12, height: 3, backgroundColor: themeColors.primary, borderRadius: 1 }} />
          <Text style={[gStyles.legendText, { color: themeColors.gray }]}>Tu ganancia real</Text>
        </View>
        <View style={gStyles.legendItem}>
          <View style={{ width: 2, height: 10, backgroundColor: '#F59E0B', opacity: 0.8 }} />
          <Text style={[gStyles.legendText, { color: themeColors.gray }]}>Semana {gestationalWeek}</Text>
        </View>
      </View>

      {/* Status */}
      {latestDelta != null && (
        <View style={[gStyles.statusRow, { backgroundColor: isInRange ? '#D1FAE520' : '#FEF9C3' }]}>
          <Ionicons name={isInRange ? 'checkmark-circle' : 'alert-circle'} size={15} color={isInRange ? '#10B981' : '#F59E0B'} />
          <Text style={[gStyles.statusText, { color: isInRange ? '#065F46' : '#B45309' }]}>
            Ganancia: {latestDelta >= 0 ? '+' : ''}{latestDelta.toFixed(1)} kg — {isInRange ? 'dentro del rango' : isBelow ? 'por debajo del mínimo' : 'por encima del máximo'} recomendado (sem. {gestationalWeek})
          </Text>
        </View>
      )}
    </View>
  );
}

const gStyles = StyleSheet.create({
  card: { borderRadius: 16, borderWidth: 1.5, padding: 14, gap: 10 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  title: { fontSize: 13, fontWeight: '600', flex: 1 },
  infoBanner: { flexDirection: 'row', alignItems: 'flex-start', gap: 6, backgroundColor: '#FEF3C7', borderRadius: 8, padding: 8 },
  infoText: { fontSize: 11, color: '#B45309', flex: 1 },
  chartWrap: { alignItems: 'center', overflow: 'hidden' },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendText: { fontSize: 10 },
  statusRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 7, borderRadius: 8, padding: 9 },
  statusText: { fontSize: 12, fontWeight: '600', flex: 1 },
  setupBanner: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, borderRadius: 10, borderWidth: 1, padding: 12 },
  setupTitle: { fontSize: 13, fontWeight: '700', marginBottom: 2 },
  setupText: { fontSize: 12, lineHeight: 18 },
  setupHint: { fontSize: 11, fontWeight: '600', marginTop: 4 },
});

// ── helpers ──────────────────────────────────────────────────────────────────

function fmt(date) {
  return new Date(date + 'T12:00:00').toLocaleDateString('es-AR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function TrendChart({ entries, themeColors }) {
  if (!entries || entries.length < 2) return null;
  const sorted = [...entries].sort((a, b) => a.date.localeCompare(b.date));
  const weights = sorted.map((e) => e.weight_kg);
  const min = Math.min(...weights);
  const max = Math.max(...weights);
  const range = max - min || 1;
  const chartH = 80;
  const chartW = 280;
  const n = sorted.length;

  // compute (x, y) for each point
  const pts = sorted.map((e, i) => ({
    x: n === 1 ? chartW / 2 : (i / (n - 1)) * chartW,
    y: chartH - ((e.weight_kg - min) / range) * (chartH - 8),
    weight: e.weight_kg,
    date: e.date,
    id: e.id,
  }));

  // build SVG polyline points string
  const polyline = pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  const isLoss = sorted[sorted.length - 1].weight_kg < sorted[0].weight_kg;
  const diff = sorted[sorted.length - 1].weight_kg - sorted[0].weight_kg;

  return (
    <View style={[styles.chartCard, { backgroundColor: themeColors.white, borderColor: themeColors.border }]}>
      <Text style={[styles.chartTitle, { color: themeColors.gray }]}>Evolución de peso</Text>

      {/* SVG line chart via inline HTML in a View */}
      <View style={styles.svgContainer}>
        {/* Render as simple absolute-positioned dots + connecting lines using Views */}
        <View style={{ width: chartW, height: chartH }}>
          {pts.slice(0, -1).map((p, i) => {
            const next = pts[i + 1];
            const dx = next.x - p.x;
            const dy = next.y - p.y;
            const len = Math.sqrt(dx * dx + dy * dy);
            const angle = Math.atan2(dy, dx) * (180 / Math.PI);
            return (
              <View
                key={`line-${p.id}`}
                style={{
                  position: 'absolute',
                  left: p.x,
                  top: p.y - 1,
                  width: len,
                  height: 2,
                  backgroundColor: themeColors.primary,
                  transformOrigin: 'left center',
                  transform: [{ rotate: `${angle}deg` }],
                  opacity: 0.7,
                }}
              />
            );
          })}
          {pts.map((p, i) => {
            const isLast = i === pts.length - 1;
            return (
              <View
                key={`dot-${p.id}`}
                style={{
                  position: 'absolute',
                  left: p.x - (isLast ? 5 : 3),
                  top: p.y - (isLast ? 5 : 3),
                  width: isLast ? 10 : 6,
                  height: isLast ? 10 : 6,
                  borderRadius: isLast ? 5 : 3,
                  backgroundColor: isLast ? themeColors.primary : themeColors.primaryLight,
                  borderWidth: isLast ? 2 : 0,
                  borderColor: themeColors.white,
                }}
              />
            );
          })}
        </View>
        {/* X-axis date labels */}
        <View style={[styles.xLabels, { width: chartW }]}>
          {pts.map((p, i) => {
            const showLabel = n <= 6 || i === 0 || i === n - 1 || i % Math.ceil(n / 5) === 0;
            return showLabel ? (
              <Text
                key={`lbl-${p.id}`}
                style={[
                  styles.barDate,
                  {
                    position: 'absolute',
                    left: Math.min(p.x - 18, chartW - 36),
                    color: i === n - 1 ? themeColors.primary : themeColors.grayMid,
                    fontWeight: i === n - 1 ? '700' : '400',
                    width: 36,
                    textAlign: 'center',
                  },
                ]}
                numberOfLines={1}
              >
                {new Date(p.date + 'T12:00:00').toLocaleDateString('es-AR', { day: 'numeric', month: 'short' })}
              </Text>
            ) : null;
          })}
        </View>
      </View>

      <View style={styles.chartStats}>
        <View style={styles.statItem}>
          <Text style={[styles.statLabel, { color: themeColors.gray }]}>Inicio</Text>
          <Text style={[styles.statVal, { color: themeColors.dark }]}>{sorted[0].weight_kg} kg</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={[styles.statLabel, { color: themeColors.gray }]}>Actual</Text>
          <Text style={[styles.statVal, { color: themeColors.primary }]}>{sorted[sorted.length - 1].weight_kg} kg</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={[styles.statLabel, { color: themeColors.gray }]}>Cambio</Text>
          <Text style={[styles.statVal, { color: isLoss ? themeColors.success : themeColors.accent }]}>
            {diff > 0 ? '+' : ''}{diff.toFixed(1)} kg
          </Text>
        </View>
      </View>
    </View>
  );
}

// ── main screen ───────────────────────────────────────────────────────────────

export default function WeightLogScreen({ route, navigation, user }) {
  const {
    patientId, patientName,
    patientIsPregnant, patientLmpDate, patientPreGestationalWeightKg, patientHeightCm,
  } = route.params || {};
  const isNutritionist = !!patientId && patientId !== user.id;
  const targetId = isNutritionist ? patientId : user.id;
  const displayName = isNutritionist ? patientName || 'Paciente' : 'Mi peso';

  // Pregnancy data: from route params (nutritionist view) or own profile
  const pregnancyData = {
    isPregnant:             isNutritionist ? !!patientIsPregnant            : !!user.isPregnant,
    lmpDate:                isNutritionist ? patientLmpDate                 : user.lmpDate,
    preGestationalWeightKg: isNutritionist ? patientPreGestationalWeightKg  : user.preGestationalWeightKg,
    heightCm:               isNutritionist ? patientHeightCm                : user.heightCm,
  };

  const { resolvedTheme } = useAppTheme();
  const themeColors = useMemo(() => getThemeColors(resolvedTheme), [resolvedTheme]);

  const [entries, setEntries] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [weightInput, setWeightInput] = useState('');
  const [notesInput, setNotesInput] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await apiRequest(`/patients/${targetId}/weight`);
      setEntries(data.entries || []);
    } catch {
      // silently fail
    } finally {
      setIsLoading(false);
    }
  }, [targetId]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function handleSave() {
    const kg = parseFloat(weightInput.replace(',', '.'));
    if (!kg || isNaN(kg) || kg <= 0 || kg > 500) {
      Alert.alert('Error', 'Ingresá un peso válido en kg');
      return;
    }
    setIsSaving(true);
    try {
      const data = await apiRequest(`/patients/${targetId}/weight`, {
        method: 'POST',
        body: JSON.stringify({ weight_kg: kg, notes: notesInput.trim() || null }),
      });
      setEntries((prev) => [data.entry, ...prev].filter(Boolean));
      setShowModal(false);
      setWeightInput('');
      setNotesInput('');
    } catch {
      Alert.alert('Error', 'No se pudo guardar el peso');
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete(entry) {
    Alert.alert(
      'Eliminar registro',
      `¿Eliminás el registro de ${entry.weight_kg} kg del ${fmt(entry.date)}?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            setDeletingId(entry.id);
            try {
              await apiRequest(`/patients/${targetId}/weight/${entry.id}`, { method: 'DELETE' });
              setEntries((prev) => prev.filter((e) => e.id !== entry.id));
            } catch {
              Alert.alert('Error', 'No se pudo eliminar');
            } finally {
              setDeletingId(null);
            }
          },
        },
      ]
    );
  }

  const recentEntries = entries.slice(0, 10);

  return (
    <View style={[styles.container, { backgroundColor: themeColors.background }]}>
      {/* Header strip */}
      <View style={[styles.headerStrip, { backgroundColor: themeColors.white, borderBottomColor: themeColors.border }]}>
        <Text style={[styles.headerTitle, { color: themeColors.dark }]}>
          {isNutritionist ? `Peso de ${displayName}` : 'Seguimiento de peso'}
        </Text>
        {!isNutritionist && (
          <Pressable
            style={[styles.addBtn, { backgroundColor: themeColors.primary }]}
            onPress={() => setShowModal(true)}
          >
            <Ionicons name="add" size={20} color="#fff" />
            <Text style={styles.addBtnText}>Registrar</Text>
          </Pressable>
        )}
      </View>

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={themeColors.primary} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scroll}>
          {pregnancyData.isPregnant && (
            <GestationalChart entries={entries} pregnancyData={pregnancyData} themeColors={themeColors} />
          )}
          <TrendChart entries={recentEntries} themeColors={themeColors} />

          {entries.length === 0 ? (
            <View style={styles.empty}>
              <Ionicons name="scale-outline" size={48} color={themeColors.grayMid} />
              <Text style={[styles.emptyText, { color: themeColors.gray }]}>
                {isNutritionist
                  ? 'El paciente aún no registró su peso.'
                  : 'Aún no registraste tu peso.\nPresioná "Registrar" para empezar.'}
              </Text>
            </View>
          ) : (
            <View style={styles.listSection}>
              <Text style={[styles.sectionTitle, { color: themeColors.gray }]}>Historial</Text>
              {entries.map((e) => (
                <View
                  key={e.id}
                  style={[
                    styles.entryCard,
                    { backgroundColor: themeColors.white, borderColor: themeColors.border },
                    shadows.sm,
                  ]}
                >
                  <View style={[styles.entryIcon, { backgroundColor: themeColors.primaryLight }]}>
                    <Ionicons name="scale-outline" size={20} color={themeColors.primary} />
                  </View>
                  <View style={styles.entryInfo}>
                    <Text style={[styles.entryWeight, { color: themeColors.dark }]}>{e.weight_kg} kg</Text>
                    <Text style={[styles.entryDate, { color: themeColors.gray }]}>{fmt(e.date)}</Text>
                    {e.notes ? (
                      <Text style={[styles.entryNotes, { color: themeColors.grayMid }]}>{e.notes}</Text>
                    ) : null}
                  </View>
                  {!isNutritionist && (
                    deletingId === e.id ? (
                      <ActivityIndicator size="small" color={themeColors.accent} />
                    ) : (
                      <Pressable onPress={() => handleDelete(e)} style={styles.deleteBtn}>
                        <Ionicons name="trash-outline" size={18} color={themeColors.accent} />
                      </Pressable>
                    )
                  )}
                </View>
              ))}
            </View>
          )}
        </ScrollView>
      )}

      {/* Add modal */}
      <Modal visible={showModal} transparent animationType="fade">
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: themeColors.white }]}>
            <Text style={[styles.modalTitle, { color: themeColors.dark }]}>Registrar peso</Text>

            <Text style={[styles.fieldLabel, { color: themeColors.gray }]}>Peso (kg)</Text>
            <TextInput
              style={[styles.input, { borderColor: themeColors.border, color: themeColors.dark, backgroundColor: themeColors.background }]}
              placeholder="Ej: 72.5"
              placeholderTextColor={themeColors.grayMid}
              keyboardType="decimal-pad"
              value={weightInput}
              onChangeText={setWeightInput}
              autoFocus
            />

            <Text style={[styles.fieldLabel, { color: themeColors.gray }]}>Notas (opcional)</Text>
            <TextInput
              style={[styles.input, { borderColor: themeColors.border, color: themeColors.dark, backgroundColor: themeColors.background }]}
              placeholder="Ej: después de desayunar"
              placeholderTextColor={themeColors.grayMid}
              value={notesInput}
              onChangeText={setNotesInput}
            />

            <View style={styles.modalActions}>
              <Pressable
                style={[styles.cancelBtn, { borderColor: themeColors.border }]}
                onPress={() => { setShowModal(false); setWeightInput(''); setNotesInput(''); }}
              >
                <Text style={[styles.cancelBtnText, { color: themeColors.gray }]}>Cancelar</Text>
              </Pressable>
              <Pressable
                style={[styles.saveBtn, { backgroundColor: themeColors.primary }, isSaving && { opacity: 0.6 }]}
                onPress={handleSave}
                disabled={isSaving}
              >
                {isSaving ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text style={styles.saveBtnText}>Guardar</Text>
                )}
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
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
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.full,
  },
  addBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scroll: { padding: spacing.md, gap: 16, paddingBottom: 40 },

  // Chart
  chartCard: {
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.md,
    gap: 12,
  },
  chartTitle: { fontSize: 13, fontWeight: '600' },
  svgContainer: { alignItems: 'center', overflow: 'hidden' },
  xLabels: { height: 16, marginTop: 4, position: 'relative' },
  barDate: { fontSize: 9 },
  chartStats: { flexDirection: 'row', justifyContent: 'space-around' },
  statItem: { alignItems: 'center', gap: 2 },
  statLabel: { fontSize: 11 },
  statVal: { fontSize: 15, fontWeight: '700' },

  // List
  listSection: { gap: 10 },
  sectionTitle: { fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },
  entryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    padding: 12,
  },
  entryIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  entryInfo: { flex: 1, gap: 2 },
  entryWeight: { fontSize: 16, fontWeight: '700' },
  entryDate: { fontSize: 13 },
  entryNotes: { fontSize: 12, fontStyle: 'italic' },
  deleteBtn: { padding: 6 },

  // Empty
  empty: { alignItems: 'center', paddingVertical: 48, gap: 12 },
  emptyText: { textAlign: 'center', fontSize: 14, lineHeight: 22 },

  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: spacing.md },
  modalCard: { width: '100%', maxWidth: 400, borderRadius: radius.xl, padding: spacing.md, gap: 12 },
  modalTitle: { fontSize: 18, fontWeight: '700', marginBottom: 4 },
  fieldLabel: { fontSize: 13, fontWeight: '600' },
  input: {
    borderWidth: 1.5,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
  },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 4 },
  cancelBtn: { flex: 1, borderWidth: 1.5, borderRadius: radius.full, alignItems: 'center', paddingVertical: 11 },
  cancelBtnText: { fontWeight: '600', fontSize: 14 },
  saveBtn: { flex: 1, borderRadius: radius.full, alignItems: 'center', paddingVertical: 11 },
  saveBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
});
