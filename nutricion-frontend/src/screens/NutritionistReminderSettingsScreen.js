import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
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
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { apiRequest } from '../services/api';
import { showToast } from '../services/feedback';
import { getHttpErrorState } from '../services/httpErrors';
import { loadPlanKey } from '../services/planAccess';
import { colors, getThemeColors, radius, shadows } from '../theme';
import { useAppTheme } from '../components/theme/AppThemeProvider';
import AppCard from '../components/ui/AppCard';
import EmptyState from '../components/ui/EmptyState';
import PrimaryButton from '../components/ui/PrimaryButton';
import ScreenErrorState from '../components/ui/ScreenErrorState';
import SectionHeader from '../components/ui/SectionHeader';

const CHANNEL_LABELS = {
  none: 'No enviar',
  email: 'Solo email',
  whatsapp: 'Solo WhatsApp',
  both: 'Email + WhatsApp',
};

const CHANNEL_ICONS = {
  none: 'ban-outline',
  email: 'mail-outline',
  whatsapp: 'logo-whatsapp',
  both: 'layers-outline',
};

const ACCENT_PRESETS = ['#0EA5A4', '#7F1D1D', '#4F46E5', '#D97706', '#DB2777'];
const BACKGROUND_PRESETS = ['#ECFEFF', '#FEF2F2', '#111827', '#FFF7ED', '#F3E8FF'];
const TEXT_PRESETS = ['#0F172A', '#1F2937', '#3F1D2E', '#F8FAFC'];

function ActionPressable({
  style,
  children,
  accessibilityRole = 'button',
  focusBorderColor = '#111827',
  ...props
}) {
  return (
    <Pressable
      {...props}
      accessibilityRole={accessibilityRole}
      style={({ hovered, focused, pressed }) => [
        style,
        Platform.OS === 'web' ? { cursor: 'pointer' } : null,
        hovered ? styles.interactiveHover : null,
        focused ? [styles.interactiveFocus, { borderColor: focusBorderColor }] : null,
        pressed ? styles.interactivePressed : null,
      ]}
    >
      {children}
    </Pressable>
  );
}

// Mini visual preview of a reminder template card
function TemplatePreviewCard({ template, settings, nutritionistName, matricula, isActive, themeColors, onPress, focusBorderColor }) {
  const bg = template.background_color || '#ECFEFF';
  const accent = template.accent_color || '#0EA5A4';
  const text = template.text_color || '#0F172A';
  const name = nutritionistName || 'Tu nombre';
  const mat = matricula || 'No informada';

  return (
    <ActionPressable
      style={[
        styles.templateCard,
        {
          borderColor: isActive ? themeColors.primary : themeColors.border,
          borderWidth: isActive ? 2 : 1.5,
        },
      ]}
      focusBorderColor={focusBorderColor}
      onPress={onPress}
    >
      {/* Accent top bar */}
      <View style={[styles.templateCardBar, { backgroundColor: accent }]} />
      <View style={[styles.templateCardBody, { backgroundColor: bg }]}>
        <View style={styles.templateCardLeft}>
          <View style={[styles.templateCardIconWrap, { backgroundColor: accent + '22' }]}>
            <Ionicons name="calendar-outline" size={16} color={accent} />
          </View>
        </View>
        <View style={styles.templateCardContent}>
          <Text style={[styles.templateCardTitle, { color: accent }]}>
            {template.name}
          </Text>
          <Text style={[styles.templateCardLine, { color: text }]} numberOfLines={1}>
            Lic. {name}
          </Text>
          <Text style={[styles.templateCardLine, { color: text, opacity: 0.7 }]} numberOfLines={1}>
            Mat. {mat}
          </Text>
          <Text style={[styles.templateCardLine, { color: text, opacity: 0.7 }]} numberOfLines={1}>
            Martes 18:30
          </Text>
        </View>
        {isActive ? (
          <Ionicons name="checkmark-circle" size={18} color={themeColors.primary} style={styles.templateCardCheck} />
        ) : null}
      </View>
    </ActionPressable>
  );
}

const MASCOT_IMAGE = require('../../assets/mascot-nutria.png');

// Full reminder card preview (shown at bottom)
const LOGO_SIZES = { sm: 28, md: 42, lg: 58 };
const LOGO_POSITION_STYLE = {
  'bottom-right': { bottom: 10, right: 10 },
  'bottom-left':  { bottom: 10, left: 10 },
  'top-right':    { top: 10, right: 10 },
  'top-left':     { top: 10, left: 10 },
};

function ReminderPreviewCard({ settings, selectedTemplate, nutritionistName, matricula, logoOption, logoData, logoSize, logoPosition }) {
  const bg = settings?.background_color || selectedTemplate?.background_color || '#ECFEFF';
  const accent = settings?.accent_color || selectedTemplate?.accent_color || '#0EA5A4';
  const textColor = settings?.text_color || selectedTemplate?.text_color || '#0F172A';
  const name = nutritionistName || 'Tu nombre';
  const mat = matricula || 'No informada';
  const notice = settings?.cancellation_notice || 'Si no podés asistir, cancelá o reprogramá con 24h de anticipación.';

  const showLogo = logoOption === 'mascot' || (logoOption === 'custom' && logoData);
  const logoSource = logoOption === 'custom' && logoData ? { uri: logoData } : MASCOT_IMAGE;
  const logoPx = LOGO_SIZES[logoSize] || 42;
  const isTop = logoPosition?.startsWith('top-');
  const isLeft = logoPosition?.endsWith('-left');

  const logoImage = showLogo ? (
    <Image
      source={logoSource}
      style={{ width: logoPx, height: logoPx, opacity: 0.75, borderRadius: 6 }}
      resizeMode="contain"
    />
  ) : null;

  return (
    <View style={[styles.previewCard, { backgroundColor: bg }]}>
      {/* Top accent band */}
      <View style={[styles.previewBand, { backgroundColor: accent }]}>
        <Ionicons name="calendar-outline" size={14} color="#fff" />
        <Text style={styles.previewBandText}>Recordatorio de turno</Text>
      </View>
      <View style={styles.previewBody}>
        {/* Logo top row */}
        {showLogo && isTop ? (
          <View style={[styles.previewLogoRow, isLeft ? { justifyContent: 'flex-start' } : { justifyContent: 'flex-end' }]}>
            {logoImage}
          </View>
        ) : null}

        <View style={styles.previewRow}>
          <View style={[styles.previewIconWrap, { backgroundColor: accent + '22' }]}>
            <Ionicons name="person-outline" size={15} color={accent} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.previewLabel, { color: accent }]}>Nutricionista</Text>
            <Text style={[styles.previewValue, { color: textColor }]}>Lic. {name}</Text>
          </View>
        </View>

        <View style={styles.previewDivider} />

        <View style={styles.previewRow}>
          <View style={[styles.previewIconWrap, { backgroundColor: accent + '22' }]}>
            <Ionicons name="ribbon-outline" size={15} color={accent} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.previewLabel, { color: accent }]}>Matrícula</Text>
            <Text style={[styles.previewValue, { color: textColor }]}>{mat}</Text>
          </View>
        </View>

        <View style={styles.previewDivider} />

        <View style={styles.previewRow}>
          <View style={[styles.previewIconWrap, { backgroundColor: accent + '22' }]}>
            <Ionicons name="time-outline" size={15} color={accent} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.previewLabel, { color: accent }]}>Día y horario</Text>
            <Text style={[styles.previewValue, { color: textColor }]}>Martes 18:30</Text>
          </View>
        </View>

        <View style={[styles.previewNoticeWrap, { borderColor: accent + '44', backgroundColor: accent + '11' }]}>
          <Ionicons name="information-circle-outline" size={14} color={accent} style={{ marginTop: 1 }} />
          <Text style={[styles.previewNoticeText, { color: textColor }]}>{notice}</Text>
        </View>

        {/* Logo bottom row */}
        {showLogo && !isTop ? (
          <View style={[styles.previewLogoRow, { marginTop: 10 }, isLeft ? { justifyContent: 'flex-start' } : { justifyContent: 'flex-end' }]}>
            {logoImage}
          </View>
        ) : null}
      </View>
    </View>
  );
}

export default function NutritionistReminderSettingsScreen({ user }) {
  const navigation = useNavigation();
  const { resolvedTheme, isDark } = useAppTheme();
  const themeColors = getThemeColors(resolvedTheme);
  const focusBorderColor = isDark ? themeColors.darkMid : '#111827';

  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [templates, setTemplates] = useState([]);
  const [settings, setSettings] = useState(null);
  const [persistenceAvailable, setPersistenceAvailable] = useState(true);
  const [planKey, setPlanKey] = useState('free');
  const [matricula, setMatricula] = useState('');
  const [logoOption, setLogoOption] = useState('none'); // 'none' | 'mascot' | 'custom'
  const [logoData, setLogoData] = useState(null);       // base64 data URI for custom
  const [logoSize, setLogoSize] = useState('md');       // 'sm' | 'md' | 'lg'
  const [logoPosition, setLogoPosition] = useState('bottom-right'); // 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left'
  const [isPickingLogo, setIsPickingLogo] = useState(false);

  // Load cached plan key on mount
  useEffect(() => {
    loadPlanKey().then((key) => setPlanKey(key || 'free'));
  }, []);

  const isPaidPlan = planKey === 'pro' || planKey === 'studio' || planKey === 'elite';

  const loadSettings = useCallback(async () => {
    if (!user?.id || user?.userType !== 'nutritionist') return;
    setIsLoading(true);
    try {
      setLoadError(null);
      const data = await apiRequest(`/nutritionists/${user.id}/reminder-settings`);
      setSettings(data.settings || null);
      setTemplates(Array.isArray(data.templates) ? data.templates : []);
      setPersistenceAvailable(data.persistenceAvailable !== false);
      if (data.settings?.matricula) setMatricula(data.settings.matricula);
      if (data.settings?.logo_option) setLogoOption(data.settings.logo_option);
      if (data.settings?.logo_data) setLogoData(data.settings.logo_data);
      if (data.settings?.logo_size) setLogoSize(data.settings.logo_size);
      if (data.settings?.logo_position) setLogoPosition(data.settings.logo_position);
      // Refresh plan key from subscription if returned
      if (data.planKey) setPlanKey(data.planKey);
    } catch (error) {
      setLoadError(getHttpErrorState(error, 'No se pudo cargar la configuración'));
    } finally {
      setIsLoading(false);
    }
  }, [user?.id, user?.userType]);

  useFocusEffect(
    useCallback(() => {
      loadSettings();
    }, [loadSettings])
  );

  const selectedTemplate = useMemo(() => {
    if (!settings?.template_key) return null;
    return templates.find((item) => item.key === settings.template_key) || null;
  }, [settings?.template_key, templates]);

  const setField = (key, value) => setSettings((prev) => ({ ...(prev || {}), [key]: value }));

  const fileInputRef = useRef(null);

  const pickLogo = useCallback(async () => {
    if (isPickingLogo) return;

    // Web: use hidden file input to avoid losing user-gesture context
    if (Platform.OS === 'web') {
      if (fileInputRef.current) fileInputRef.current.click();
      return;
    }

    setIsPickingLogo(true);
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (perm.status !== 'granted') {
        showToast({ type: 'warning', title: 'Permiso requerido', message: 'Habilitá el acceso a la galería para elegir un logo.' });
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      if (result.canceled || !result.assets?.[0]?.uri) return;
      const manipulated = await ImageManipulator.manipulateAsync(
        result.assets[0].uri,
        [{ resize: { width: 200 } }],
        { compress: 0.75, format: ImageManipulator.SaveFormat.PNG, base64: true }
      );
      if (manipulated.base64) {
        setLogoData(`data:image/png;base64,${manipulated.base64}`);
      }
    } catch (error) {
      showToast({
        type: 'error',
        title: 'No se pudo cargar la imagen',
        message: error instanceof Error ? error.message : 'Intentá nuevamente.',
      });
    } finally {
      setIsPickingLogo(false);
    }
  }, [isPickingLogo]);

  const handleWebFileChange = useCallback((e) => {
    const file = e.target?.files?.[0];
    if (!file) return;
    setIsPickingLogo(true);
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result;
      if (typeof dataUrl === 'string') setLogoData(dataUrl);
      setIsPickingLogo(false);
    };
    reader.onerror = () => {
      showToast({ type: 'error', title: 'No se pudo cargar la imagen', message: 'Intentá con otro archivo.' });
      setIsPickingLogo(false);
    };
    reader.readAsDataURL(file);
  }, []);

  const applyTemplate = (template) => {
    if (!template) return;
    setSettings((prev) => ({
      ...(prev || {}),
      template_key: template.key,
      accent_color: template.accent_color,
      background_color: template.background_color,
      text_color: template.text_color,
    }));
  };

  const handleSave = async () => {
    if (!user?.id || !settings) return;
    setIsSaving(true);
    try {
      const data = await apiRequest(`/nutritionists/${user.id}/reminder-settings`, {
        method: 'PATCH',
        body: JSON.stringify({
          deliveryChannel: settings.delivery_channel,
          templateKey: settings.template_key,
          accentColor: settings.accent_color,
          backgroundColor: settings.background_color,
          textColor: settings.text_color,
          cancellationNotice: settings.cancellation_notice,
          matricula: matricula.trim(),
          logoOption,
          logoData: logoOption === 'custom' ? logoData : null,
          logoSize,
          logoPosition,
        }),
      });
      setSettings(data.settings || settings);
      setTemplates(Array.isArray(data.templates) ? data.templates : templates);
      setPersistenceAvailable(data.persistenceAvailable !== false);
      if (data.settings?.matricula) setMatricula(data.settings.matricula);
      if (data.settings?.logo_option) setLogoOption(data.settings.logo_option);
      if (data.settings?.logo_data) setLogoData(data.settings.logo_data);
      if (data.settings?.logo_size) setLogoSize(data.settings.logo_size);
      if (data.settings?.logo_position) setLogoPosition(data.settings.logo_position);
      showToast({
        type: 'success',
        title: 'Recordatorios actualizados',
        message: 'La configuración quedó guardada.',
      });
    } catch (error) {
      showToast({
        type: 'error',
        title: 'No se pudo guardar',
        message: error instanceof Error ? error.message : 'Intentá nuevamente.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  if (user?.userType !== 'nutritionist') {
    return (
      <SafeAreaView style={[styles.root, { backgroundColor: themeColors.background }]}>
        <EmptyState
          icon="mail-outline"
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
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <LinearGradient
          colors={themeColors.gradients.teal}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.header}
        >
          <View style={styles.headerIcon}>
            <Ionicons name="mail-open-outline" size={24} color="#fff" />
          </View>
          <View style={styles.headerTextWrap}>
            <Text style={styles.headerTitle}>Recordatorios de turnos</Text>
            <Text style={styles.headerSubtitle}>
              Al confirmar el turno el paciente recibe un recordatorio por email y/o WhatsApp con los datos del turno.
            </Text>
          </View>
        </LinearGradient>

        {/* Plan gate: upsell banner for free plan */}
        {!isPaidPlan ? (
          <AppCard
            style={[
              styles.card,
              {
                backgroundColor: isDark ? '#1E1A2E' : '#F5F3FF',
                borderColor: '#7C3AED',
                borderWidth: 1.5,
              },
            ]}
          >
            <View style={styles.upsellRow}>
              <View style={[styles.upsellIconWrap, { backgroundColor: '#7C3AED22' }]}>
                <Ionicons name="lock-closed" size={22} color="#7C3AED" />
              </View>
              <View style={styles.upsellTextWrap}>
                <Text style={[styles.upsellTitle, { color: isDark ? '#C4B5FD' : '#5B21B6' }]}>
                  Recordatorios personalizados
                </Text>
                <Text style={[styles.upsellDesc, { color: isDark ? '#A78BFA' : '#7C3AED' }]}>
                  Disponible en el plan Pro. Personalizá el diseño, incluí tu matrícula y elegí si enviás por email, WhatsApp o ambos.
                </Text>
              </View>
            </View>
            <ActionPressable
              style={[styles.upsellBtn, { backgroundColor: '#7C3AED' }]}
              focusBorderColor="#7C3AED"
              onPress={() => navigation.navigate('NutritionistSubscription')}
            >
              <Ionicons name="arrow-up-circle-outline" size={16} color="#fff" />
              <Text style={styles.upsellBtnText}>Ver planes</Text>
            </ActionPressable>
          </AppCard>
        ) : null}

        {loadError ? (
          <ScreenErrorState
            title={loadError.title}
            description={loadError.description}
            icon={loadError.icon}
            retryLabel={loadError.retryLabel}
            onRetry={loadSettings}
            style={styles.errorState}
          />
        ) : null}

        {!settings && !isLoading ? null : (
          <>
            {/* Delivery channel */}
            <AppCard
              style={[
                styles.card,
                {
                  backgroundColor: themeColors.white,
                  borderColor: themeColors.border,
                  borderWidth: isDark ? 1 : 0,
                  opacity: isPaidPlan ? 1 : 0.55,
                },
              ]}
              pointerEvents={isPaidPlan ? 'auto' : 'none'}
            >
              <SectionHeader
                title="Canal de envío"
                subtitle="¿Cómo recibe el recordatorio el paciente?"
              />
              <View style={styles.channelWrap}>
                {Object.entries(CHANNEL_LABELS).map(([key, label]) => {
                  const active = settings?.delivery_channel === key;
                  return (
                    <ActionPressable
                      key={key}
                      style={[
                        styles.channelItem,
                        {
                          borderColor: active ? themeColors.primary : themeColors.border,
                          backgroundColor: active ? themeColors.primaryLight : themeColors.background,
                        },
                      ]}
                      focusBorderColor={focusBorderColor}
                      onPress={() => setField('delivery_channel', key)}
                    >
                      <Ionicons
                        name={CHANNEL_ICONS[key]}
                        size={15}
                        color={active ? themeColors.primary : themeColors.gray}
                        style={{ marginRight: 6 }}
                      />
                      <Text style={[styles.channelText, { color: active ? themeColors.primary : themeColors.darkMid }]}>
                        {label}
                      </Text>
                    </ActionPressable>
                  );
                })}
              </View>
            </AppCard>

            {/* Professional info */}
            <AppCard
              style={[
                styles.card,
                {
                  backgroundColor: themeColors.white,
                  borderColor: themeColors.border,
                  borderWidth: isDark ? 1 : 0,
                  opacity: isPaidPlan ? 1 : 0.55,
                },
              ]}
              pointerEvents={isPaidPlan ? 'auto' : 'none'}
            >
              <SectionHeader
                title="Datos del profesional"
                subtitle="Aparecen en el recordatorio"
              />
              <Text style={[styles.inputLabel, { color: themeColors.gray }]}>
                Matrícula profesional
              </Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    borderColor: themeColors.border,
                    color: themeColors.dark,
                    backgroundColor: themeColors.background,
                  },
                ]}
                value={matricula}
                onChangeText={setMatricula}
                placeholder="Ej: MN 12345 o MP 67890"
                placeholderTextColor={themeColors.grayMid}
                autoCapitalize="characters"
              />
              <Text style={[styles.inputHint, { color: themeColors.gray }]}>
                Tu nombre ya se incluye automáticamente desde tu perfil.
              </Text>
            </AppCard>

            {/* Template picker */}
            <AppCard
              style={[
                styles.card,
                {
                  backgroundColor: themeColors.white,
                  borderColor: themeColors.border,
                  borderWidth: isDark ? 1 : 0,
                  opacity: isPaidPlan ? 1 : 0.55,
                },
              ]}
              pointerEvents={isPaidPlan ? 'auto' : 'none'}
            >
              <SectionHeader title="Diseño del recordatorio" subtitle="Elegí una plantilla visual" />
              <View style={styles.templatesWrap}>
                {templates.map((template) => (
                  <TemplatePreviewCard
                    key={template.key}
                    template={template}
                    settings={settings}
                    nutritionistName={user?.name}
                    matricula={matricula}
                    isActive={settings?.template_key === template.key}
                    themeColors={themeColors}
                    focusBorderColor={focusBorderColor}
                    onPress={() => applyTemplate(template)}
                  />
                ))}
              </View>

              <SectionHeader title="Colores personalizados" subtitle="Ajuste rápido" />
              <View style={styles.colorSection}>
                <Text style={[styles.colorLabel, { color: themeColors.gray }]}>Acento</Text>
                <View style={styles.colorRow}>
                  {ACCENT_PRESETS.map((colorCode) => (
                    <ActionPressable
                      key={colorCode}
                      style={[
                        styles.colorDot,
                        {
                          backgroundColor: colorCode,
                          borderColor:
                            settings?.accent_color === colorCode ? themeColors.dark : 'transparent',
                        },
                      ]}
                      onPress={() => setField('accent_color', colorCode)}
                    />
                  ))}
                </View>

                <Text style={[styles.colorLabel, { color: themeColors.gray }]}>Fondo</Text>
                <View style={styles.colorRow}>
                  {BACKGROUND_PRESETS.map((colorCode) => (
                    <ActionPressable
                      key={colorCode}
                      style={[
                        styles.colorDot,
                        {
                          backgroundColor: colorCode,
                          borderColor:
                            settings?.background_color === colorCode
                              ? themeColors.dark
                              : 'transparent',
                        },
                      ]}
                      onPress={() => setField('background_color', colorCode)}
                    />
                  ))}
                </View>

                <Text style={[styles.colorLabel, { color: themeColors.gray }]}>Texto</Text>
                <View style={styles.colorRow}>
                  {TEXT_PRESETS.map((colorCode) => (
                    <ActionPressable
                      key={colorCode}
                      style={[
                        styles.colorDot,
                        {
                          backgroundColor: colorCode,
                          borderColor:
                            settings?.text_color === colorCode ? themeColors.primary : 'transparent',
                        },
                      ]}
                      onPress={() => setField('text_color', colorCode)}
                    />
                  ))}
                </View>
              </View>

              {/* Logo section */}
              <SectionHeader title="Logo de la tarjeta" subtitle="Tamaño y posición configurables" />
              <View style={styles.logoOptionsRow}>
                {[
                  { key: 'none', label: 'Sin logo', icon: 'ban-outline' },
                  { key: 'mascot', label: 'Mascota', icon: 'paw-outline' },
                  { key: 'custom', label: 'Personalizado', icon: 'image-outline' },
                ].map((opt) => {
                  const active = logoOption === opt.key;
                  return (
                    <ActionPressable
                      key={opt.key}
                      style={[
                        styles.logoOptionBtn,
                        {
                          borderColor: active ? themeColors.primary : themeColors.border,
                          backgroundColor: active ? themeColors.primaryLight : themeColors.background,
                        },
                      ]}
                      focusBorderColor={focusBorderColor}
                      onPress={() => setLogoOption(opt.key)}
                    >
                      <Ionicons name={opt.icon} size={15} color={active ? themeColors.primary : themeColors.gray} />
                      <Text style={[styles.logoOptionText, { color: active ? themeColors.primary : themeColors.darkMid }]}>
                        {opt.label}
                      </Text>
                    </ActionPressable>
                  );
                })}
              </View>

              {logoOption !== 'none' ? (
                <>
                  <Text style={[styles.inputLabel, { color: themeColors.gray }]}>Tamaño</Text>
                  <View style={styles.logoOptionsRow}>
                    {[
                      { key: 'sm', label: 'Pequeño' },
                      { key: 'md', label: 'Mediano' },
                      { key: 'lg', label: 'Grande' },
                    ].map((opt) => {
                      const active = logoSize === opt.key;
                      return (
                        <ActionPressable
                          key={opt.key}
                          style={[
                            styles.logoOptionBtn,
                            {
                              borderColor: active ? themeColors.primary : themeColors.border,
                              backgroundColor: active ? themeColors.primaryLight : themeColors.background,
                            },
                          ]}
                          focusBorderColor={focusBorderColor}
                          onPress={() => setLogoSize(opt.key)}
                        >
                          <Text style={[styles.logoOptionText, { color: active ? themeColors.primary : themeColors.darkMid }]}>
                            {opt.label}
                          </Text>
                        </ActionPressable>
                      );
                    })}
                  </View>

                  <Text style={[styles.inputLabel, { color: themeColors.gray }]}>Posición</Text>
                  <View style={styles.logoPosGrid}>
                    {[
                      { key: 'top-left',     icon: 'arrow-up-left' },
                      { key: 'top-right',    icon: 'arrow-up' },
                      { key: 'bottom-left',  icon: 'arrow-down' },
                      { key: 'bottom-right', icon: 'arrow-down' },
                    ].map(({ key }) => {
                      const active = logoPosition === key;
                      const label = {
                        'top-left': 'Sup. izq.',
                        'top-right': 'Sup. der.',
                        'bottom-left': 'Inf. izq.',
                        'bottom-right': 'Inf. der.',
                      }[key];
                      return (
                        <ActionPressable
                          key={key}
                          style={[
                            styles.logoPosBtn,
                            {
                              borderColor: active ? themeColors.primary : themeColors.border,
                              backgroundColor: active ? themeColors.primaryLight : themeColors.background,
                            },
                          ]}
                          focusBorderColor={focusBorderColor}
                          onPress={() => setLogoPosition(key)}
                        >
                          <Text style={[styles.logoOptionText, { color: active ? themeColors.primary : themeColors.darkMid }]}>
                            {label}
                          </Text>
                        </ActionPressable>
                      );
                    })}
                  </View>
                </>
              ) : null}

              {logoOption === 'custom' && Platform.OS === 'web' ? (
                // Hidden native file input for web — triggered by pickLogo
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={handleWebFileChange}
                />
              ) : null}

              {logoOption === 'custom' ? (
                <ActionPressable
                  style={[
                    styles.logoPickerBtn,
                    { borderColor: themeColors.border, backgroundColor: themeColors.background },
                  ]}
                  focusBorderColor={focusBorderColor}
                  disabled={isPickingLogo}
                  onPress={pickLogo}
                >
                  {logoData ? (
                    <Image source={{ uri: logoData }} style={styles.logoPickerThumb} resizeMode="contain" />
                  ) : (
                    <Ionicons name="cloud-upload-outline" size={20} color={themeColors.gray} />
                  )}
                  <Text style={[styles.logoPickerText, { color: themeColors.gray }]}>
                    {isPickingLogo ? 'Cargando...' : logoData ? 'Cambiar imagen' : 'Elegir imagen'}
                  </Text>
                </ActionPressable>
              ) : null}

              <Text style={[styles.inputLabel, { color: themeColors.gray }]}>
                Mensaje de cancelación / reprogramación
              </Text>
              <TextInput
                style={[
                  styles.textArea,
                  {
                    borderColor: themeColors.border,
                    color: themeColors.dark,
                    backgroundColor: themeColors.background,
                  },
                ]}
                multiline
                value={settings?.cancellation_notice || ''}
                onChangeText={(value) => setField('cancellation_notice', value)}
                placeholder="Ej: Si no podés asistir, cancelá o reprogramá con 24h de anticipación."
                placeholderTextColor={themeColors.grayMid}
              />
            </AppCard>

            {/* Live preview */}
            <View style={styles.previewSection}>
              <Text style={[styles.previewSectionLabel, { color: themeColors.gray }]}>
                Vista previa del recordatorio
              </Text>
              <ReminderPreviewCard
                settings={settings}
                selectedTemplate={selectedTemplate}
                nutritionistName={user?.name}
                matricula={matricula}
                logoOption={logoOption}
                logoData={logoData}
                logoSize={logoSize}
                logoPosition={logoPosition}
              />
            </View>

            {!persistenceAvailable ? (
              <View
                style={[
                  styles.warningBox,
                  {
                    borderColor: '#F59E0B',
                    backgroundColor: isDark ? 'rgba(120,53,15,0.45)' : '#FFFBEB',
                  },
                ]}
              >
                <Ionicons name="warning-outline" size={16} color="#B45309" />
                <Text style={styles.warningText}>
                  Falta crear la tabla SQL de recordatorios en Supabase para guardar estos cambios.
                </Text>
              </View>
            ) : null}

            <PrimaryButton
              label={isSaving ? 'Guardando...' : 'Guardar configuración'}
              onPress={handleSave}
              disabled={isSaving || isLoading || !settings || !isPaidPlan}
              icon={<Ionicons name="save-outline" size={18} color="#fff" />}
              gradient={themeColors.gradients.teal}
              style={styles.saveButton}
            />
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: 16, paddingBottom: 28 },
  header: {
    borderRadius: radius.xl,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  headerIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTextWrap: { flex: 1 },
  headerTitle: { color: '#fff', fontSize: 18, fontWeight: '800' },
  headerSubtitle: { color: 'rgba(255,255,255,0.9)', fontSize: 12.5, marginTop: 2 },

  // Upsell banner
  upsellRow: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  upsellIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  upsellTextWrap: { flex: 1 },
  upsellTitle: { fontSize: 14.5, fontWeight: '800', marginBottom: 4 },
  upsellDesc: { fontSize: 13, lineHeight: 18 },
  upsellBtn: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: radius.full,
  },
  upsellBtnText: { color: '#fff', fontWeight: '700', fontSize: 13.5 },

  card: { borderRadius: radius.xl, padding: 14, marginTop: 10, ...shadows.card },

  // Channel chips
  channelWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  channelItem: {
    borderWidth: 1,
    borderRadius: radius.full,
    paddingHorizontal: 12,
    paddingVertical: 9,
    flexDirection: 'row',
    alignItems: 'center',
  },
  channelText: { fontSize: 13, fontWeight: '700' },

  // Inputs
  inputLabel: { marginTop: 6, fontSize: 12.5, fontWeight: '700', marginBottom: 6 },
  inputHint: { fontSize: 11.5, marginTop: 4, lineHeight: 16 },
  input: {
    height: 44,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    fontSize: 13.5,
  },
  textArea: {
    minHeight: 88,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: 10,
    textAlignVertical: 'top',
    fontSize: 13,
    lineHeight: 18,
  },

  // Template cards
  templatesWrap: { marginTop: 8, gap: 10 },
  templateCard: {
    borderRadius: radius.lg,
    overflow: 'hidden',
  },
  templateCardBar: { height: 5 },
  templateCardBody: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    gap: 10,
  },
  templateCardLeft: { flexShrink: 0 },
  templateCardIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  templateCardContent: { flex: 1 },
  templateCardTitle: { fontSize: 13.5, fontWeight: '800', marginBottom: 2 },
  templateCardLine: { fontSize: 11.5, fontWeight: '500', lineHeight: 16 },
  templateCardCheck: { flexShrink: 0 },

  // Color section
  colorSection: { marginTop: 8 },
  colorLabel: { fontSize: 12.5, fontWeight: '700', marginTop: 8, marginBottom: 6 },
  colorRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  colorDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
  },

  // Live preview section
  previewSection: { marginTop: 10 },
  previewSectionLabel: {
    fontSize: 12.5,
    fontWeight: '700',
    marginBottom: 8,
    paddingHorizontal: 2,
  },
  previewCard: {
    borderRadius: radius.xl,
    overflow: 'hidden',
    ...shadows.card,
  },
  previewBand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  previewBandText: { color: '#fff', fontWeight: '800', fontSize: 13 },
  previewBody: { padding: 14 },
  previewRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 4 },
  previewIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  previewLabel: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.3 },
  previewValue: { fontSize: 13.5, fontWeight: '700' },
  previewDivider: { height: 1, backgroundColor: 'rgba(0,0,0,0.07)', marginVertical: 2 },
  previewNoticeWrap: {
    marginTop: 12,
    flexDirection: 'row',
    gap: 7,
    alignItems: 'flex-start',
    borderWidth: 1,
    borderRadius: radius.md,
    padding: 10,
  },
  previewNoticeText: { flex: 1, fontSize: 12, lineHeight: 17 },
  previewLogoRow: { flexDirection: 'row', marginBottom: 4 },
  logoOptionsRow: { flexDirection: 'row', gap: 8, marginTop: 8, flexWrap: 'wrap' },
  logoOptionBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderRadius: radius.full, paddingHorizontal: 12, paddingVertical: 8 },
  logoOptionText: { fontSize: 12.5, fontWeight: '700' },
  logoPosGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  logoPosBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 8, minWidth: '45%' },
  logoPickerBtn: { marginTop: 10, flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderStyle: 'dashed', borderRadius: radius.lg, padding: 14 },
  logoPickerThumb: { width: 40, height: 40, borderRadius: 8 },
  logoPickerText: { fontSize: 13, fontWeight: '600' },

  saveButton: { marginTop: 14 },
  warningBox: {
    marginTop: 12,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: 10,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'flex-start',
  },
  warningText: { color: '#92400E', flex: 1, fontSize: 12.5, lineHeight: 18 },
  errorState: { marginTop: 12 },
  interactiveHover: { opacity: 0.96 },
  interactiveFocus: { borderWidth: 2 },
  interactivePressed: { opacity: 0.9, transform: [{ scale: 0.985 }] },
});
