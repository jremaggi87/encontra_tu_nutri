import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { apiRequest } from '../services/api';
import { showToast } from '../services/feedback';
import { getHttpErrorState } from '../services/httpErrors';
import { colors, getThemeColors, radius } from '../theme';
import { useAppTheme } from '../components/theme/AppThemeProvider';
import AppCard from '../components/ui/AppCard';
import DatePickerInput from '../components/ui/DatePickerInput';
import EmptyState from '../components/ui/EmptyState';
import PrimaryButton from '../components/ui/PrimaryButton';
import SubscriptionGate from '../components/ui/SubscriptionGate';

const PAYMENT_STATUS_OPTIONS = [
  { value: 'pending', label: 'Pendiente', color: '#F59E0B', icon: 'time-outline' },
  { value: 'paid', label: 'Pagado', color: '#22C55E', icon: 'checkmark-circle-outline' },
  { value: 'failed', label: 'Falló', color: '#EF4444', icon: 'close-circle-outline' },
  { value: 'cancelled', label: 'Cancelado', color: '#6B7280', icon: 'remove-circle-outline' },
];

const statusLabelMap = {
  pending: 'Pendiente',
  paid: 'Pagado',
  failed: 'Falló',
  cancelled: 'Cancelado',
  untracked: 'Sin registrar',
};

const statusColorMap = {
  pending: '#F59E0B',
  paid: '#22C55E',
  failed: '#EF4444',
  cancelled: '#6B7280',
  untracked: '#94A3B8',
};

const DEFAULT_EXPENSE_CATEGORIES = ['Alquiler', 'Servicios', 'Materiales', 'Marketing', 'Equipamiento', 'Otro'];
const DEFAULT_INCOME_CATEGORIES = ['Consulta', 'Plan nutricional', 'Seguimiento', 'Transferencia', 'Efectivo', 'Otro'];
const STORAGE_EXPENSE_CATS = 'finance_expense_categories';
const STORAGE_INCOME_CATS = 'finance_income_categories';

const isValidDateOnly = (value) => /^\d{4}-\d{2}-\d{2}$/.test((value || '').trim());

const formatCurrencyAr = (value) =>
  new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(
    Number(value || 0)
  );

const formatDateTimeAr = (iso) => {
  if (!iso) return 'Sin fecha';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return 'Sin fecha';
  return parsed.toLocaleString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

function ActionPressable({ style, children, accessibilityRole = 'button', focusBorderColor = '#111827', ...props }) {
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

function SummaryCard({ icon, label, value, color, themeColors, isDark }) {
  return (
    <AppCard
      style={[
        styles.summaryCard,
        {
          backgroundColor: themeColors.white,
          borderColor: themeColors.border,
          borderWidth: isDark ? 1 : 0,
        },
      ]}
    >
      <Ionicons name={icon} size={18} color={color} />
      <Text style={[styles.summaryValue, { color }]}>{value}</Text>
      <Text style={[styles.summaryLabel, { color: themeColors.gray }]}>{label}</Text>
    </AppCard>
  );
}

function NutritionistFinanceScreenInner({ user }) {
  const navigation = useNavigation();
  const { resolvedTheme, isDark } = useAppTheme();
  const themeColors = getThemeColors(resolvedTheme);
  const focusBorderColor = isDark ? themeColors.darkMid : '#111827';
  const { width } = useWindowDimensions();
  const contentMaxWidth = width >= 1280 ? 1060 : width >= 1024 ? 940 : '100%';

  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [summary, setSummary] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [updatingPaymentId, setUpdatingPaymentId] = useState(null);

  const [expenseTitle, setExpenseTitle] = useState('');
  const [expenseCategory, setExpenseCategory] = useState('');
  const [expenseAmount, setExpenseAmount] = useState('');
  const [expenseDate, setExpenseDate] = useState('');
  const [expenseNotes, setExpenseNotes] = useState('');
  const [isSavingExpense, setIsSavingExpense] = useState(false);
  const [deletingExpenseId, setDeletingExpenseId] = useState(null);

  const [incomeTitle, setIncomeTitle] = useState('');
  const [incomeCategory, setIncomeCategory] = useState('');
  const [incomeAmount, setIncomeAmount] = useState('');
  const [incomeDate, setIncomeDate] = useState('');
  const [incomeNotes, setIncomeNotes] = useState('');
  const [isSavingIncome, setIsSavingIncome] = useState(false);
  const [deletingIncomeId, setDeletingIncomeId] = useState(null);
  const [isExportingPdf, setIsExportingPdf] = useState(false);

  const [expenseCategories, setExpenseCategories] = useState(DEFAULT_EXPENSE_CATEGORIES);
  const [incomeCategories, setIncomeCategories] = useState(DEFAULT_INCOME_CATEGORIES);
  const [newExpenseCatInput, setNewExpenseCatInput] = useState('');
  const [newIncomeCatInput, setNewIncomeCatInput] = useState('');

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_EXPENSE_CATS).then((raw) => {
      if (raw) {
        try {
          const custom = JSON.parse(raw);
          if (Array.isArray(custom) && custom.length > 0) {
            setExpenseCategories([...new Set([...DEFAULT_EXPENSE_CATEGORIES, ...custom])]);
          }
        } catch (_) { /* ignore */ }
      }
    });
    AsyncStorage.getItem(STORAGE_INCOME_CATS).then((raw) => {
      if (raw) {
        try {
          const custom = JSON.parse(raw);
          if (Array.isArray(custom) && custom.length > 0) {
            setIncomeCategories([...new Set([...DEFAULT_INCOME_CATEGORIES, ...custom])]);
          }
        } catch (_) { /* ignore */ }
      }
    });
  }, []);

  const addExpenseCategory = async () => {
    const cat = newExpenseCatInput.trim();
    if (!cat || expenseCategories.includes(cat)) { setNewExpenseCatInput(''); return; }
    const updated = [...expenseCategories, cat];
    setExpenseCategories(updated);
    setNewExpenseCatInput('');
    const custom = updated.filter((c) => !DEFAULT_EXPENSE_CATEGORIES.includes(c));
    await AsyncStorage.setItem(STORAGE_EXPENSE_CATS, JSON.stringify(custom));
  };

  const addIncomeCategory = async () => {
    const cat = newIncomeCatInput.trim();
    if (!cat || incomeCategories.includes(cat)) { setNewIncomeCatInput(''); return; }
    const updated = [...incomeCategories, cat];
    setIncomeCategories(updated);
    setNewIncomeCatInput('');
    const custom = updated.filter((c) => !DEFAULT_INCOME_CATEGORIES.includes(c));
    await AsyncStorage.setItem(STORAGE_INCOME_CATS, JSON.stringify(custom));
  };

  const buildQueryString = () => {
    const params = new URLSearchParams();
    if (fromDate.trim()) params.append('from', fromDate.trim());
    if (toDate.trim()) params.append('to', toDate.trim());
    const serialized = params.toString();
    return serialized ? `?${serialized}` : '';
  };

  const toastError = (title, message) => showToast({ type: 'error', title, message });
  const toastSuccess = (title, message) => showToast({ type: 'success', title, message });

  const loadSummary = useCallback(async ({ silent = false } = {}) => {
    if (user?.userType !== 'nutritionist' || !user?.id) return;
    if (fromDate.trim() && !isValidDateOnly(fromDate)) {
      toastError('Fecha inválida', 'from debe tener formato YYYY-MM-DD');
      return;
    }
    if (toDate.trim() && !isValidDateOnly(toDate)) {
      toastError('Fecha inválida', 'to debe tener formato YYYY-MM-DD');
      return;
    }

    if (silent) {
      setRefreshing(true);
    } else {
      setIsLoading(true);
    }
    try {
      setLoadError(null);
      const data = await apiRequest(
        `/nutritionists/${user.id}/finance/summary${buildQueryString()}`
      );
      setSummary(data);
    } catch (error) {
      setLoadError(getHttpErrorState(error, 'No se pudo cargar el panel financiero'));
      toastError(
        'Error financiero',
        error instanceof Error ? error.message : 'Intentá nuevamente.'
      );
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, [fromDate, toDate, user?.id, user?.userType]);

  useFocusEffect(
    useCallback(() => {
      loadSummary();
    }, [loadSummary])
  );

  const appointmentPayments = summary?.appointmentPayments || [];
  const expenses = summary?.expenses || [];
  const manualIncomes = summary?.manualIncomes || [];
  const totals = summary?.totals || {
    paidIncome: 0,
    pendingIncome: 0,
    expenses: 0,
    net: 0,
    paidAppointments: 0,
    pendingAppointments: 0,
  };

  const topAppointmentPayments = useMemo(() => appointmentPayments.slice(0, 24), [appointmentPayments]);

  const resetIncomeForm = () => {
    setIncomeTitle('');
    setIncomeCategory('');
    setIncomeAmount('');
    setIncomeDate('');
    setIncomeNotes('');
  };

  const createIncome = async () => {
    if (!incomeTitle.trim()) { toastError('Ingresos', 'Ingresá un título.'); return; }
    const amount = Number(incomeAmount || 0);
    if (!Number.isFinite(amount) || amount <= 0) { toastError('Ingresos', 'El monto debe ser mayor que 0.'); return; }
    if (!isValidDateOnly(incomeDate.trim())) { toastError('Ingresos', 'La fecha debe tener formato YYYY-MM-DD.'); return; }
    setIsSavingIncome(true);
    try {
      await apiRequest(`/nutritionists/${user.id}/finance/incomes`, {
        method: 'POST',
        body: JSON.stringify({
          title: incomeTitle.trim(),
          category: incomeCategory.trim() || null,
          amount,
          incomeDate: incomeDate.trim(),
          notes: incomeNotes.trim() || null,
        }),
      });
      toastSuccess('Ingresos', 'Ingreso registrado.');
      resetIncomeForm();
      await loadSummary({ silent: true });
    } catch (error) {
      toastError('No se pudo guardar', error instanceof Error ? error.message : 'Intentá nuevamente.');
    } finally {
      setIsSavingIncome(false);
    }
  };

  const deleteIncome = async (incomeId) => {
    setDeletingIncomeId(incomeId);
    try {
      await apiRequest(`/nutritionists/${user.id}/finance/incomes/${incomeId}`, { method: 'DELETE' });
      toastSuccess('Ingresos', 'Ingreso eliminado.');
      await loadSummary({ silent: true });
    } catch (error) {
      toastError('No se pudo eliminar', error instanceof Error ? error.message : 'Intentá nuevamente.');
    } finally {
      setDeletingIncomeId(null);
    }
  };

  const exportPdf = async () => {
    setIsExportingPdf(true);
    try {
      const rangeLabel = fromDate || toDate ? `${fromDate || '…'} – ${toDate || '…'}` : 'Todo el tiempo';
      const rows = (apt) => `<tr><td>${apt.patient_name || 'Paciente'}</td><td>${(apt.start_time || '').slice(0, 10)}</td><td>${formatCurrencyAr(apt.amount)}</td><td>${statusLabelMap[apt.payment_status] || apt.payment_status}</td></tr>`;
      const incomeRows = manualIncomes.map((i) => `<tr><td>${i.title}</td><td>${(i.income_date || '').slice(0, 10)}</td><td>${i.category || '-'}</td><td style="color:#16A34A">${formatCurrencyAr(i.amount)}</td></tr>`).join('');
      const expenseRows = expenses.map((e) => `<tr><td>${e.title}</td><td>${(e.expense_date || '').slice(0, 10)}</td><td>${e.category || '-'}</td><td style="color:#EF4444">${formatCurrencyAr(e.amount)}</td></tr>`).join('');

      const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Resumen Financiero</title>
<style>body{font-family:sans-serif;padding:24px;color:#111}h1{font-size:22px;margin-bottom:4px}h2{font-size:15px;margin:20px 0 6px;color:#374151}
.sub{color:#6B7280;font-size:13px;margin-bottom:20px}
table{width:100%;border-collapse:collapse;margin-bottom:16px;font-size:13px}
th{background:#F3F4F6;text-align:left;padding:7px 10px;font-size:11px;text-transform:uppercase;letter-spacing:.5px}
td{padding:6px 10px;border-bottom:1px solid #E5E7EB}
.totals{display:flex;gap:16px;flex-wrap:wrap;margin-bottom:20px}
.t-card{background:#F9FAFB;border:1px solid #E5E7EB;border-radius:8px;padding:12px 16px;min-width:130px}
.t-label{font-size:11px;color:#6B7280;text-transform:uppercase;letter-spacing:.5px}
.t-val{font-size:18px;font-weight:900;margin-top:4px}
.green{color:#16A34A}.red{color:#EF4444}.orange{color:#D97706}
</style></head><body>
<h1>Resumen Financiero</h1><p class="sub">Período: ${rangeLabel} · Generado el ${new Date().toLocaleDateString('es-AR')}</p>
<div class="totals">
  <div class="t-card"><div class="t-label">Ingresos cobrados</div><div class="t-val green">${formatCurrencyAr(totals.paidIncome)}</div></div>
  <div class="t-card"><div class="t-label">Pendiente</div><div class="t-val orange">${formatCurrencyAr(totals.pendingIncome)}</div></div>
  <div class="t-card"><div class="t-label">Gastos</div><div class="t-val red">${formatCurrencyAr(totals.expenses)}</div></div>
  <div class="t-card"><div class="t-label">Balance neto</div><div class="t-val ${Number(totals.net) >= 0 ? 'green' : 'red'}">${formatCurrencyAr(totals.net)}</div></div>
</div>
<h2>Turnos (${appointmentPayments.length})</h2>
<table><thead><tr><th>Paciente</th><th>Fecha</th><th>Monto</th><th>Estado</th></tr></thead><tbody>${appointmentPayments.map(rows).join('')}</tbody></table>
<h2>Ingresos manuales (${manualIncomes.length})</h2>
<table><thead><tr><th>Título</th><th>Fecha</th><th>Categoría</th><th>Monto</th></tr></thead><tbody>${incomeRows || '<tr><td colspan="4">Sin ingresos manuales</td></tr>'}</tbody></table>
<h2>Gastos (${expenses.length})</h2>
<table><thead><tr><th>Título</th><th>Fecha</th><th>Categoría</th><th>Monto</th></tr></thead><tbody>${expenseRows || '<tr><td colspan="4">Sin gastos</td></tr>'}</tbody></table>
</body></html>`;

      if (Platform.OS === 'web') {
        const w = window.open('', '_blank');
        if (w) { w.document.write(html); w.document.close(); w.print(); }
      } else {
        const { uri } = await Print.printToFileAsync({ html });
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: 'Exportar resumen financiero' });
        } else {
          await Print.printAsync({ uri });
        }
      }
    } catch (error) {
      toastError('No se pudo exportar', error instanceof Error ? error.message : 'Intentá nuevamente.');
    } finally {
      setIsExportingPdf(false);
    }
  };

  const resetExpenseForm = () => {
    setExpenseTitle('');
    setExpenseCategory('');
    setExpenseAmount('');
    setExpenseDate('');
    setExpenseNotes('');
  };

  const createExpense = async () => {
    if (!expenseTitle.trim()) {
      toastError('Gastos', 'Ingresá un título para el gasto.');
      return;
    }
    const amount = Number(expenseAmount || 0);
    if (!Number.isFinite(amount) || amount <= 0) {
      toastError('Gastos', 'El monto debe ser mayor que 0.');
      return;
    }
    if (!isValidDateOnly(expenseDate.trim())) {
      toastError('Gastos', 'La fecha debe tener formato YYYY-MM-DD.');
      return;
    }

    setIsSavingExpense(true);
    try {
      await apiRequest(`/nutritionists/${user.id}/finance/expenses`, {
        method: 'POST',
        body: JSON.stringify({
          requesterId: user.id,
          title: expenseTitle.trim(),
          category: expenseCategory.trim() || null,
          amount,
          expenseDate: expenseDate.trim(),
          notes: expenseNotes.trim() || null,
        }),
      });
      toastSuccess('Gastos', 'Gasto registrado correctamente.');
      resetExpenseForm();
      await loadSummary({ silent: true });
    } catch (error) {
      toastError('No se pudo guardar gasto', error instanceof Error ? error.message : 'Intentá nuevamente.');
    } finally {
      setIsSavingExpense(false);
    }
  };

  const deleteExpense = async (expenseId) => {
    setDeletingExpenseId(expenseId);
    try {
      await apiRequest(
        `/nutritionists/${user.id}/finance/expenses/${expenseId}?requesterId=${encodeURIComponent(user.id)}`,
        { method: 'DELETE' }
      );
      toastSuccess('Gastos', 'Gasto eliminado.');
      await loadSummary({ silent: true });
    } catch (error) {
      toastError('No se pudo eliminar gasto', error instanceof Error ? error.message : 'Intentá nuevamente.');
    } finally {
      setDeletingExpenseId(null);
    }
  };

  const updatePaymentStatus = async (item, status) => {
    setUpdatingPaymentId(item.appointment_id);
    try {
      await apiRequest(
        `/nutritionists/${user.id}/appointments/${item.appointment_id}/payment-status`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            requesterId: user.id,
            status,
            amount: Number(item.amount || 0) > 0 ? Number(item.amount) : undefined,
            provider: 'manual',
          }),
        }
      );
      toastSuccess('Pagos', `Turno marcado como ${statusLabelMap[status] || status}.`);
      await loadSummary({ silent: true });
    } catch (error) {
      toastError('No se pudo actualizar pago', error instanceof Error ? error.message : 'Intentá nuevamente.');
    } finally {
      setUpdatingPaymentId(null);
    }
  };

  if (user?.userType !== 'nutritionist') {
    return (
      <SafeAreaView style={[styles.root, { backgroundColor: themeColors.background }]}> 
        <EmptyState
          icon="wallet-outline"
          title="Solo para nutricionistas"
          description="Este módulo está disponible únicamente para cuentas profesionales."
          ctaLabel="Volver al inicio"
          onCta={() => navigation.navigate('Dashboard')}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: themeColors.background }]}>
      <ScrollView
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
      >
        <LinearGradient colors={themeColors.gradients.green} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.header}>
          <View style={styles.headerIconWrap}>
            <Ionicons name="wallet-outline" size={24} color="#fff" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitle}>Módulo financiero</Text>
            <Text style={styles.headerSubtitle}>Pagos de turnos, gastos y balance neto</Text>
          </View>
          <Pressable
            onPress={exportPdf}
            disabled={isExportingPdf || !summary}
            style={({ pressed }) => [styles.pdfBtn, pressed && { opacity: 0.7 }, Platform.OS === 'web' && { cursor: 'pointer' }]}
            accessibilityRole="button"
            accessibilityLabel="Exportar PDF"
          >
            <Ionicons name="document-outline" size={16} color="#fff" />
            <Text style={styles.pdfBtnText}>{isExportingPdf ? '...' : 'PDF'}</Text>
          </Pressable>
        </LinearGradient>

        <View style={[styles.contentWrap, { maxWidth: contentMaxWidth }]}>
          {loadError ? (
            <AppCard
              style={[
                styles.card,
                {
                  backgroundColor: themeColors.white,
                  borderColor: themeColors.border,
                  borderWidth: isDark ? 1 : 0,
                },
              ]}
            >
              <Text style={[styles.cardTitle, { color: themeColors.error }]}>{loadError.title}</Text>
              <Text style={[styles.helperText, { color: themeColors.gray }]}>{loadError.description}</Text>
              <PrimaryButton
                label={isLoading ? 'Reintentando...' : 'Reintentar'}
                onPress={() => loadSummary()}
                gradient={themeColors.gradients.indigo}
                icon={<Ionicons name="refresh-outline" size={15} color="#fff" />}
                disabled={isLoading}
                style={styles.filterButton}
              />
            </AppCard>
          ) : null}

          <AppCard
            style={[
              styles.filtersCard,
              {
                backgroundColor: themeColors.white,
                borderColor: themeColors.border,
                borderWidth: isDark ? 1 : 0,
              },
            ]}
          >
            <Text style={[styles.cardTitle, { color: themeColors.dark }]}>Filtros por fecha</Text>
            <View style={styles.row}>
              <DatePickerInput
                label="Desde"
                value={fromDate}
                onChange={setFromDate}
                max={new Date().toISOString().slice(0, 10)}
                themeColors={themeColors}
                style={styles.half}
              />
              <DatePickerInput
                label="Hasta"
                value={toDate}
                onChange={(val) => {
                  if (fromDate && val && val < fromDate) return;
                  setToDate(val);
                }}
                min={fromDate || undefined}
                max={new Date().toISOString().slice(0, 10)}
                themeColors={themeColors}
                style={styles.half}
              />
            </View>
            <PrimaryButton
              label={isLoading ? 'Cargando...' : 'Aplicar filtros'}
              onPress={() => loadSummary()}
              gradient={themeColors.gradients.green}
              icon={<Ionicons name="funnel-outline" size={15} color="#fff" />}
              disabled={isLoading}
              style={styles.filterButton}
            />
            <ActionPressable
              style={[styles.refreshRow, { borderColor: themeColors.border }]}
              focusBorderColor={focusBorderColor}
              onPress={() => loadSummary({ silent: true })}
              accessibilityLabel="Actualizar panel"
            >
              <Ionicons name="refresh-outline" size={14} color={themeColors.gray} />
              <Text style={[styles.refreshText, { color: themeColors.gray }]}>
                {refreshing ? 'Actualizando...' : 'Actualizar panel'}
              </Text>
            </ActionPressable>
          </AppCard>

          <View style={styles.summaryRow}>
            <SummaryCard
              icon="cash-outline"
              label="Ingresos cobrados"
              value={formatCurrencyAr(totals.paidIncome)}
              color="#22C55E"
              themeColors={themeColors}
              isDark={isDark}
            />
            <SummaryCard
              icon="time-outline"
              label="Pendiente de cobro"
              value={formatCurrencyAr(totals.pendingIncome)}
              color="#F59E0B"
              themeColors={themeColors}
              isDark={isDark}
            />
            <SummaryCard
              icon="card-outline"
              label="Gastos"
              value={formatCurrencyAr(totals.expenses)}
              color="#EF4444"
              themeColors={themeColors}
              isDark={isDark}
            />
            <SummaryCard
              icon="analytics-outline"
              label="Balance neto"
              value={formatCurrencyAr(totals.net)}
              color={Number(totals.net || 0) >= 0 ? '#10B981' : '#EF4444'}
              themeColors={themeColors}
              isDark={isDark}
            />
          </View>

          {summary ? (
            <AppCard style={[styles.card, { backgroundColor: themeColors.white, borderColor: themeColors.border, borderWidth: isDark ? 1 : 0 }]}>
              <Text style={[styles.cardTitle, { color: themeColors.dark }]}>Ingresos vs Gastos</Text>
              {(() => {
                const income = Number(totals.paidIncome || 0);
                const expense = Number(totals.expenses || 0);
                const max = Math.max(income, expense, 1);
                const bars = [
                  { label: 'Ingresos cobrados', value: income, color: '#22C55E' },
                  { label: 'Gastos', value: expense, color: '#EF4444' },
                  { label: 'Balance neto', value: Math.abs(Number(totals.net || 0)), color: Number(totals.net || 0) >= 0 ? '#10B981' : '#EF4444' },
                ];
                return bars.map((bar) => (
                  <View key={bar.label} style={styles.chartRow}>
                    <Text style={[styles.chartLabel, { color: themeColors.gray }]} numberOfLines={1}>{bar.label}</Text>
                    <View style={[styles.chartBarBg, { backgroundColor: themeColors.border + '66' }]}>
                      <View style={[styles.chartBarFill, { width: `${Math.round((bar.value / max) * 100)}%`, backgroundColor: bar.color }]} />
                    </View>
                    <Text style={[styles.chartValue, { color: bar.color }]}>{formatCurrencyAr(bar.value)}</Text>
                  </View>
                ));
              })()}
            </AppCard>
          ) : null}

          <AppCard
            style={[
              styles.card,
              {
                backgroundColor: themeColors.white,
                borderColor: themeColors.border,
                borderWidth: isDark ? 1 : 0,
              },
            ]}
          >
            <View style={styles.cardHeaderRow}>
              <Text style={[styles.cardTitle, { color: themeColors.dark }]}>Estado de cobro de turnos</Text>
              <Text style={[styles.cardMeta, { color: themeColors.gray }]}>
                Pagados: {totals.paidAppointments} · Pendientes: {totals.pendingAppointments}
              </Text>
            </View>
            {isLoading ? (
              <Text style={[styles.helperText, { color: themeColors.gray }]}>Cargando pagos...</Text>
            ) : topAppointmentPayments.length === 0 ? (
              <EmptyState
                icon="calendar-outline"
                title="Sin turnos en el rango"
                description="Cuando tengas turnos, vas a poder marcar su estado de cobro acá."
              />
            ) : (
              topAppointmentPayments.map((item) => (
                <View key={item.appointment_id} style={[styles.paymentRow, { borderColor: themeColors.border }]}>
                  <View style={styles.paymentInfo}>
                    <Text style={[styles.paymentPatient, { color: themeColors.dark }]} numberOfLines={1}>
                      {item.patient_name || 'Paciente'}
                    </Text>
                    <Text style={[styles.paymentSub, { color: themeColors.gray }]}>
                      {formatDateTimeAr(item.start_time)} · {formatCurrencyAr(item.amount || 0)}
                    </Text>
                    <View
                      style={[
                        styles.statusBadge,
                        { backgroundColor: `${statusColorMap[item.payment_status] || '#94A3B8'}22` },
                      ]}
                    >
                      <Text
                        style={[
                          styles.statusBadgeText,
                          { color: statusColorMap[item.payment_status] || '#94A3B8' },
                        ]}
                      >
                        {statusLabelMap[item.payment_status] || item.payment_status}
                      </Text>
                    </View>
                  </View>

                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.statusActionsRow}>
                    {PAYMENT_STATUS_OPTIONS.map((statusOption) => {
                      const active = item.payment_status === statusOption.value;
                      return (
                        <ActionPressable
                          key={`${item.appointment_id}-${statusOption.value}`}
                          style={[
                            styles.statusAction,
                            {
                              borderColor: active ? statusOption.color : themeColors.border,
                              backgroundColor: active
                                ? `${statusOption.color}22`
                                : themeColors.background,
                            },
                          ]}
                          focusBorderColor={focusBorderColor}
                          onPress={() => updatePaymentStatus(item, statusOption.value)}
                          disabled={updatingPaymentId === item.appointment_id}
                          accessibilityLabel={`Marcar ${statusOption.label}`}
                        >
                          <Ionicons
                            name={statusOption.icon}
                            size={12}
                            color={active ? statusOption.color : themeColors.gray}
                          />
                          <Text
                            style={[
                              styles.statusActionText,
                              { color: active ? statusOption.color : themeColors.gray },
                            ]}
                          >
                            {statusOption.label}
                          </Text>
                        </ActionPressable>
                      );
                    })}
                  </ScrollView>
                </View>
              ))
            )}
          </AppCard>

          {/* Manual income form */}
          <AppCard style={[styles.card, { backgroundColor: themeColors.white, borderColor: themeColors.border, borderWidth: isDark ? 1 : 0 }]}>
            <Text style={[styles.cardTitle, { color: themeColors.dark }]}>Registrar ingreso externo</Text>
            <Text style={[styles.helperText, { color: themeColors.gray, marginBottom: 8, marginTop: -6 }]}>
              Cobros en efectivo, transferencias u otros ingresos fuera de la app
            </Text>
            <TextInput
              style={[styles.input, { borderColor: themeColors.border, backgroundColor: themeColors.background, color: themeColors.dark }]}
              placeholder="Título (ej: Consulta particular)"
              placeholderTextColor={themeColors.grayMid}
              value={incomeTitle}
              onChangeText={setIncomeTitle}
            />
            <Text style={[styles.catLabel, { color: themeColors.gray }]}>Categoría</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.catScrollView} contentContainerStyle={styles.catChipsRow}>
              {incomeCategories.map((cat) => (
                <Pressable
                  key={cat}
                  onPress={() => setIncomeCategory(incomeCategory === cat ? '' : cat)}
                  style={[styles.catChip, { borderColor: incomeCategory === cat ? '#22C55E' : themeColors.border, backgroundColor: incomeCategory === cat ? '#22C55E22' : themeColors.background }]}
                >
                  <Text style={[styles.catChipText, { color: incomeCategory === cat ? '#16A34A' : themeColors.gray }]}>{cat}</Text>
                </Pressable>
              ))}
              <View style={styles.catAddRow}>
                <TextInput
                  style={[styles.catAddInput, { borderColor: themeColors.border, backgroundColor: themeColors.background, color: themeColors.dark }]}
                  placeholder="+ nueva"
                  placeholderTextColor={themeColors.grayMid}
                  value={newIncomeCatInput}
                  onChangeText={setNewIncomeCatInput}
                  onSubmitEditing={addIncomeCategory}
                  returnKeyType="done"
                />
                <Pressable onPress={addIncomeCategory} style={[styles.catAddBtn, { backgroundColor: '#22C55E' }]}>
                  <Ionicons name="add" size={14} color="#fff" />
                </Pressable>
              </View>
            </ScrollView>
            <TextInput
              style={[styles.input, { borderColor: themeColors.border, backgroundColor: themeColors.background, color: themeColors.dark }]}
              placeholder="Monto"
              placeholderTextColor={themeColors.grayMid}
              value={incomeAmount}
              onChangeText={setIncomeAmount}
              keyboardType="decimal-pad"
            />
            <DatePickerInput
              value={incomeDate}
              onChange={setIncomeDate}
              max={new Date().toISOString().slice(0, 10)}
              placeholder="Fecha"
              themeColors={themeColors}
              style={styles.datePickerSpacing}
            />
            <TextInput
              style={[styles.input, styles.notesInput, { borderColor: themeColors.border, backgroundColor: themeColors.background, color: themeColors.dark }]}
              placeholder="Notas (opcional)"
              placeholderTextColor={themeColors.grayMid}
              value={incomeNotes}
              onChangeText={setIncomeNotes}
              multiline
            />
            <PrimaryButton
              label={isSavingIncome ? 'Guardando...' : 'Guardar ingreso'}
              onPress={createIncome}
              gradient={themeColors.gradients.green}
              icon={<Ionicons name="add-outline" size={16} color="#fff" />}
              disabled={isSavingIncome}
              style={styles.saveExpenseButton}
            />
          </AppCard>

          {/* Manual incomes list */}
          <AppCard style={[styles.card, { backgroundColor: themeColors.white, borderColor: themeColors.border, borderWidth: isDark ? 1 : 0 }]}>
            <Text style={[styles.cardTitle, { color: themeColors.dark }]}>Ingresos externos registrados</Text>
            {manualIncomes.length > 0 ? (
              <View style={[styles.breakdownBox, { borderColor: themeColors.border }]}>
                <Text style={[styles.breakdownTitle, { color: themeColors.gray }]}>Por categoría</Text>
                {Object.entries(
                  manualIncomes.reduce((acc, i) => {
                    const key = i.category || 'Sin categoría';
                    acc[key] = (acc[key] || 0) + Number(i.amount || 0);
                    return acc;
                  }, {})
                ).sort((a, b) => b[1] - a[1]).map(([cat, total]) => (
                  <View key={cat} style={styles.breakdownRow}>
                    <Text style={[styles.breakdownCat, { color: themeColors.dark }]} numberOfLines={1}>{cat}</Text>
                    <Text style={[styles.breakdownAmount, { color: '#16A34A' }]}>{formatCurrencyAr(total)}</Text>
                  </View>
                ))}
              </View>
            ) : null}
            {manualIncomes.length === 0 ? (
              <EmptyState
                icon="cash-outline"
                title="Sin ingresos externos"
                description="Registrá cobros en efectivo u otros ingresos fuera de la app."
              />
            ) : (
              manualIncomes.slice(0, 40).map((item) => (
                <View key={item.id} style={[styles.expenseRow, { borderColor: themeColors.border }]}>
                  <View style={styles.expenseInfo}>
                    <Text style={[styles.expenseTitle, { color: themeColors.dark }]} numberOfLines={1}>{item.title}</Text>
                    <Text style={[styles.expenseMeta, { color: themeColors.gray }]}>
                      {(item.income_date || '').slice(0, 10)}
                      {item.category ? ` · ${item.category}` : ''}
                    </Text>
                    {item.notes ? (
                      <Text style={[styles.expenseNotes, { color: themeColors.gray }]} numberOfLines={2}>{item.notes}</Text>
                    ) : null}
                  </View>
                  <View style={styles.expenseActions}>
                    <Text style={[styles.expenseAmount, { color: '#16A34A' }]}>{formatCurrencyAr(item.amount)}</Text>
                    <ActionPressable
                      style={[styles.deleteBtn, { borderColor: themeColors.border }]}
                      focusBorderColor={focusBorderColor}
                      onPress={() => deleteIncome(item.id)}
                      disabled={deletingIncomeId === item.id}
                      accessibilityLabel="Eliminar ingreso"
                    >
                      <Ionicons name="trash-outline" size={14} color={themeColors.error} />
                      <Text style={[styles.deleteBtnText, { color: themeColors.error }]}>Eliminar</Text>
                    </ActionPressable>
                  </View>
                </View>
              ))
            )}
          </AppCard>

          <AppCard
            style={[
              styles.card,
              {
                backgroundColor: themeColors.white,
                borderColor: themeColors.border,
                borderWidth: isDark ? 1 : 0,
              },
            ]}
          >
            <Text style={[styles.cardTitle, { color: themeColors.dark }]}>Registrar gasto</Text>
            <TextInput
              style={[styles.input, { borderColor: themeColors.border, backgroundColor: themeColors.background, color: themeColors.dark }]}
              placeholder="Título (ej: Alquiler consultorio)"
              placeholderTextColor={themeColors.grayMid}
              value={expenseTitle}
              onChangeText={setExpenseTitle}
            />
            <Text style={[styles.catLabel, { color: themeColors.gray }]}>Categoría</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.catScrollView} contentContainerStyle={styles.catChipsRow}>
              {expenseCategories.map((cat) => (
                <Pressable
                  key={cat}
                  onPress={() => setExpenseCategory(expenseCategory === cat ? '' : cat)}
                  style={[styles.catChip, { borderColor: expenseCategory === cat ? '#EF4444' : themeColors.border, backgroundColor: expenseCategory === cat ? '#EF444422' : themeColors.background }]}
                >
                  <Text style={[styles.catChipText, { color: expenseCategory === cat ? '#EF4444' : themeColors.gray }]}>{cat}</Text>
                </Pressable>
              ))}
              <View style={styles.catAddRow}>
                <TextInput
                  style={[styles.catAddInput, { borderColor: themeColors.border, backgroundColor: themeColors.background, color: themeColors.dark }]}
                  placeholder="+ nueva"
                  placeholderTextColor={themeColors.grayMid}
                  value={newExpenseCatInput}
                  onChangeText={setNewExpenseCatInput}
                  onSubmitEditing={addExpenseCategory}
                  returnKeyType="done"
                />
                <Pressable onPress={addExpenseCategory} style={[styles.catAddBtn, { backgroundColor: '#EF4444' }]}>
                  <Ionicons name="add" size={14} color="#fff" />
                </Pressable>
              </View>
            </ScrollView>
            <TextInput
              style={[styles.input, { borderColor: themeColors.border, backgroundColor: themeColors.background, color: themeColors.dark }]}
              placeholder="Monto"
              placeholderTextColor={themeColors.grayMid}
              value={expenseAmount}
              onChangeText={setExpenseAmount}
              keyboardType="decimal-pad"
            />
            <DatePickerInput
              value={expenseDate}
              onChange={setExpenseDate}
              max={new Date().toISOString().slice(0, 10)}
              placeholder="Fecha"
              themeColors={themeColors}
              style={styles.datePickerSpacing}
            />
            <TextInput
              style={[styles.input, styles.notesInput, { borderColor: themeColors.border, backgroundColor: themeColors.background, color: themeColors.dark }]}
              placeholder="Notas (opcional)"
              placeholderTextColor={themeColors.grayMid}
              value={expenseNotes}
              onChangeText={setExpenseNotes}
              multiline
            />
            <PrimaryButton
              label={isSavingExpense ? 'Guardando...' : 'Guardar gasto'}
              onPress={createExpense}
              gradient={themeColors.gradients.indigo}
              icon={<Ionicons name="add-outline" size={16} color="#fff" />}
              disabled={isSavingExpense}
              style={styles.saveExpenseButton}
            />
          </AppCard>

          <AppCard
            style={[
              styles.card,
              {
                backgroundColor: themeColors.white,
                borderColor: themeColors.border,
                borderWidth: isDark ? 1 : 0,
              },
            ]}
          >
            <Text style={[styles.cardTitle, { color: themeColors.dark }]}>Gastos cargados</Text>
            {expenses.length > 0 ? (
              <View style={[styles.breakdownBox, { borderColor: themeColors.border }]}>
                <Text style={[styles.breakdownTitle, { color: themeColors.gray }]}>Por categoría</Text>
                {Object.entries(
                  expenses.reduce((acc, e) => {
                    const key = e.category || 'Sin categoría';
                    acc[key] = (acc[key] || 0) + Number(e.amount || 0);
                    return acc;
                  }, {})
                ).sort((a, b) => b[1] - a[1]).map(([cat, total]) => (
                  <View key={cat} style={styles.breakdownRow}>
                    <Text style={[styles.breakdownCat, { color: themeColors.dark }]} numberOfLines={1}>{cat}</Text>
                    <Text style={[styles.breakdownAmount, { color: '#EF4444' }]}>{formatCurrencyAr(total)}</Text>
                  </View>
                ))}
              </View>
            ) : null}
            {expenses.length === 0 ? (
              <EmptyState
                icon="receipt-outline"
                title="Sin gastos registrados"
                description="Cargá alquiler, servicios o compras para ver ingresos vs gastos."
              />
            ) : (
              expenses.slice(0, 40).map((item) => (
                <View key={item.id} style={[styles.expenseRow, { borderColor: themeColors.border }]}>
                  <View style={styles.expenseInfo}>
                    <Text style={[styles.expenseTitle, { color: themeColors.dark }]} numberOfLines={1}>{item.title}</Text>
                    <Text style={[styles.expenseMeta, { color: themeColors.gray }]}>
                      {(item.expense_date || '').slice(0, 10)}
                      {item.category ? ` · ${item.category}` : ''}
                    </Text>
                    {item.notes ? (
                      <Text style={[styles.expenseNotes, { color: themeColors.gray }]} numberOfLines={2}>{item.notes}</Text>
                    ) : null}
                  </View>
                  <View style={styles.expenseActions}>
                    <Text style={[styles.expenseAmount, { color: themeColors.error }]}>{formatCurrencyAr(item.amount)}</Text>
                    <ActionPressable
                      style={[styles.deleteBtn, { borderColor: themeColors.border }]}
                      focusBorderColor={focusBorderColor}
                      onPress={() => deleteExpense(item.id)}
                      disabled={deletingExpenseId === item.id}
                      accessibilityLabel="Eliminar gasto"
                    >
                      <Ionicons name="trash-outline" size={14} color={themeColors.error} />
                      <Text style={[styles.deleteBtnText, { color: themeColors.error }]}>Eliminar</Text>
                    </ActionPressable>
                  </View>
                </View>
              ))
            )}
          </AppCard>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  webCursor: Platform.OS === 'web' ? { cursor: 'pointer' } : {},
  interactiveHover: { opacity: 0.96 },
  interactiveFocus: { borderWidth: 2 },
  interactivePressed: { opacity: 0.9, transform: [{ scale: 0.985 }] },
  root: { flex: 1, backgroundColor: colors.background },
  list: { paddingBottom: 30 },

  header: {
    paddingTop: 24,
    paddingBottom: 28,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  headerIconWrap: {
    width: 54,
    height: 54,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 22, fontWeight: '900', color: '#fff' },
  headerSubtitle: { fontSize: 13, color: 'rgba(255,255,255,0.88)', marginTop: 2 },

  contentWrap: { alignSelf: 'center', width: '100%', paddingHorizontal: 16, paddingTop: 14, gap: 12 },
  filtersCard: { borderRadius: radius.xl, padding: 14 },
  card: { borderRadius: radius.xl, padding: 14 },
  cardTitle: { fontSize: 15, fontWeight: '800', marginBottom: 10 },
  cardHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 8 },
  cardMeta: { fontSize: 12, fontWeight: '600' },
  helperText: { fontSize: 13 },

  row: { flexDirection: 'row', gap: 10 },
  input: {
    borderWidth: 1.5,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    marginBottom: 9,
  },
  half: { flex: 1 },
  datePickerSpacing: { marginBottom: 9 },
  notesInput: { minHeight: 82, textAlignVertical: 'top' },
  filterButton: { marginTop: 2 },
  refreshRow: {
    marginTop: 10,
    borderWidth: 1,
    borderRadius: radius.md,
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  refreshText: { fontSize: 12, fontWeight: '700' },
  pdfBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.full },
  pdfBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },

  summaryRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  summaryCard: { minWidth: 160, flexGrow: 1, flexBasis: 0, borderRadius: radius.lg, padding: 12 },
  summaryValue: { marginTop: 8, fontSize: 17, fontWeight: '900' },
  summaryLabel: { marginTop: 2, fontSize: 12, fontWeight: '600' },

  paymentRow: {
    borderWidth: 1,
    borderRadius: radius.md,
    padding: 10,
    marginBottom: 10,
    gap: 8,
  },
  paymentInfo: { gap: 3 },
  paymentPatient: { fontSize: 14, fontWeight: '800' },
  paymentSub: { fontSize: 12 },
  statusBadge: {
    marginTop: 3,
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  statusBadgeText: { fontSize: 11, fontWeight: '800' },
  statusActionsRow: { gap: 8 },
  statusAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1.2,
    borderRadius: radius.full,
    paddingHorizontal: 9,
    paddingVertical: 6,
  },
  statusActionText: { fontSize: 11.5, fontWeight: '700' },

  saveExpenseButton: { marginTop: 2 },
  expenseRow: {
    borderWidth: 1,
    borderRadius: radius.md,
    padding: 10,
    marginBottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  expenseInfo: { flex: 1 },
  expenseTitle: { fontSize: 13.5, fontWeight: '800' },
  expenseMeta: { fontSize: 12, marginTop: 3 },
  expenseNotes: { fontSize: 12, marginTop: 4, lineHeight: 17 },
  expenseActions: { alignItems: 'flex-end', gap: 8 },
  expenseAmount: { fontSize: 13.5, fontWeight: '900' },
  deleteBtn: {
    borderWidth: 1,
    borderRadius: radius.full,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  deleteBtnText: { fontSize: 11.5, fontWeight: '700' },

  catLabel: { fontSize: 11, fontWeight: '700', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.4 },
  catScrollView: { marginBottom: 9 },
  catChipsRow: { flexDirection: 'row', gap: 6, flexWrap: 'nowrap', paddingBottom: 2 },
  catChip: { borderWidth: 1.2, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 5 },
  catChipText: { fontSize: 12, fontWeight: '700' },
  catAddRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  catAddInput: { borderWidth: 1.2, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 5, fontSize: 12, minWidth: 80 },
  catAddBtn: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },

  breakdownBox: { borderWidth: 1, borderRadius: 10, padding: 10, marginBottom: 10, gap: 6 },
  breakdownTitle: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.4, marginBottom: 4 },
  breakdownRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  breakdownCat: { fontSize: 13, flex: 1 },
  breakdownAmount: { fontSize: 13, fontWeight: '800' },

  chartRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  chartLabel: { fontSize: 12, width: 130 },
  chartBarBg: { flex: 1, height: 10, borderRadius: 5, overflow: 'hidden' },
  chartBarFill: { height: 10, borderRadius: 5, minWidth: 4 },
  chartValue: { fontSize: 12, fontWeight: '800', minWidth: 80, textAlign: 'right' },
});

export default function NutritionistFinanceScreen(props) {
  return (
    <SubscriptionGate moduleKey="finance">
      <NutritionistFinanceScreenInner {...props} />
    </SubscriptionGate>
  );
}
