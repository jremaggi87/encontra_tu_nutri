import { useCallback, useMemo, useRef, useState } from 'react';
import { Alert, FlatList, Linking, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View, useWindowDimensions, Platform } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { apiRequest } from '../services/api';
import { colors, getThemeColors, radius, shadows } from '../theme';
import { showToast } from '../services/feedback';
import EmptyState from '../components/ui/EmptyState';
import AppCard from '../components/ui/AppCard';
import Badge from '../components/ui/Badge';
import PrimaryButton from '../components/ui/PrimaryButton';
import SectionHeader from '../components/ui/SectionHeader';
import { SkeletonCard } from '../components/ui/Skeleton';
import ScreenErrorState from '../components/ui/ScreenErrorState';
import { getHttpErrorState } from '../services/httpErrors';
import { useAppTheme } from '../components/theme/AppThemeProvider';

const REMINDER_LOGO_SIZES = { sm: 28, md: 42, lg: 58 };

function buildReminderHTML({ appointment, settings, nutritionistName }) {
  const accent = settings?.accent_color || '#0EA5A4';
  const bg = settings?.background_color || '#ECFEFF';
  const textColor = settings?.text_color || '#0F172A';
  const mat = settings?.matricula || '';
  const notice = settings?.cancellation_notice || 'Si no podés asistir, cancelá o reprogramá con anticipación para cuidar la agenda.';
  const name = nutritionistName || 'Nutricionista';
  const patientName = appointment.patient?.name || 'Paciente';
  const datetime = appointment.start_time
    ? new Date(appointment.start_time).toLocaleString('es-AR', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })
    : '';

  const logoPx = REMINDER_LOGO_SIZES[settings?.logo_size || 'md'];
  const logoHtml =
    settings?.logo_option === 'custom' && settings?.logo_data
      ? `<img src="${settings.logo_data}" style="width:${logoPx}px;height:${logoPx}px;object-fit:contain;border-radius:6px;opacity:0.75;">`
      : settings?.logo_option === 'mascot'
      ? `<span style="font-size:${Math.round(logoPx * 0.65)}px;opacity:0.75;line-height:1;">🐾</span>`
      : '';

  const isTop = settings?.logo_position?.startsWith('top-');
  const isLeft = settings?.logo_position?.endsWith('-left');
  const logoAlign = isLeft ? 'flex-start' : 'flex-end';
  const topLogoHtml = logoHtml && isTop
    ? `<div style="display:flex;justify-content:${logoAlign};margin-bottom:8px;">${logoHtml}</div>`
    : '';
  const bottomLogoHtml = logoHtml && !isTop
    ? `<div style="display:flex;justify-content:${logoAlign};margin-top:10px;">${logoHtml}</div>`
    : '';

  return `<!DOCTYPE html>
<html lang="es"><head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1.0">
  <title>Recordatorio de turno</title>
  <style>
    *{box-sizing:border-box;margin:0;padding:0;}
    body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;background:#f5f7fa;display:flex;align-items:flex-start;justify-content:center;padding:32px 16px;min-height:100vh;}
    .card{width:380px;border-radius:18px;overflow:hidden;box-shadow:0 8px 32px rgba(0,0,0,0.14);}
    .band{padding:12px 16px;display:flex;align-items:center;gap:8px;background:${accent};}
    .band-text{color:white;font-weight:800;font-size:14px;}
    .body{padding:16px;background:${bg};}
    .row{display:flex;align-items:center;gap:10px;padding:6px 0;}
    .icon-wrap{width:32px;height:32px;border-radius:9px;display:flex;align-items:center;justify-content:center;flex-shrink:0;background:${accent}22;font-size:14px;}
    .row-text{flex:1;}
    .lbl{font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;color:${accent};margin-bottom:1px;}
    .val{font-size:14px;font-weight:700;color:${textColor};}
    .divider{height:1px;background:rgba(0,0,0,0.08);margin:2px 0;}
    .notice{margin-top:12px;border:1px solid ${accent}44;border-radius:8px;padding:10px 12px;display:flex;gap:8px;align-items:flex-start;background:${accent}11;}
    .notice-text{font-size:12px;line-height:1.5;color:${textColor};flex:1;}
    @media print{body{background:white;padding:0;min-height:unset;}.card{box-shadow:none;width:100%;border-radius:0;}}
  </style>
</head><body>
  <div class="card">
    <div class="band"><span style="font-size:16px;">📅</span><span class="band-text">Recordatorio de turno</span></div>
    <div class="body">
      ${topLogoHtml}
      <div class="row"><div class="icon-wrap">👤</div><div class="row-text"><div class="lbl">Paciente</div><div class="val">${patientName}</div></div></div>
      <div class="divider"></div>
      <div class="row"><div class="icon-wrap">🩺</div><div class="row-text"><div class="lbl">Nutricionista</div><div class="val">Lic. ${name}${mat ? ` &nbsp;·&nbsp; Mat. ${mat}` : ''}</div></div></div>
      <div class="divider"></div>
      <div class="row"><div class="icon-wrap">🕐</div><div class="row-text"><div class="lbl">Día y horario</div><div class="val">${datetime}</div></div></div>
      <div class="notice"><span style="font-size:14px;flex-shrink:0;">ℹ️</span><span class="notice-text">${notice}</span></div>
      ${bottomLogoHtml}
    </div>
  </div>
</body></html>`;
}

const getStatusConfig = (themeColors, isDark) => ({
  scheduled: { label: 'Agendado', color: themeColors.primary, bg: themeColors.primaryLight, icon: 'calendar', gradient: themeColors.gradients.green },
  confirmed: { label: 'Confirmado', color: themeColors.success, bg: isDark ? '#052E26' : '#ECFDF5', icon: 'checkmark-circle', gradient: themeColors.gradients.green },
  cancelled: { label: 'Cancelado', color: themeColors.error, bg: isDark ? '#3F1D1D' : '#FEF2F2', icon: 'close-circle', gradient: null },
  completed: { label: 'Completado', color: '#6B7280', bg: isDark ? '#1F2937' : '#F3F4F6', icon: 'checkmark-circle', gradient: null },
});

const DAY_NAMES = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const MONTH_NAMES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

function startOfWeek(date) {
  const d = new Date(date);
  const day = d.getDay();
  d.setDate(d.getDate() - day);
  d.setHours(0, 0, 0, 0);
  return d;
}

function formatDate(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString('es-AR', { weekday: 'short', day: 'numeric', month: 'long' });
}

function formatTime(iso) {
  const d = new Date(iso);
  return d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
}

function isSameDay(a, b) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function AppointmentCard({ item, user, onCancel, onConfirm, onPay, onMarkPaid, isPaid, isMarkingPaid, onDownloadReminder, onSendReminder, themeColors, focusBorderColor, statusConfig }) {
  const navigation = useNavigation();
  const counterpart = user.userType === 'patient' ? item.nutritionist?.name : item.patient?.name;
  const canModify = item.status !== 'cancelled' && item.status !== 'completed';
  const canConfirm = canModify && item.status !== 'confirmed' && user.userType === 'patient';
  const cfg = statusConfig[item.status] || statusConfig.scheduled;
  const initials = (counterpart || 'C').charAt(0).toUpperCase();

  return (
    <AppCard style={styles.card}>
      <View style={[styles.dateBand, { backgroundColor: themeColors.background, borderBottomColor: themeColors.border }]}>
        <Text style={[styles.dateBandDay, { color: themeColors.darkMid }]}>{formatDate(item.start_time)}</Text>
        <View style={[styles.timePill, { backgroundColor: themeColors.primaryLight }]}>
          <Ionicons name="time-outline" size={12} color={themeColors.primary} />
          <Text style={[styles.timePillText, { color: themeColors.primary }]}>{formatTime(item.start_time)}</Text>
        </View>
      </View>

      <View style={styles.cardBody}>
        <View style={styles.avatarWrap}>
          <LinearGradient
            colors={themeColors.gradients.blue}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.avatar}
          >
            <Text style={styles.avatarText}>{initials}</Text>
          </LinearGradient>
        </View>

        <View style={styles.info}>
          <Text style={[styles.name, { color: themeColors.dark }]}>{counterpart || 'Contacto'}</Text>
          <Text style={[styles.roleLabel, { color: themeColors.gray }]}>
            {user.userType === 'patient' ? 'Nutricionista' : 'Paciente'}
          </Text>
        </View>

        <Badge
          label={cfg.label}
          icon={<Ionicons name={`${cfg.icon}-outline`} size={13} color={cfg.color} />}
          backgroundColor={cfg.bg}
          color={cfg.color}
        />
      </View>

      {canModify ? (
        <View style={styles.actions}>
          {canConfirm ? (
            <PrimaryButton
              label="Confirmar"
              onPress={() => onConfirm(item.id)}
              icon={<Ionicons name="checkmark-outline" size={14} color="#fff" />}
              gradient={themeColors.gradients.green}
              style={styles.primaryActionButton}
            />
          ) : null}

          {user.userType === 'patient' ? (
            <PrimaryButton
              label="Reprogramar"
              onPress={() => navigation.navigate('RescheduleAppointment', { appointment: item })}
              icon={<Ionicons name="refresh-outline" size={14} color="#fff" />}
              gradient={themeColors.gradients.blue}
              style={styles.primaryActionButton}
            />
          ) : null}

          {user.userType === 'patient' && item.status === 'scheduled' ? (
            <PrimaryButton
              label="Pagar"
              onPress={() => onPay(item.id)}
              icon={<Ionicons name="card-outline" size={14} color="#fff" />}
              gradient={themeColors.gradients.gold}
              style={styles.primaryActionButton}
            />
          ) : null}

          <Pressable
            style={({ hovered, focused, pressed }) => [
              styles.cancelBtn,
              { borderColor: themeColors.error },
              styles.webCursor,
              hovered && styles.interactiveHover,
              focused && [styles.interactiveFocus, { borderColor: focusBorderColor }],
              pressed && styles.interactivePressed,
            ]}
            onPress={() => onCancel(item)}
            accessibilityRole="button"
            accessibilityLabel={`Cancelar turno con ${counterpart || 'contacto'}`}
          >
            <Ionicons name="close-outline" size={14} color={themeColors.error} />
            <Text style={[styles.cancelText, { color: themeColors.error }]}>Cancelar</Text>
          </Pressable>
        </View>
      ) : null}

      {item.status !== 'cancelled' ? (
        <View style={styles.nutriActions}>
          {user.userType === 'nutritionist' ? (
            <>
              <Pressable
                style={({ hovered, focused, pressed }) => [
                  styles.nutriActionBtn,
                  { borderColor: themeColors.primary, backgroundColor: themeColors.primaryLight },
                  styles.webCursor,
                  hovered && styles.interactiveHover,
                  focused && [styles.interactiveFocus, { borderColor: focusBorderColor }],
                  pressed && styles.interactivePressed,
                ]}
                onPress={() => onSendReminder(item)}
                accessibilityRole="button"
                accessibilityLabel="Enviar recordatorio al paciente"
              >
                <Ionicons name="send-outline" size={13} color={themeColors.primary} />
                <Text style={[styles.nutriActionText, { color: themeColors.primary }]}>Enviar recordatorio</Text>
              </Pressable>
              {isPaid ? (
                <View style={[styles.nutriActionBtn, { borderColor: '#16A34A', backgroundColor: '#DCFCE7' }]}>
                  <Ionicons name="checkmark-circle" size={13} color="#16A34A" />
                  <Text style={[styles.nutriActionText, { color: '#16A34A' }]}>Cobrado</Text>
                </View>
              ) : (
                <Pressable
                  style={({ hovered, focused, pressed }) => [
                    styles.nutriActionBtn,
                    { borderColor: '#16A34A', backgroundColor: isMarkingPaid ? '#DCFCE7' : themeColors.background, opacity: isMarkingPaid ? 0.6 : 1 },
                    styles.webCursor,
                    hovered && styles.interactiveHover,
                    focused && [styles.interactiveFocus, { borderColor: focusBorderColor }],
                    pressed && styles.interactivePressed,
                  ]}
                  onPress={() => onMarkPaid(item)}
                  disabled={isMarkingPaid}
                  accessibilityRole="button"
                  accessibilityLabel="Marcar turno como cobrado"
                >
                  <Ionicons name="cash-outline" size={13} color="#16A34A" />
                  <Text style={[styles.nutriActionText, { color: '#16A34A' }]}>Marcar cobrado</Text>
                </Pressable>
              )}
            </>
          ) : null}
          <Pressable
            style={({ hovered, focused, pressed }) => [
              styles.nutriActionBtn,
              { borderColor: themeColors.border, backgroundColor: themeColors.background },
              styles.webCursor,
              hovered && styles.interactiveHover,
              focused && [styles.interactiveFocus, { borderColor: focusBorderColor }],
              pressed && styles.interactivePressed,
            ]}
            onPress={() => onDownloadReminder(item)}
            accessibilityRole="button"
            accessibilityLabel="Descargar recordatorio"
          >
            <Ionicons name="download-outline" size={13} color={themeColors.gray} />
            <Text style={[styles.nutriActionText, { color: themeColors.gray }]}>Descargar recordatorio</Text>
          </Pressable>
        </View>
      ) : null}
    </AppCard>
  );
}

function AgendaView({ appointments, user, onCancel, onConfirm, onPay, onMarkPaid, paidIds, markingPaidId, onDownloadReminder, onSendReminder, weekOffset, onPrevWeek, onNextWeek, themeColors, focusBorderColor, statusConfig }) {
  const baseDate = new Date();
  baseDate.setDate(baseDate.getDate() + weekOffset * 7);
  const weekStart = startOfWeek(baseDate);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Build 7 days of the current week
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart);
    d.setDate(weekStart.getDate() + i);
    return d;
  });

  const [selectedDay, setSelectedDay] = useState(() => {
    // Default: today if in week, else Monday
    const todayInWeek = weekDays.find((d) => isSameDay(d, today));
    return todayInWeek || weekDays[1];
  });

  const dayAppointments = appointments.filter((a) => {
    const d = new Date(a.start_time);
    return isSameDay(d, selectedDay);
  });

  const weekLabel = `${weekDays[0].getDate()} ${MONTH_NAMES[weekDays[0].getMonth()]} – ${weekDays[6].getDate()} ${MONTH_NAMES[weekDays[6].getMonth()]}`;

  // Count appointments per day for dots
  const countPerDay = weekDays.map((d) =>
    appointments.filter((a) => isSameDay(new Date(a.start_time), d)).length
  );

  return (
    <View style={styles.agendaContainer}>
      {/* Week navigator */}
      <View style={styles.weekNav}>
        <Pressable
          onPress={onPrevWeek}
          style={({ hovered, focused, pressed }) => [
            styles.weekNavBtn,
            { backgroundColor: themeColors.primaryLight },
            styles.webCursor,
            hovered && styles.interactiveHover,
            focused && [styles.interactiveFocus, { borderColor: focusBorderColor }],
            pressed && styles.interactivePressed,
          ]}
        >
          <Ionicons name="chevron-back" size={20} color={themeColors.primary} />
        </Pressable>
        <Text style={[styles.weekLabel, { color: themeColors.dark }]}>{weekLabel}</Text>
        <Pressable
          onPress={onNextWeek}
          style={({ hovered, focused, pressed }) => [
            styles.weekNavBtn,
            { backgroundColor: themeColors.primaryLight },
            styles.webCursor,
            hovered && styles.interactiveHover,
            focused && [styles.interactiveFocus, { borderColor: focusBorderColor }],
            pressed && styles.interactivePressed,
          ]}
        >
          <Ionicons name="chevron-forward" size={20} color={themeColors.primary} />
        </Pressable>
      </View>

      {/* Day chips */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.dayChipsScroll} contentContainerStyle={styles.dayChipsContent}>
        {weekDays.map((d, i) => {
          const isSelected = isSameDay(d, selectedDay);
          const isToday = isSameDay(d, today);
          const count = countPerDay[i];
          return (
            <Pressable
              key={i}
              style={({ hovered, focused, pressed }) => [
                styles.dayChip,
                {
                  backgroundColor: themeColors.white,
                  borderColor: themeColors.border,
                },
                styles.webCursor,
                isSelected && [styles.dayChipSelected, { backgroundColor: themeColors.primary, borderColor: themeColors.primary }],
                hovered && styles.interactiveHover,
                focused && [styles.interactiveFocus, { borderColor: focusBorderColor }],
                pressed && styles.interactivePressed,
              ]}
              onPress={() => setSelectedDay(d)}
            >
              <Text style={[styles.dayChipName, { color: themeColors.gray }, isSelected && styles.dayChipNameSelected]}>{DAY_NAMES[d.getDay()]}</Text>
              <Text style={[styles.dayChipNum, { color: themeColors.dark }, isSelected && styles.dayChipNumSelected, isToday && !isSelected && [styles.dayChipNumToday, { color: themeColors.primary }]]}>
                {d.getDate()}
              </Text>
              {count > 0 ? (
                <View style={[styles.dayDot, { backgroundColor: themeColors.primary }, isSelected && styles.dayDotSelected]} />
              ) : null}
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Day label */}
      <View style={styles.dayHeaderRow}>
        <Text style={[styles.dayHeaderText, { color: themeColors.dark }]}>
          {DAY_NAMES[selectedDay.getDay()]}, {selectedDay.getDate()} de {MONTH_NAMES[selectedDay.getMonth()]}
        </Text>
        <View style={[styles.countChip, { backgroundColor: dayAppointments.length > 0 ? themeColors.primaryLight : themeColors.border }]}>
          <Text style={[styles.countChipText, { color: dayAppointments.length > 0 ? themeColors.primary : themeColors.gray }]}>
            {dayAppointments.length} turno{dayAppointments.length !== 1 ? 's' : ''}
          </Text>
        </View>
      </View>

      {/* Appointments of selected day */}
      {dayAppointments.length > 0 ? (
        dayAppointments.map((item) => (
          <AppointmentCard
            key={item.id}
            item={item}
            user={user}
            onCancel={onCancel}
            onConfirm={onConfirm}
            onPay={onPay}
            onMarkPaid={onMarkPaid}
            isPaid={paidIds?.has(item.id)}
            isMarkingPaid={markingPaidId === item.id}
            onDownloadReminder={onDownloadReminder}
            onSendReminder={onSendReminder}
            themeColors={themeColors}
            focusBorderColor={focusBorderColor}
            statusConfig={statusConfig}
          />
        ))
      ) : (
        <View style={styles.dayEmpty}>
          <Ionicons name="calendar-outline" size={36} color={themeColors.grayMid} />
          <Text style={[styles.dayEmptyTitle, { color: themeColors.dark }]}>Sin turnos este día</Text>
          <Text style={[styles.dayEmptyText, { color: themeColors.gray }]}>No hay consultas agendadas para el {selectedDay.getDate()} de {MONTH_NAMES[selectedDay.getMonth()]}.</Text>
        </View>
      )}
    </View>
  );
}

export default function AppointmentsScreen({ user }) {
  const { resolvedTheme, isDark } = useAppTheme();
  const themeColors = getThemeColors(resolvedTheme);
  const focusBorderColor = isDark ? themeColors.darkMid : '#111827';
  const statusConfig = getStatusConfig(themeColors, isDark);
  const navigation = useNavigation();
  const { width } = useWindowDimensions();
  const contentMaxWidth = width >= 1200 ? 1040 : width >= 992 ? 920 : '100%';
  const [appointments, setAppointments] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [viewMode, setViewMode] = useState('list'); // 'list' | 'agenda'
  const [weekOffset, setWeekOffset] = useState(0);
  const [hasLinkedNutri, setHasLinkedNutri] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'scheduled' | 'confirmed' | 'cancelled'
  const [reminderSettings, setReminderSettings] = useState(null);
  const [paidIds, setPaidIds] = useState(new Set()); // appointment IDs marked as paid this session
  const [markingPaidId, setMarkingPaidId] = useState(null);
  const isDownloadingRef = useRef(false);

  const loadAppointments = async () => {
    setIsLoading(true);
    try {
      setLoadError(null);
      const requests = [apiRequest(`/appointments?userId=${encodeURIComponent(user.id)}`)];
      if (user.userType === 'patient') {
        requests.push(apiRequest(`/patients/${user.id}/nutritionists`).catch(() => null));
      }
      const [apptData, nutriData] = await Promise.all(requests);
      setAppointments(apptData.appointments || []);
      if (user.userType === 'patient') {
        setHasLinkedNutri((nutriData?.nutritionists?.length || 0) > 0);
      }
    } catch (error) {
      setLoadError(getHttpErrorState(error, 'No se pudieron cargar tus turnos'));
      showToast({
        type: 'error',
        title: 'No se pudieron cargar turnos',
        message: error instanceof Error ? error.message : 'Intentá nuevamente.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  useFocusEffect(useCallback(() => {
    loadAppointments();
    if (user?.userType === 'nutritionist') {
      apiRequest(`/nutritionists/${user.id}/reminder-settings`)
        .then((data) => setReminderSettings(data.settings || null))
        .catch(() => {/* non-critical */});
    }
  }, [user.id]));

  const handleDownloadReminder = useCallback(async (item) => {
    if (isDownloadingRef.current) return;
    isDownloadingRef.current = true;
    try {
      const nutritionistName = user.userType === 'nutritionist' ? user?.name : item.nutritionist?.name;
      const html = buildReminderHTML({ appointment: item, settings: reminderSettings, nutritionistName });
      if (Platform.OS === 'web') {
        const win = window.open('', '_blank');
        win.document.write(html);
        win.document.close();
        win.focus();
        win.print();
      } else {
        const { uri } = await Print.printToFileAsync({ html });
        await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: 'Compartir recordatorio' });
      }
    } catch (error) {
      showToast({ type: 'error', title: 'No se pudo generar el recordatorio', message: error instanceof Error ? error.message : 'Intentá nuevamente.' });
    } finally {
      isDownloadingRef.current = false;
    }
  }, [reminderSettings, user?.name]);

  const handleSendReminder = useCallback(async (item) => {
    try {
      await apiRequest(`/appointments/${item.id}/send-reminder`, {
        method: 'POST',
        body: JSON.stringify({ nutritionistId: user.id }),
      });
      showToast({ type: 'success', title: 'Recordatorio enviado', message: `El recordatorio fue enviado a ${item.patient?.name || 'el paciente'}.` });
    } catch (error) {
      showToast({ type: 'error', title: 'No se pudo enviar', message: error instanceof Error ? error.message : 'Intentá nuevamente.' });
    }
  }, [user.id]);

  const cancelAppointment = (item) => {
    const hoursUntil = (new Date(item.start_time) - Date.now()) / 3_600_000;
    if (hoursUntil < 24) {
      const msg = 'Los turnos solo pueden cancelarse con al menos 24 horas de anticipación.';
      if (Platform.OS === 'web') {
        window.alert(msg);
      } else {
        Alert.alert('No se puede cancelar', msg, [{ text: 'Entendido' }]);
      }
      return;
    }

    const doCancel = async () => {
      try {
        await apiRequest(`/appointments/${item.id}/cancel`, {
          method: 'POST',
          body: JSON.stringify({ userId: user.id }),
        });
        showToast({ type: 'success', title: 'Turno cancelado', message: 'Se actualizó tu agenda.' });
        await loadAppointments();
      } catch (error) {
        showToast({
          type: 'error',
          title: 'No se pudo cancelar',
          message: error instanceof Error ? error.message : 'Intentá nuevamente.',
        });
      }
    };

    if (Platform.OS === 'web') {
      if (window.confirm('¿Estás seguro de que querés cancelar este turno?')) {
        doCancel();
      }
    } else {
      Alert.alert(
        'Cancelar turno',
        '¿Estás seguro de que querés cancelar este turno?',
        [
          { text: 'No, volver', style: 'cancel' },
          { text: 'Sí, cancelar', style: 'destructive', onPress: doCancel },
        ]
      );
    }
  };

  const confirmAppointment = async (appointmentId) => {
    try {
      await apiRequest(`/appointments/${appointmentId}/confirm`, {
        method: 'POST',
        body: JSON.stringify({ userId: user.id }),
      });
      showToast({ type: 'success', title: 'Turno confirmado', message: 'El turno quedó confirmado.' });
      await loadAppointments();
    } catch (error) {
      showToast({
        type: 'error',
        title: 'No se pudo confirmar',
        message: error instanceof Error ? error.message : 'Intentá nuevamente.',
      });
    }
  };

  const payAppointment = async (appointmentId) => {
    try {
      const data = await apiRequest('/payments/mercadopago/preference', {
        method: 'POST',
        body: JSON.stringify({ appointmentId, payerId: user.id }),
      });
      if (!data?.checkoutUrl) {
        showToast({ type: 'error', title: 'No se pudo generar link de pago', message: 'Intentá nuevamente.' });
        return;
      }
      await Linking.openURL(data.checkoutUrl);
    } catch (error) {
      showToast({
        type: 'error',
        title: 'No se pudo iniciar pago',
        message: error instanceof Error ? error.message : 'Intentá nuevamente.',
      });
    }
  };

  const markAsPaid = async (appointment) => {
    if (markingPaidId) return;
    setMarkingPaidId(appointment.id);
    try {
      await apiRequest(`/nutritionists/${user.id}/appointments/${appointment.id}/payment-status`, {
        method: 'PATCH',
        body: JSON.stringify({ requesterId: user.id, status: 'paid', provider: 'manual' }),
      });
      setPaidIds((prev) => new Set([...prev, appointment.id]));
      showToast({ type: 'success', title: 'Turno marcado como cobrado' });
    } catch (error) {
      showToast({ type: 'error', title: 'No se pudo marcar como cobrado', message: error instanceof Error ? error.message : 'Intentá nuevamente.' });
    } finally {
      setMarkingPaidId(null);
    }
  };

  const scheduled = appointments.filter((a) => a.status === 'scheduled' || a.status === 'confirmed');
  const past = appointments.filter((a) => a.status === 'completed' || a.status === 'cancelled');

  const filteredAppointments = useMemo(() => {
    if (statusFilter === 'all') return appointments;
    return appointments.filter((a) => a.status === statusFilter);
  }, [appointments, statusFilter]);

  const Header = (
    <View>
      <LinearGradient
        colors={themeColors.gradients.blue}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.header}
      >
        <View style={styles.hCircle1} />
        <View style={styles.hCircle2} />
        <View style={styles.headerInner}>
          <View>
            <Text style={styles.headerTitle}>Mis Turnos</Text>
            <Text style={styles.headerSub}>
              {isLoading ? 'Cargando...' : `${scheduled.length} próximo${scheduled.length !== 1 ? 's' : ''} (agendados + confirmados)`}
            </Text>
          </View>
          <View style={styles.headerIconWrap}>
            <Ionicons name="calendar-outline" size={28} color="rgba(255,255,255,0.9)" />
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{appointments.filter((a) => a.status === 'scheduled').length}</Text>
            <Text style={styles.statLabel}>Agendados</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{appointments.filter((a) => a.status === 'confirmed').length}</Text>
            <Text style={styles.statLabel}>Confirmados</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{appointments.filter((a) => a.status === 'cancelled').length}</Text>
            <Text style={styles.statLabel}>Cancelados</Text>
          </View>
        </View>
      </LinearGradient>

      {/* View toggle */}
      <View style={styles.toggleRow}>
        <Pressable
          style={({ hovered, focused, pressed }) => [
            styles.toggleBtn,
            {
              backgroundColor: themeColors.white,
              borderColor: themeColors.border,
            },
            styles.webCursor,
            viewMode === 'list' && [styles.toggleBtnActive, { backgroundColor: themeColors.primary, borderColor: themeColors.primary }],
            hovered && styles.interactiveHover,
            focused && [styles.interactiveFocus, { borderColor: focusBorderColor }],
            pressed && styles.interactivePressed,
          ]}
          onPress={() => setViewMode('list')}
          accessibilityRole="button"
          accessibilityLabel="Ver turnos en lista"
        >
          <Ionicons name="list-outline" size={16} color={viewMode === 'list' ? '#fff' : themeColors.gray} />
          <Text style={[styles.toggleText, { color: themeColors.gray }, viewMode === 'list' && styles.toggleTextActive]}>Lista</Text>
        </Pressable>
        <Pressable
          style={({ hovered, focused, pressed }) => [
            styles.toggleBtn,
            {
              backgroundColor: themeColors.white,
              borderColor: themeColors.border,
            },
            styles.webCursor,
            viewMode === 'agenda' && [styles.toggleBtnActive, { backgroundColor: themeColors.primary, borderColor: themeColors.primary }],
            hovered && styles.interactiveHover,
            focused && [styles.interactiveFocus, { borderColor: focusBorderColor }],
            pressed && styles.interactivePressed,
          ]}
          onPress={() => setViewMode('agenda')}
          accessibilityRole="button"
          accessibilityLabel="Ver turnos en agenda"
        >
          <Ionicons name="calendar-outline" size={16} color={viewMode === 'agenda' ? '#fff' : themeColors.gray} />
          <Text style={[styles.toggleText, { color: themeColors.gray }, viewMode === 'agenda' && styles.toggleTextActive]}>Agenda</Text>
        </Pressable>
      </View>

      {/* Reminder settings shortcut — nutritionists only */}
      {user?.userType === 'nutritionist' ? (
        <Pressable
          onPress={() => navigation.navigate('NutritionistReminderSettings')}
          style={({ hovered, pressed }) => [
            styles.reminderLink,
            { backgroundColor: themeColors.background, borderColor: themeColors.border },
            hovered && { opacity: 0.85 },
            pressed && { opacity: 0.75 },
            Platform.OS === 'web' && { cursor: 'pointer' },
          ]}
          accessibilityRole="button"
        >
          <Ionicons name="mail-open-outline" size={14} color={themeColors.primary} />
          <Text style={[styles.reminderLinkText, { color: themeColors.primary }]}>Configurar recordatorios de turno</Text>
          <Ionicons name="chevron-forward" size={14} color={themeColors.grayMid} />
        </Pressable>
      ) : null}

      {/* Status filter tabs */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterTabsContent} style={styles.filterTabsScroll}>
        {[
          { key: 'all', label: 'Todos' },
          { key: 'scheduled', label: 'Agendados' },
          { key: 'confirmed', label: 'Confirmados' },
          { key: 'cancelled', label: 'Cancelados' },
        ].map((tab) => {
          const isActive = statusFilter === tab.key;
          return (
            <Pressable
              key={tab.key}
              onPress={() => setStatusFilter(tab.key)}
              style={({ hovered, pressed }) => [
                styles.filterTab,
                { borderColor: themeColors.border, backgroundColor: themeColors.white },
                isActive && { backgroundColor: themeColors.primaryLight, borderColor: themeColors.primary },
                hovered && styles.interactiveHover,
                pressed && styles.interactivePressed,
                Platform.OS === 'web' && { cursor: 'pointer' },
              ]}
              accessibilityRole="button"
            >
              <Text style={[styles.filterTabText, { color: themeColors.gray }, isActive && { color: themeColors.primary, fontWeight: '800' }]}>{tab.label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );

  if (viewMode === 'agenda') {
    return (
      <SafeAreaView style={[styles.root, { backgroundColor: themeColors.background }]}>
        <ScrollView contentContainerStyle={styles.list}>
          <View style={[styles.contentWrap, { maxWidth: contentMaxWidth }]}>
            {Header}
            {!isLoading && loadError ? (
              <ScreenErrorState
                title={loadError.title}
                description={loadError.description}
                icon={loadError.icon}
                retryLabel={loadError.retryLabel}
                onRetry={loadAppointments}
                secondaryLabel="Volver al inicio"
                onSecondary={() => navigation.navigate('Dashboard')}
              />
            ) : null}
            <AgendaView
              appointments={filteredAppointments}
              user={user}
              onCancel={cancelAppointment}
              onConfirm={confirmAppointment}
              onPay={payAppointment}
              onMarkPaid={markAsPaid}
              paidIds={paidIds}
              markingPaidId={markingPaidId}
              onDownloadReminder={handleDownloadReminder}
              onSendReminder={handleSendReminder}
              weekOffset={weekOffset}
              onPrevWeek={() => setWeekOffset((w) => w - 1)}
              onNextWeek={() => setWeekOffset((w) => w + 1)}
              themeColors={themeColors}
              focusBorderColor={focusBorderColor}
              statusConfig={statusConfig}
            />
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: themeColors.background }]}>
      <FlatList
        data={filteredAppointments}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View>
            {Header}
            {filteredAppointments.length > 0 ? (
              <SectionHeader
                title="Turnos"
                subtitle={isLoading ? 'Actualizando...' : `${filteredAppointments.length} turno${filteredAppointments.length !== 1 ? 's' : ''}`}
                style={styles.sectionHeader}
              />
            ) : null}
            {isLoading ? (
              <View style={styles.skeletonWrap}>
                <SkeletonCard lines={2} />
                <SkeletonCard lines={2} />
              </View>
            ) : null}
          </View>
        }
        renderItem={({ item }) => (
          <View style={[styles.contentWrap, { maxWidth: contentMaxWidth }]}>
            <AppointmentCard
              item={item}
              user={user}
              onCancel={cancelAppointment}
              onConfirm={confirmAppointment}
              onPay={payAppointment}
              onMarkPaid={markAsPaid}
              isPaid={paidIds.has(item.id)}
              isMarkingPaid={markingPaidId === item.id}
              onDownloadReminder={handleDownloadReminder}
              onSendReminder={handleSendReminder}
              themeColors={themeColors}
              focusBorderColor={focusBorderColor}
              statusConfig={statusConfig}
            />
          </View>
        )}
        ListEmptyComponent={
          !isLoading && loadError ? (
            <View style={[styles.contentWrap, { maxWidth: contentMaxWidth }]}>
              <ScreenErrorState
                title={loadError.title}
                description={loadError.description}
                icon={loadError.icon}
                retryLabel={loadError.retryLabel}
                onRetry={loadAppointments}
                secondaryLabel="Volver al inicio"
                onSecondary={() => navigation.navigate('Dashboard')}
              />
            </View>
          ) : !isLoading ? (
            <View style={[styles.contentWrap, { maxWidth: contentMaxWidth }]}>
              <EmptyState
                icon="calendar-outline"
                title="Todavía no tenés turnos"
                description="Agendá una consulta para empezar tu seguimiento."
                ctaLabel={
                  user.userType === 'patient'
                    ? hasLinkedNutri ? 'Ir a mis nutricionistas' : 'Buscar nutricionista'
                    : 'Definir disponibilidad'
                }
                onCta={() =>
                  user.userType === 'patient'
                    ? hasLinkedNutri
                      ? navigation.navigate('MyNutritionists')
                      : navigation.navigate('Discover')
                    : navigation.navigate('NutritionistAvailability')
                }
                secondaryLabel={
                  user.userType === 'patient'
                    ? hasLinkedNutri ? 'Buscar nutricionista' : 'Ir a match ideal'
                    : 'Volver al inicio'
                }
                onSecondary={() =>
                  user.userType === 'patient'
                    ? hasLinkedNutri
                      ? navigation.navigate('Discover')
                      : navigation.navigate('RecommendedNutritionists')
                    : navigation.navigate('Dashboard')
                }
              />
            </View>
          ) : null
        }
        ListHeaderComponentStyle={[styles.contentWrap, { maxWidth: contentMaxWidth }]}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  webCursor: Platform.OS === 'web' ? { cursor: 'pointer' } : {},
  interactiveHover: { opacity: 0.96 },
  interactiveFocus: { borderWidth: 2, borderColor: '#111827' },
  interactivePressed: { opacity: 0.9, transform: [{ scale: 0.985 }] },
  root: { flex: 1, backgroundColor: colors.background },
  list: { paddingBottom: 32 },
  contentWrap: { width: '100%', alignSelf: 'center' },

  // Header
  header: { paddingTop: 28, paddingBottom: 28, paddingHorizontal: 24, overflow: 'hidden' },
  hCircle1: { position: 'absolute', width: 180, height: 180, borderRadius: 90, backgroundColor: 'rgba(255,255,255,0.07)', top: -50, right: -40 },
  hCircle2: { position: 'absolute', width: 120, height: 120, borderRadius: 60, backgroundColor: 'rgba(255,255,255,0.05)', bottom: -20, left: -20 },
  headerInner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 },
  headerTitle: { fontSize: 28, fontWeight: '900', color: '#fff', marginBottom: 4 },
  headerSub: { fontSize: 14, color: 'rgba(255,255,255,0.8)' },
  headerIconWrap: { width: 56, height: 56, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
  statsRow: { flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: radius.xl, paddingVertical: 14 },
  statItem: { flex: 1, alignItems: 'center' },
  statValue: { fontSize: 22, fontWeight: '900', color: '#fff' },
  statLabel: { fontSize: 11, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
  statDivider: { width: 1, backgroundColor: 'rgba(255,255,255,0.25)' },

  // Toggle
  toggleRow: { flexDirection: 'row', marginHorizontal: 16, marginTop: 14, gap: 8 },
  toggleBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, borderRadius: radius.lg, backgroundColor: colors.white, borderWidth: 1.5, borderColor: colors.border, ...shadows.sm },
  toggleBtnActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  toggleText: { fontSize: 14, fontWeight: '700', color: colors.gray },
  toggleTextActive: { color: '#fff' },

  sectionHeader: { marginHorizontal: 20, marginTop: 20, marginBottom: 4 },
  reminderLink: { flexDirection: 'row', alignItems: 'center', gap: 7, marginHorizontal: 16, marginTop: 10, paddingHorizontal: 12, paddingVertical: 9, borderRadius: radius.full, borderWidth: 1 },
  reminderLinkText: { flex: 1, fontSize: 12.5, fontWeight: '700' },
  filterTabsScroll: { marginTop: 10 },
  filterTabsContent: { paddingHorizontal: 16, gap: 8 },
  filterTab: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: radius.full, borderWidth: 1.5 },
  filterTabText: { fontSize: 12, fontWeight: '700' },
  skeletonWrap: { paddingHorizontal: 16, marginTop: 8 },

  // Agenda
  agendaContainer: { marginTop: 4 },
  weekNav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginHorizontal: 16, marginTop: 16, marginBottom: 12 },
  weekNavBtn: { width: 36, height: 36, borderRadius: 12, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  weekLabel: { fontSize: 14, fontWeight: '700', color: colors.dark },

  dayChipsScroll: { flexShrink: 0 },
  dayChipsContent: { paddingHorizontal: 16, gap: 8 },
  dayChip: { alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.lg, backgroundColor: colors.white, borderWidth: 1.5, borderColor: colors.border, minWidth: 52 },
  dayChipSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  dayChipName: { fontSize: 11, fontWeight: '600', color: colors.gray, marginBottom: 3 },
  dayChipNameSelected: { color: 'rgba(255,255,255,0.85)' },
  dayChipNum: { fontSize: 17, fontWeight: '900', color: colors.dark },
  dayChipNumSelected: { color: '#fff' },
  dayChipNumToday: { color: colors.primary },
  dayDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: colors.primary, marginTop: 3 },
  dayDotSelected: { backgroundColor: '#fff' },

  dayHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginHorizontal: 16, marginTop: 16, marginBottom: 4 },
  dayHeaderText: { fontSize: 14, fontWeight: '800', color: colors.dark },
  countChip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.full },
  countChipText: { fontSize: 12, fontWeight: '700' },

  dayEmpty: { alignItems: 'center', paddingVertical: 40, paddingHorizontal: 32, gap: 10 },
  dayEmptyTitle: { fontSize: 16, fontWeight: '800', color: colors.dark },
  dayEmptyText: { fontSize: 13, color: colors.gray, textAlign: 'center', lineHeight: 19 },

  // Card
  card: { marginHorizontal: 16, marginTop: 10, overflow: 'hidden' },
  dateBand: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.background, paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.border },
  dateBandDay: { fontSize: 13, fontWeight: '700', color: colors.darkMid },
  timePill: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.primaryLight, borderRadius: radius.full, paddingHorizontal: 10, paddingVertical: 4 },
  timePillText: { fontSize: 12, fontWeight: '700', color: colors.primary },
  cardBody: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 },
  avatarWrap: { flexShrink: 0 },
  avatar: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 20, fontWeight: '900', color: '#fff' },
  info: { flex: 1 },
  name: { fontSize: 17, fontWeight: '800', color: colors.dark },
  roleLabel: { fontSize: 12, color: colors.gray, marginTop: 2 },

  // Actions
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 16, paddingBottom: 16 },
  cancelBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, borderWidth: 1.5, borderColor: colors.error, borderRadius: radius.md, paddingVertical: 10 },
  cancelText: { color: colors.error, fontWeight: '700', fontSize: 13 },
  primaryActionButton: { flex: 1, minWidth: 120 },

  downloadBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginHorizontal: 16, marginBottom: 12, paddingVertical: 8, borderRadius: radius.md, borderWidth: 1 },
  downloadBtnText: { fontSize: 12.5, fontWeight: '700' },
  nutriActions: { flexDirection: 'row', gap: 8, marginHorizontal: 16, marginBottom: 12 },
  nutriActionBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingVertical: 8, borderRadius: radius.md, borderWidth: 1 },
  nutriActionText: { fontSize: 12.5, fontWeight: '700' },

});
