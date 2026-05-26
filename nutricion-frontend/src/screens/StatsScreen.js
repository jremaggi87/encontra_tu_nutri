// StatsScreen.js — Resumen y estadísticas de registro
import { useMemo, useCallback, useEffect, useState } from 'react';
import { gestationalWeekFromLmp } from '../services/pregnancy';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { apiRequest } from '../services/api';
import { getThemeColors, radius, shadows, spacing } from '../theme';
import { useAppTheme } from '../components/theme/AppThemeProvider';

// ── helpers ──────────────────────────────────────────────────────────────────

const WATER_GOAL_ML = 2000;
const FOOD_GOAL = 3; // main meals per day

function getWeekStart(date) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return d;
}

function addDays(date, n) {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

function isoDate(d) {
  return d.toISOString().split('T')[0];
}

function shortDay(dateStr) {
  return new Date(dateStr + 'T12:00:00').toLocaleDateString('es-AR', { weekday: 'short' }).slice(0, 3);
}

function shortDate(dateStr) {
  return new Date(dateStr + 'T12:00:00').toLocaleDateString('es-AR', { day: 'numeric', month: 'short' });
}

// ── Chart components ──────────────────────────────────────────────────────────

function BarChart({ days, getValue, getGoal, label, unit, color, themeColors }) {
  const values = days.map(getValue);
  const maxVal = Math.max(...values, getGoal ? getGoal() : 1, 1);
  const chartH = 72;

  return (
    <View style={styles.chartWrap}>
      <Text style={[styles.chartLabel, { color: themeColors.gray }]}>{label}</Text>
      <View style={styles.barsRow}>
        {days.map((d, i) => {
          const val = values[i];
          const goal = getGoal ? getGoal() : null;
          const pct = val / maxVal;
          const h = Math.max(4, Math.round(pct * chartH));
          const reachedGoal = goal !== null && val >= goal;
          return (
            <View key={d.date} style={styles.barCol}>
              {val > 0 && (
                <Text style={[styles.barVal, { color: reachedGoal ? themeColors.primary : themeColors.gray }]}>
                  {unit === 'ml' ? (val >= 1000 ? `${(val / 1000).toFixed(1)}L` : `${val}`) : val}
                </Text>
              )}
              <View style={[styles.barBg, { height: chartH, backgroundColor: themeColors.grayLight }]}>
                {goal !== null && (
                  <View style={[styles.goalLine, { bottom: Math.round((goal / maxVal) * chartH) - 1, borderColor: themeColors.grayMid }]} />
                )}
                <View style={[styles.barFill, { height: h, backgroundColor: reachedGoal ? color : themeColors.grayMid }]} />
              </View>
              <Text style={[styles.barDay, { color: themeColors.grayMid }]}>{shortDay(d.date)}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

function StatCard({ icon, title, value, subtitle, color, themeColors }) {
  return (
    <View style={[styles.statCard, { backgroundColor: themeColors.white, borderColor: themeColors.border }, shadows.sm]}>
      <View style={[styles.statIcon, { backgroundColor: color + '22' }]}>
        <Ionicons name={icon} size={20} color={color} />
      </View>
      <View style={styles.statInfo}>
        <Text style={[styles.statTitle, { color: themeColors.gray }]}>{title}</Text>
        <Text style={[styles.statValue, { color: themeColors.dark }]}>{value}</Text>
        {subtitle ? <Text style={[styles.statSub, { color: themeColors.grayMid }]}>{subtitle}</Text> : null}
      </View>
    </View>
  );
}

// ── Main screen ───────────────────────────────────────────────────────────────

export default function StatsScreen({ route, user }) {
  const { patientId, patientName, patientIsPregnant, patientLmpDate, patientPreGestationalWeightKg, patientHeightCm } = route.params || {};
  const isNutritionist = !!patientId && patientId !== user.id;
  const targetId = isNutritionist ? patientId : user.id;

  // Pregnancy data
  const pregnancyData = {
    isPregnant:             isNutritionist ? !!patientIsPregnant            : !!user.isPregnant,
    lmpDate:                isNutritionist ? patientLmpDate                 : user.lmpDate,
    preGestationalWeightKg: isNutritionist ? patientPreGestationalWeightKg  : user.preGestationalWeightKg,
    heightCm:               isNutritionist ? patientHeightCm                : user.heightCm,
  };

  const { resolvedTheme } = useAppTheme();
  const themeColors = useMemo(() => getThemeColors(resolvedTheme), [resolvedTheme]);

  const [period, setPeriod] = useState('week'); // 'week' | 'month'
  const [weekStart, setWeekStart] = useState(() => getWeekStart(new Date()));
  const [monthRef, setMonthRef] = useState(() => new Date());
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [latestWeight, setLatestWeight] = useState(null);

  // Fetch latest weight when pregnant
  useEffect(() => {
    if (!pregnancyData.isPregnant || !pregnancyData.preGestationalWeightKg) return;
    apiRequest(`/patients/${targetId}/weight`)
      .then((d) => {
        const sorted = (d.entries || []).sort((a, b) => b.date.localeCompare(a.date));
        setLatestWeight(sorted[0]?.weight_kg ?? null);
      })
      .catch(() => {});
  }, [targetId, pregnancyData.isPregnant, pregnancyData.preGestationalWeightKg]);

  const refDateStr = useMemo(() => {
    if (period === 'week') return isoDate(weekStart);
    return isoDate(monthRef);
  }, [period, weekStart, monthRef]);

  const load = useCallback(async () => {
    setIsLoading(true);
    try {
      const result = await apiRequest(`/patients/${targetId}/stats?period=${period}&date=${refDateStr}`);
      setData(result);
    } catch {
      // silently fail
    } finally {
      setIsLoading(false);
    }
  }, [targetId, period, refDateStr]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  function shiftPeriod(dir) {
    if (period === 'week') {
      setWeekStart((prev) => addDays(prev, dir * 7));
    } else {
      setMonthRef((prev) => {
        const d = new Date(prev);
        d.setMonth(d.getMonth() + dir);
        return d;
      });
    }
  }

  const periodLabel = useMemo(() => {
    if (!data) return '';
    if (period === 'week') {
      return `${shortDate(data.from)} – ${shortDate(data.to)}`;
    }
    return new Date(data.from + 'T12:00:00').toLocaleDateString('es-AR', { month: 'long', year: 'numeric' });
  }, [data, period]);

  // Summary stats
  const summary = useMemo(() => {
    if (!data) return null;
    const days = data.days || [];
    const daysWithFood = days.filter((d) => d.food_count >= FOOD_GOAL).length;
    const daysWithActivity = days.filter((d) => d.activity_count > 0).length;
    const daysWithWaterGoal = days.filter((d) => d.water_ml >= WATER_GOAL_ML).length;
    const totalMedTaken = days.reduce((s, d) => s + (d.medication_taken || 0), 0);
    const totalMedExpected = days.reduce((s, d) => s + (d.medication_total || 0), 0);
    const medPct = totalMedExpected > 0 ? Math.round((totalMedTaken / totalMedExpected) * 100) : null;
    const totalActivity = days.reduce((s, d) => s + d.activity_count, 0);
    const avgWater = days.length > 0 ? Math.round(days.reduce((s, d) => s + d.water_ml, 0) / days.length) : 0;
    const daysWithCalories = days.filter((d) => (d.calories_total || 0) > 0);
    const avgCalories = daysWithCalories.length > 0 ? Math.round(daysWithCalories.reduce((s, d) => s + (d.calories_total || 0), 0) / daysWithCalories.length) : null;
    return { daysWithFood, daysWithActivity, daysWithWaterGoal, medPct, totalActivity, avgWater, avgCalories, total: days.length };
  }, [data]);

  return (
    <View style={[styles.container, { backgroundColor: themeColors.background }]}>
      {/* Period controls */}
      <View style={[styles.controls, { backgroundColor: themeColors.white, borderBottomColor: themeColors.border }]}>
        <View style={[styles.segmented, { backgroundColor: themeColors.grayLight }]}>
          {['week', 'month'].map((p) => (
            <Pressable
              key={p}
              style={[styles.segBtn, period === p && { backgroundColor: themeColors.white }]}
              onPress={() => setPeriod(p)}
            >
              <Text style={[styles.segBtnText, { color: period === p ? themeColors.primary : themeColors.gray }]}>
                {p === 'week' ? 'Semana' : 'Mes'}
              </Text>
            </Pressable>
          ))}
        </View>
        <View style={styles.navRow}>
          <Pressable onPress={() => shiftPeriod(-1)} style={styles.navBtn}>
            <Ionicons name="chevron-back" size={20} color={themeColors.primary} />
          </Pressable>
          <Text style={[styles.periodLabel, { color: themeColors.dark }]}>{periodLabel}</Text>
          <Pressable onPress={() => shiftPeriod(1)} style={styles.navBtn}>
            <Ionicons name="chevron-forward" size={20} color={themeColors.primary} />
          </Pressable>
        </View>
      </View>

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={themeColors.primary} />
        </View>
      ) : !data || data.days.length === 0 ? (
        <View style={styles.center}>
          <Ionicons name="bar-chart-outline" size={48} color={themeColors.grayMid} />
          <Text style={[styles.emptyText, { color: themeColors.gray }]}>Sin registros en este período</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scroll}>
          {/* Gestational weight gain card */}
          {pregnancyData.isPregnant && pregnancyData.preGestationalWeightKg && pregnancyData.lmpDate && latestWeight != null && (() => {
            const w = gestationalWeekFromLmp(pregnancyData.lmpDate);
            if (!w) return null;
            const delta = latestWeight - pregnancyData.preGestationalWeightKg;
            // IOM band at current week (using normal as default; personalized if height available)
            let minWeekly = 0.35; let maxWeekly = 0.50; let bmiLabel = 'Peso normal';
            if (pregnancyData.heightCm) {
              const bmi = pregnancyData.preGestationalWeightKg / ((pregnancyData.heightCm / 100) ** 2);
              if (bmi < 18.5)      { minWeekly = 0.44; maxWeekly = 0.58; bmiLabel = 'Bajo peso'; }
              else if (bmi < 25)   { minWeekly = 0.35; maxWeekly = 0.50; bmiLabel = 'Peso normal'; }
              else if (bmi < 30)   { minWeekly = 0.23; maxWeekly = 0.33; bmiLabel = 'Sobrepeso'; }
              else                 { minWeekly = 0.17; maxWeekly = 0.27; bmiLabel = 'Obesidad'; }
            }
            const minGain = w <= 13 ? (w / 13) * 0.5  : 0.5  + (w - 13) * minWeekly;
            const maxGain = w <= 13 ? (w / 13) * 2.0  : 2.0  + (w - 13) * maxWeekly;
            const isInRange = delta >= minGain && delta <= maxGain;
            const isBelow   = delta < minGain;
            const statusColor = isInRange ? '#10B981' : '#F59E0B';
            const statusBg    = isInRange ? '#D1FAE520' : '#FEF9C3';
            return (
              <View style={[styles.gestCard, { backgroundColor: themeColors.white, borderColor: '#EC489940' }]}>
                <View style={styles.gestHeader}>
                  <Ionicons name="heart" size={16} color="#EC4899" />
                  <Text style={[styles.gestTitle, { color: themeColors.dark }]}>Embarazo · Sem. {w}</Text>
                  <View style={[styles.gestBadge, { backgroundColor: statusBg, borderColor: statusColor }]}>
                    <Text style={[styles.gestBadgeText, { color: statusColor }]}>
                      {isInRange ? 'En rango' : isBelow ? 'Por debajo' : 'Por encima'}
                    </Text>
                  </View>
                </View>
                <View style={styles.gestRow}>
                  <View style={styles.gestStat}>
                    <Text style={[styles.gestStatVal, { color: themeColors.primary }]}>{delta >= 0 ? '+' : ''}{delta.toFixed(1)} kg</Text>
                    <Text style={[styles.gestStatLabel, { color: themeColors.gray }]}>Ganancia total</Text>
                  </View>
                  <View style={[styles.gestDivider, { backgroundColor: themeColors.border }]} />
                  <View style={styles.gestStat}>
                    <Text style={[styles.gestStatVal, { color: themeColors.text }]}>{minGain.toFixed(1)}–{maxGain.toFixed(1)} kg</Text>
                    <Text style={[styles.gestStatLabel, { color: themeColors.gray }]}>Rango IOM ({bmiLabel})</Text>
                  </View>
                  <View style={[styles.gestDivider, { backgroundColor: themeColors.border }]} />
                  <View style={styles.gestStat}>
                    <Text style={[styles.gestStatVal, { color: themeColors.text }]}>{latestWeight} kg</Text>
                    <Text style={[styles.gestStatLabel, { color: themeColors.gray }]}>Peso actual</Text>
                  </View>
                </View>
              </View>
            );
          })()}

          {/* Summary cards */}
          {summary && (
            <View style={styles.summaryGrid}>
              <StatCard
                icon="water-outline"
                title="Hidratación"
                value={`${summary.daysWithWaterGoal}/${summary.total} días`}
                subtitle={`Promedio: ${summary.avgWater >= 1000 ? (summary.avgWater / 1000).toFixed(1) + 'L' : summary.avgWater + 'ml'}/día`}
                color={themeColors.blue}
                themeColors={themeColors}
              />
              <StatCard
                icon="walk-outline"
                title="Actividad"
                value={`${summary.daysWithActivity}/${summary.total} días`}
                subtitle={`${summary.totalActivity} actividades`}
                color={themeColors.orange}
                themeColors={themeColors}
              />
              <StatCard
                icon="restaurant-outline"
                title="Comidas"
                value={`${summary.daysWithFood}/${summary.total} días`}
                subtitle={`con ${FOOD_GOAL}+ comidas registradas`}
                color={themeColors.primary}
                themeColors={themeColors}
              />
              {summary.medPct !== null && (
                <StatCard
                  icon="medkit-outline"
                  title="Medicación"
                  value={`${summary.medPct}%`}
                  subtitle="adherencia"
                  color={themeColors.purple}
                  themeColors={themeColors}
                />
              )}
              {summary.avgCalories !== null && (
                <StatCard
                  icon="flame-outline"
                  title="Calorías"
                  value={`${summary.avgCalories} kcal`}
                  subtitle="promedio/día"
                  color="#F59E0B"
                  themeColors={themeColors}
                />
              )}
            </View>
          )}

          {/* Bar charts — only show for week (month has too many days) */}
          {period === 'week' && data.days.length > 0 && (
            <View style={[styles.chartCard, { backgroundColor: themeColors.white, borderColor: themeColors.border }]}>
              <Text style={[styles.chartCardTitle, { color: themeColors.dark }]}>Detalle por día</Text>
              <BarChart
                days={data.days}
                getValue={(d) => d.water_ml}
                getGoal={() => WATER_GOAL_ML}
                label="Agua (meta 2L)"
                unit="ml"
                color={themeColors.blue}
                themeColors={themeColors}
              />
              <View style={[styles.divider, { backgroundColor: themeColors.border }]} />
              <BarChart
                days={data.days}
                getValue={(d) => d.activity_count}
                getGoal={null}
                label="Actividades"
                unit="count"
                color={themeColors.orange}
                themeColors={themeColors}
              />
              <View style={[styles.divider, { backgroundColor: themeColors.border }]} />
              <BarChart
                days={data.days}
                getValue={(d) => d.food_count}
                getGoal={() => FOOD_GOAL}
                label={`Comidas (meta ${FOOD_GOAL})`}
                unit="count"
                color={themeColors.primary}
                themeColors={themeColors}
              />
              {data.days.some((d) => d.medication_total > 0) && (
                <>
                  <View style={[styles.divider, { backgroundColor: themeColors.border }]} />
                  <BarChart
                    days={data.days}
                    getValue={(d) => d.medication_adherence ?? 0}
                    getGoal={() => 100}
                    label="Medicación (%)"
                    unit="count"
                    color={themeColors.purple}
                    themeColors={themeColors}
                  />
                </>
              )}
              {data.days.some((d) => (d.calories_total || 0) > 0) && (
                <>
                  <View style={[styles.divider, { backgroundColor: themeColors.border }]} />
                  <BarChart
                    days={data.days}
                    getValue={(d) => d.calories_total || 0}
                    getGoal={null}
                    label="Calorías (kcal)"
                    unit="kcal"
                    color="#F59E0B"
                    themeColors={themeColors}
                  />
                </>
              )}
            </View>
          )}

          {/* Month: table view */}
          {period === 'month' && (
            <View style={[styles.monthTable, { backgroundColor: themeColors.white, borderColor: themeColors.border }]}>
              <Text style={[styles.chartCardTitle, { color: themeColors.dark }]}>Resumen del mes</Text>
              <View style={[styles.tableHeader, { borderBottomColor: themeColors.border }]}>
                <Text style={[styles.thDate, { color: themeColors.gray }]}>Día</Text>
                <Text style={[styles.thCell, { color: themeColors.blue }]}>Agua</Text>
                <Text style={[styles.thCell, { color: themeColors.orange }]}>Act.</Text>
                <Text style={[styles.thCell, { color: themeColors.primary }]}>Com.</Text>
                <Text style={[styles.thCell, { color: '#F59E0B' }]}>Kcal</Text>
                <Text style={[styles.thCell, { color: themeColors.purple }]}>Med.</Text>
              </View>
              {data.days.map((d) => {
                const hasData = d.water_ml > 0 || d.activity_count > 0 || d.food_count > 0 || d.medication_total > 0;
                return (
                  <View
                    key={d.date}
                    style={[
                      styles.tableRow,
                      { borderBottomColor: themeColors.border },
                      !hasData && { opacity: 0.4 },
                    ]}
                  >
                    <Text style={[styles.tdDate, { color: themeColors.dark }]}>{shortDate(d.date)}</Text>
                    <Text style={[styles.tdCell, { color: themeColors.blue }]}>
                      {d.water_ml >= 1000 ? `${(d.water_ml / 1000).toFixed(1)}L` : d.water_ml > 0 ? `${d.water_ml}ml` : '—'}
                    </Text>
                    <Text style={[styles.tdCell, { color: themeColors.orange }]}>
                      {d.activity_count > 0 ? d.activity_count : '—'}
                    </Text>
                    <Text style={[styles.tdCell, { color: themeColors.primary }]}>
                      {d.food_count > 0 ? d.food_count : '—'}
                    </Text>
                    <Text style={[styles.tdCell, { color: '#F59E0B' }]}>
                      {(d.calories_total || 0) > 0 ? Math.round(d.calories_total) : '—'}
                    </Text>
                    <Text style={[styles.tdCell, { color: themeColors.purple }]}>
                      {d.medication_total > 0 ? `${d.medication_adherence}%` : '—'}
                    </Text>
                  </View>
                );
              })}
            </View>
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  controls: { paddingHorizontal: spacing.md, paddingVertical: 10, gap: 10, borderBottomWidth: 1 },
  segmented: { flexDirection: 'row', borderRadius: radius.full, padding: 3 },
  segBtn: { flex: 1, alignItems: 'center', paddingVertical: 6, borderRadius: radius.full },
  segBtnText: { fontWeight: '700', fontSize: 13 },
  navRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  navBtn: { padding: 4 },
  periodLabel: { fontSize: 14, fontWeight: '600', textTransform: 'capitalize' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  emptyText: { fontSize: 14, textAlign: 'center' },
  scroll: { padding: spacing.md, gap: 16, paddingBottom: 40 },

  summaryGrid: { gap: 10 },
  statCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  statIcon: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  statInfo: { flex: 1 },
  statTitle: { fontSize: 12, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.4 },
  statValue: { fontSize: 17, fontWeight: '700' },
  statSub: { fontSize: 12 },

  chartCard: {
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.md,
    gap: 16,
  },
  chartCardTitle: { fontSize: 15, fontWeight: '700' },
  chartWrap: { gap: 8 },
  chartLabel: { fontSize: 12, fontWeight: '600' },
  barsRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 6 },
  barCol: { flex: 1, alignItems: 'center', gap: 4 },
  barVal: { fontSize: 10, fontWeight: '700' },
  barBg: { width: '100%', justifyContent: 'flex-end', borderRadius: 4, overflow: 'hidden' },
  goalLine: { position: 'absolute', left: 0, right: 0, borderTopWidth: 1, borderStyle: 'dashed' },
  barFill: { width: '100%', borderRadius: 4 },
  barDay: { fontSize: 10 },
  divider: { height: 1 },

  // Gestational card
  gestCard: { borderRadius: radius.lg, borderWidth: 1.5, padding: 14, gap: 10 },
  gestHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  gestTitle: { fontSize: 14, fontWeight: '700', flex: 1 },
  gestBadge: { borderWidth: 1, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 3 },
  gestBadgeText: { fontSize: 11, fontWeight: '700' },
  gestRow: { flexDirection: 'row', alignItems: 'center' },
  gestStat: { flex: 1, alignItems: 'center', gap: 3 },
  gestStatVal: { fontSize: 15, fontWeight: '800' },
  gestStatLabel: { fontSize: 10, textAlign: 'center' },
  gestDivider: { width: 1, height: 36, marginHorizontal: 4 },

  // Month table
  monthTable: { borderRadius: radius.lg, borderWidth: 1, overflow: 'hidden', gap: 0 },
  tableHeader: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  thDate: { flex: 2, fontSize: 11, fontWeight: '700', textTransform: 'uppercase' },
  thCell: { flex: 1, fontSize: 11, fontWeight: '700', textAlign: 'center', textTransform: 'uppercase' },
  tableRow: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  tdDate: { flex: 2, fontSize: 13 },
  tdCell: { flex: 1, fontSize: 13, textAlign: 'center', fontWeight: '600' },
});
