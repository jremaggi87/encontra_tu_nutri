import { useEffect, useMemo, useState } from 'react';
import { Image, Modal, Platform, Pressable, SafeAreaView, ScrollView, StyleSheet, Switch, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import PatientProfileForm from '../components/PatientProfileForm';
import NutritionistProfileForm from '../components/NutritionistProfileForm';
import InsuranceSearch from '../components/InsuranceSearch';
import { gestationalWeekFromLmp } from '../services/pregnancy';
import { apiRequest } from '../services/api';
import { showToast } from '../services/feedback';
import { getHttpErrorState } from '../services/httpErrors';
import { GENDER_OPTIONS } from '../services/profileOptions';
import { colors, getThemeColors, radius } from '../theme';
import { useAppTheme } from '../components/theme/AppThemeProvider';
import AppCard from '../components/ui/AppCard';
import Badge from '../components/ui/Badge';
import PrimaryButton from '../components/ui/PrimaryButton';
import ScreenErrorState from '../components/ui/ScreenErrorState';

const mascotSource = require('../../assets/mascot-nutria.png');
const THEME_OPTIONS = [
  { key: 'system', label: 'Sistema' },
  { key: 'light', label: 'Claro' },
  { key: 'dark', label: 'Oscuro' },
];

const parseStoredDietaryPreferences = (value) =>
  typeof value === 'string'
    ? value.split(',').map((item) => item.trim()).filter(Boolean)
    : [];

const getInitialForm = (user) => ({
  name: user?.name || '',
  email: user?.email || '',
  photoUrl: user?.photoUrl || '',
  age: user?.age ? String(user.age) : '',
  gender: user?.gender || '',
  address: user?.address || '',
  newPassword: '',
  confirmPassword: '',
  phone: user?.phone || '',
  patientInsurance: user?.patientInsurance || '',
  dietaryPreferences: parseStoredDietaryPreferences(user?.dietaryPreferences),
  diseases: user?.diseases || '',
  searchGoal: user?.searchGoal || '',
  treatmentGoal: user?.treatmentGoal || '',
  activityLevel: user?.activityLevel || '',
  heightCm: user?.heightCm ? String(user.heightCm) : '',
  isPregnant: user?.isPregnant ?? false,
  lmpDate: user?.lmpDate || '',
  preGestationalWeightKg: user?.preGestationalWeightKg ? String(user.preGestationalWeightKg) : '',
  degree: user?.degree || '',
  specialty: user?.specialty || '',
  servicesOffered: Array.isArray(user?.servicesOffered) ? user.servicesOffered : [],
  nutritionistGoals: Array.isArray(user?.nutritionistGoals) ? user.nutritionistGoals : [],
  insuranceOptions: Array.isArray(user?.insuranceOptions) ? user.insuranceOptions : [],
  consultationPrice:
    user?.consultationPrice !== null && user?.consultationPrice !== undefined
      ? String(user.consultationPrice)
      : '',
});

function FieldLabel({ children, color }) {
  return <Text style={[styles.label, color ? { color } : null]}>{children}</Text>;
}

function SectionCard({ title, icon, children, themeColors, isDark }) {
  return (
    <AppCard
      style={[
        styles.sectionCard,
      ]}
    >
      <View style={styles.sectionHeader}>
        <View style={[styles.sectionIconWrap, { backgroundColor: themeColors.primaryLight }]}>
          <Ionicons name={icon} size={16} color={themeColors.primary} />
        </View>
        <Text style={[styles.sectionTitle, { color: themeColors.dark }]}>{title}</Text>
      </View>
      {children}
    </AppCard>
  );
}

function ActionPressable({
  style,
  activeOpacity,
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
        hovered ? { opacity: 0.96 } : null,
        focused ? { borderWidth: 2, borderColor: focusBorderColor } : null,
        pressed ? { opacity: 0.9, transform: [{ scale: 0.985 }] } : null,
      ]}
    >
      {children}
    </Pressable>
  );
}

// ── LmpDatePicker ──────────────────────────────────────────────────────────────
// Realistic range: FUM must be within the last 42 weeks and not in the future.

function LmpDatePicker({ value, onChange, themeColors, isDark }) {
  const [open, setOpen] = useState(false);
  const [y, setY] = useState(() => (value ? value.slice(0, 4) : ''));
  const [mo, setMo] = useState(() => (value ? value.slice(5, 7) : ''));
  const [d, setD] = useState(() => (value ? value.slice(8, 10) : ''));
  const [err, setErr] = useState('');

  useEffect(() => {
    setY(value ? value.slice(0, 4) : '');
    setMo(value ? value.slice(5, 7) : '');
    setD(value ? value.slice(8, 10) : '');
  }, [value]);

  const minDateStr = (() => {
    const dt = new Date();
    dt.setDate(dt.getDate() - 294); // 42 weeks
    return dt.toLocaleDateString('es-AR', { day: 'numeric', month: 'short', year: 'numeric' });
  })();

  function handleConfirm() {
    if (!y || !mo || !d) { setErr('Completá todos los campos'); return; }
    const yi = parseInt(y, 10); const mi = parseInt(mo, 10); const di = parseInt(d, 10);
    if (isNaN(yi) || isNaN(mi) || isNaN(di)) { setErr('Valores inválidos'); return; }
    if (mi < 1 || mi > 12) { setErr('El mes debe ser entre 1 y 12'); return; }
    if (di < 1 || di > 31) { setErr('El día debe ser entre 1 y 31'); return; }
    const dateStr = `${yi}-${String(mi).padStart(2, '0')}-${String(di).padStart(2, '0')}`;
    const date = new Date(dateStr + 'T12:00:00');
    if (isNaN(date.getTime())) { setErr('Fecha inválida'); return; }
    const minDate = new Date(); minDate.setDate(minDate.getDate() - 294);
    const maxDate = new Date();
    if (date < minDate) { setErr('La FUM no puede ser hace más de 42 semanas'); return; }
    if (date > maxDate) { setErr('La FUM no puede ser en el futuro'); return; }
    onChange(dateStr);
    setOpen(false);
    setErr('');
  }

  const displayValue = value
    ? new Date(value + 'T12:00:00').toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' })
    : null;

  const inputStyle = [
    styles.input,
    { borderColor: themeColors.border, color: themeColors.dark, backgroundColor: isDark ? '#111827' : themeColors.background },
  ];

  return (
    <>
      <Pressable
        onPress={() => { setErr(''); setOpen(true); }}
        style={[
          styles.input,
          { borderColor: themeColors.border, backgroundColor: isDark ? '#111827' : themeColors.background,
            flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
        ]}
      >
        <Text style={{ color: displayValue ? themeColors.dark : themeColors.grayMid, fontSize: 15 }}>
          {displayValue || 'Seleccioná la fecha'}
        </Text>
        <Ionicons name="calendar-outline" size={18} color={themeColors.grayMid} />
      </Pressable>

      <Modal visible={open} transparent animationType="fade">
        <View style={lmpStyles.overlay}>
          <View style={[lmpStyles.sheet, { backgroundColor: themeColors.white }]}>
            <Text style={[lmpStyles.title, { color: themeColors.dark }]}>Fecha de última menstruación</Text>
            <Text style={[lmpStyles.hint, { color: themeColors.gray }]}>
              Rango válido: a partir del {minDateStr} (máx. 42 semanas) hasta hoy.
            </Text>
            <View style={lmpStyles.fieldsRow}>
              <View style={{ flex: 2 }}>
                <Text style={[lmpStyles.fieldLabel, { color: themeColors.gray }]}>Año</Text>
                <TextInput style={inputStyle} value={y} onChangeText={setY} keyboardType="numeric" maxLength={4} placeholder="2025" placeholderTextColor={themeColors.grayMid} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[lmpStyles.fieldLabel, { color: themeColors.gray }]}>Mes</Text>
                <TextInput style={inputStyle} value={mo} onChangeText={setMo} keyboardType="numeric" maxLength={2} placeholder="1–12" placeholderTextColor={themeColors.grayMid} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[lmpStyles.fieldLabel, { color: themeColors.gray }]}>Día</Text>
                <TextInput style={inputStyle} value={d} onChangeText={setD} keyboardType="numeric" maxLength={2} placeholder="1–31" placeholderTextColor={themeColors.grayMid} />
              </View>
            </View>
            {err ? <Text style={lmpStyles.errText}>{err}</Text> : null}
            <View style={lmpStyles.actions}>
              <Pressable onPress={() => setOpen(false)} style={[lmpStyles.cancelBtn, { borderColor: themeColors.border }]}>
                <Text style={[lmpStyles.cancelText, { color: themeColors.gray }]}>Cancelar</Text>
              </Pressable>
              <Pressable onPress={handleConfirm} style={lmpStyles.confirmBtn}>
                <Text style={lmpStyles.confirmText}>Confirmar</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const lmpStyles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  sheet: { borderRadius: 20, padding: 20, width: '100%', maxWidth: 360, gap: 12 },
  title: { fontSize: 16, fontWeight: '700' },
  hint: { fontSize: 12, lineHeight: 18 },
  fieldsRow: { flexDirection: 'row', gap: 8 },
  fieldLabel: { fontSize: 11, fontWeight: '600', marginBottom: 4 },
  errText: { fontSize: 12, color: '#EF4444', fontWeight: '600' },
  actions: { flexDirection: 'row', gap: 10, marginTop: 4 },
  cancelBtn: { flex: 1, borderWidth: 1.5, borderRadius: 100, alignItems: 'center', paddingVertical: 11 },
  cancelText: { fontWeight: '600', fontSize: 14 },
  confirmBtn: { flex: 1, backgroundColor: '#EC4899', borderRadius: 100, alignItems: 'center', paddingVertical: 11 },
  confirmText: { fontWeight: '700', color: '#fff', fontSize: 14 },
});

export default function ProfileScreen({ user, onProfileUpdated, onLogout, navigation }) {
  const { preference, resolvedTheme, isDark, setPreference } = useAppTheme();
  const themeColors = getThemeColors(resolvedTheme);
  const focusBorderColor = isDark ? themeColors.darkMid : '#111827';
  const { width } = useWindowDimensions();
  const contentMaxWidth = width >= 1200 ? 1040 : width >= 992 ? 920 : '100%';
  const [form, setForm] = useState(getInitialForm(user));
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [ratingData, setRatingData] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const themedFormStyles = useMemo(
    () => ({
      ...styles,
      label: [styles.label, { color: themeColors.gray }],
      input: [
        styles.input,
        {
          borderColor: themeColors.border,
          color: themeColors.dark,
          backgroundColor: isDark ? '#111827' : themeColors.background,
        },
      ],
      optionChip: [
        styles.optionChip,
        {
          borderColor: themeColors.border,
          backgroundColor: themeColors.white,
        },
      ],
      optionChipActive: [
        styles.optionChipActive,
        {
          borderColor: themeColors.primary,
          backgroundColor: themeColors.primaryLight,
        },
      ],
      optionChipText: [styles.optionChipText, { color: themeColors.gray }],
      optionChipTextActive: [styles.optionChipTextActive, { color: themeColors.primary }],
    }),
    [isDark, themeColors]
  );

  useEffect(() => { setForm(getInitialForm(user)); }, [user]);

  useEffect(() => {
    if (!user?.id || user?.userType !== 'nutritionist') return;
    apiRequest(`/nutritionists/${user.id}/rating`)
      .then((data) => setRatingData(data))
      .catch(() => {});
  }, [user?.id, user?.userType]);

  const loadProfile = async () => {
    if (!user?.id) return;
    setIsLoading(true);
    try {
      setLoadError(null);
      const data = await apiRequest(`/users/${user.id}`);
      onProfileUpdated(data.user);
    } catch (error) {
      setLoadError(getHttpErrorState(error, 'No se pudo cargar tu perfil'));
      showToast({
        type: 'error',
        title: 'No se pudo cargar tu perfil',
        message: error instanceof Error ? error.message : 'Intentá nuevamente.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, [user?.id]);

  const createdDateText = useMemo(() => {
    if (!user?.createdAt) return 'No disponible';
    return new Date(user.createdAt).toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' });
  }, [user?.createdAt]);

  const handleSave = async () => {
    if (!user?.id) {
      showToast({ type: 'error', title: 'No hay sesión activa', message: 'Volvé a iniciar sesión.' });
      return;
    }

    const payload = {};
    if (form.name.trim() && form.name.trim() !== user.name) payload.name = form.name.trim();
    if (form.email.trim() && form.email.trim().toLowerCase() !== user.email) payload.email = form.email.trim().toLowerCase();
    if (form.age.trim()) payload.age = Number(form.age.trim());
    if (form.gender !== (user.gender || '')) payload.gender = form.gender;
    if (form.photoUrl.trim() !== (user.photoUrl || '')) payload.photoUrl = form.photoUrl.trim();
    if (form.address.trim() !== (user.address || '')) payload.address = form.address.trim();
    if (form.newPassword.trim()) {
      if (form.newPassword.trim().length < 6) {
        showToast({ type: 'error', title: 'Contraseña muy corta', message: 'Debe tener al menos 6 caracteres.' });
        return;
      }
      if (form.newPassword.trim() !== form.confirmPassword.trim()) {
        showToast({ type: 'error', title: 'Las contraseñas no coinciden', message: 'Verificá que ambos campos sean iguales.' });
        return;
      }
      payload.password = form.newPassword.trim();
    }

    if (user.userType === 'patient') {
      payload.phone = form.phone.trim();
      payload.patientInsurance = form.patientInsurance;
      payload.dietaryPreferences = form.dietaryPreferences;
      payload.diseases = form.diseases.trim();
      payload.searchGoal = form.searchGoal;
      payload.treatmentGoal = form.treatmentGoal;
      payload.activityLevel = form.activityLevel;
      if (form.heightCm.trim()) payload.heightCm = Number(form.heightCm.trim());
      payload.isPregnant = form.isPregnant;
      payload.lmpDate = form.isPregnant && form.lmpDate ? form.lmpDate : null;
      payload.preGestationalWeightKg = form.isPregnant && form.preGestationalWeightKg.trim() ? Number(form.preGestationalWeightKg.trim()) : null;
    } else {
      payload.degree = form.degree.trim();
      payload.specialty = form.specialty.trim();
      payload.servicesOffered = form.servicesOffered;
      payload.nutritionistGoals = form.nutritionistGoals;
      payload.insuranceOptions = form.insuranceOptions;
      payload.consultationPrice = Number(form.consultationPrice || 0);
    }

    setIsSaving(true);
    try {
      const data = await apiRequest(`/users/${user.id}`, { method: 'PUT', body: JSON.stringify(payload) });
      onProfileUpdated(data.user);
      setForm((prev) => ({ ...prev, newPassword: '' }));
      showToast({ type: 'success', title: 'Perfil actualizado', message: 'Tus cambios ya se guardaron.' });
    } catch (error) {
      showToast({
        type: 'error',
        title: 'No se pudo actualizar el perfil',
        message: error instanceof Error ? error.message : 'Intentá nuevamente.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleUploadPhoto = async () => {
    if (!user?.id) {
      showToast({ type: 'error', title: 'No hay sesión activa', message: 'Volvé a iniciar sesión.' });
      return;
    }
    setIsUploadingPhoto(true);
    try {
      const ImagePicker = await import('expo-image-picker');
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (permission.status !== 'granted') {
        showToast({
          type: 'warning',
          title: 'Permiso requerido',
          message: 'Debes habilitar permisos para elegir una imagen.',
        });
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 0.9,
      });
      if (result.canceled || !result.assets?.[0]?.uri) return;
      const asset = result.assets[0];
      const Manipulator = await import('expo-image-manipulator');
      const { manipulateAsync, SaveFormat } = Manipulator;
      const manipulated = await manipulateAsync(asset.uri, [{ resize: { width: 900 } }], {
        compress: 0.7,
        format: SaveFormat.JPEG,
        base64: true,
      });
      if (!manipulated.base64) return;
      const data = await apiRequest(`/users/${user.id}/photo/upload`, {
        method: 'POST',
        body: JSON.stringify({ userId: user.id, base64: manipulated.base64, mimeType: 'image/jpeg' }),
      });
      if (data?.user) { onProfileUpdated(data.user); } else if (data?.photoUrl) { onProfileUpdated({ ...user, photoUrl: data.photoUrl }); }
      setForm((prev) => ({ ...prev, photoUrl: data?.photoUrl || prev.photoUrl }));
      showToast({ type: 'success', title: 'Foto actualizada', message: 'Tu foto de perfil ya se guardó.' });
    } catch (error) {
      showToast({
        type: 'error',
        title: 'No se pudo subir la foto',
        message: error instanceof Error
          ? error.message.includes('expo-image-picker') || error.message.includes('expo-image-manipulator')
            ? 'Instalá dependencias: npx expo install expo-image-picker expo-image-manipulator'
            : error.message
          : 'Intentá nuevamente.',
      });
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  const initials = (user?.name || 'U').charAt(0).toUpperCase();
  const isNutri = user?.userType === 'nutritionist';
  const heroGradient = isNutri ? themeColors.gradients.green : themeColors.gradients.teal;
  const reviewSuffix = ratingData?.totalRatings === 1 ? '' : 's';
  const reviewLabel = ratingData?.totalRatings ? ` · ${ratingData.totalRatings} reseña${reviewSuffix}` : '';
  const nextThemeLabel = resolvedTheme === 'dark' ? 'claro' : 'oscuro';

  const handleQuickThemeToggle = () => {
    setPreference(resolvedTheme === 'dark' ? 'light' : 'dark');
  };

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: themeColors.background }]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

        {/* Hero */}
        <View style={[styles.contentWrap, { maxWidth: contentMaxWidth }]}>
        <LinearGradient colors={heroGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
          <View style={styles.hCircle1} />
          <View style={styles.hCircle2} />

          <View style={styles.heroInner}>
            {/* Avatar */}
            <ActionPressable
              style={styles.avatarWrap}
              onPress={handleUploadPhoto}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel="Cambiar foto de perfil"
            >
              {form.photoUrl ? (
                <Image source={{ uri: form.photoUrl }} style={styles.avatarImg} resizeMode="cover" />
              ) : (
                <Text style={styles.avatarInitial}>{initials}</Text>
              )}
              <View style={styles.avatarCamera}>
                <Ionicons name="camera-outline" size={14} color="#fff" />
              </View>
            </ActionPressable>

            {/* Info */}
            <View style={styles.heroInfo}>
              <Text style={styles.heroName}>{user?.name || 'Usuario'}</Text>
              <Text style={styles.heroEmail}>{user?.email || ''}</Text>
              <View
                style={styles.roleBadgeWrap}
              >
                <Badge
                  label={isNutri ? 'Nutricionista' : 'Paciente'}
                  icon={<Ionicons name={isNutri ? 'medkit-outline' : 'person-outline'} size={12} color={themeColors.primary} />}
                  backgroundColor={isDark ? '#111827' : '#FFFFFF'}
                  color={themeColors.primary}
                  style={[
                    styles.roleBadge,
                    {
                      borderColor: isDark ? themeColors.border : 'transparent',
                      borderWidth: isDark ? 1 : 0,
                    },
                  ]}
                />
              </View>
              {isNutri && ratingData?.averageRating ? (
                <Badge
                  label={`${Number(ratingData.averageRating).toFixed(1)}${reviewLabel}`}
                  icon={<Ionicons name="star" size={12} color="#F59E0B" />}
                  backgroundColor="rgba(255,255,255,0.2)"
                  color="#fff"
                  style={styles.ratingBadge}
                />
              ) : null}
            </View>

            <Image source={mascotSource} style={styles.mascot} resizeMode="contain" />
          </View>

          {/* Member since */}
          <View style={styles.memberRow}>
            <Ionicons name="calendar-outline" size={13} color="rgba(255,255,255,0.7)" />
            <Text style={styles.memberText}>Miembro desde {createdDateText}</Text>
          </View>
        </LinearGradient>
        </View>

        {loadError ? (
          <View style={[styles.contentWrap, { maxWidth: contentMaxWidth }]}>
            <ScreenErrorState
              title={loadError.title}
              description={loadError.description}
              icon={loadError.icon}
              retryLabel={loadError.retryLabel}
              onRetry={loadProfile}
              secondaryLabel="Volver al inicio"
              onSecondary={() => navigation.navigate('Dashboard')}
            />
          </View>
        ) : null}

        {/* Personal data */}
        <SectionCard title="Datos personales" icon="person-outline" themeColors={themeColors} isDark={isDark}>
          <FieldLabel color={themeColors.gray}>Nombre completo</FieldLabel>
          <TextInput style={themedFormStyles.input} value={form.name} onChangeText={(v) => setForm((p) => ({ ...p, name: v }))} />

          <FieldLabel color={themeColors.gray}>Correo electrónico</FieldLabel>
          <TextInput style={themedFormStyles.input} value={form.email} onChangeText={(v) => setForm((p) => ({ ...p, email: v }))} autoCapitalize="none" keyboardType="email-address" />

          <FieldLabel color={themeColors.gray}>Edad</FieldLabel>
          <TextInput style={themedFormStyles.input} value={form.age} onChangeText={(v) => setForm((p) => ({ ...p, age: v }))} keyboardType="numeric" />

          <FieldLabel color={themeColors.gray}>Talla (cm)</FieldLabel>
          <TextInput style={themedFormStyles.input} value={form.heightCm} onChangeText={(v) => setForm((p) => ({ ...p, heightCm: v }))} keyboardType="decimal-pad" placeholder="Ej: 165" placeholderTextColor={themeColors.grayMid} />

          <FieldLabel color={themeColors.gray}>Género</FieldLabel>
          <View style={styles.chipsRow}>
            {GENDER_OPTIONS.map((option) => {
              const selected = form.gender === option;
              return (
                <ActionPressable
                  key={option}
                  style={[
                    styles.chip,
                    {
                      borderColor: themeColors.border,
                      backgroundColor: themeColors.white,
                    },
                    selected && {
                      borderColor: themeColors.primary,
                      backgroundColor: themeColors.primaryLight,
                    },
                  ]}
                  focusBorderColor={focusBorderColor}
                  onPress={() => setForm((p) => ({ ...p, gender: option }))}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityLabel={`Seleccionar género ${option}`}
                >
                  <Text style={[styles.chipText, { color: themeColors.gray }, selected && { color: themeColors.primary, fontWeight: '700' }]}>{option}</Text>
                </ActionPressable>
              );
            })}
          </View>

          <FieldLabel color={themeColors.gray}>Dirección</FieldLabel>
          <TextInput style={themedFormStyles.input} value={form.address} onChangeText={(v) => setForm((p) => ({ ...p, address: v }))} />
        </SectionCard>

        {/* Photo section */}
        <SectionCard title="Foto de perfil" icon="camera-outline" themeColors={themeColors} isDark={isDark}>
          <FieldLabel color={themeColors.gray}>URL de imagen (opcional)</FieldLabel>
          <TextInput
            style={themedFormStyles.input}
            value={form.photoUrl}
            onChangeText={(v) => setForm((p) => ({ ...p, photoUrl: v }))}
            autoCapitalize="none"
            placeholder="https://..."
            placeholderTextColor={themeColors.grayMid}
          />

          <ActionPressable
            style={[styles.uploadBtn, isUploadingPhoto && styles.disabled]}
            focusBorderColor={focusBorderColor}
            onPress={handleUploadPhoto}
            disabled={isUploadingPhoto}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Subir foto desde galería"
          >
            <LinearGradient colors={themeColors.gradients.teal} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.uploadBtnInner}>
              <Ionicons name="cloud-upload-outline" size={18} color="#fff" />
              <Text style={styles.uploadBtnText}>{isUploadingPhoto ? 'Subiendo...' : 'Subir desde galería'}</Text>
            </LinearGradient>
          </ActionPressable>
        </SectionCard>

        {/* Patient gamification shortcut */}
        {!isNutri ? (
          <SectionCard title="Mis logros" icon="trophy-outline" themeColors={themeColors} isDark={isDark}>
            <ActionPressable
              style={[styles.outlineBtn, { borderColor: themeColors.primary }]}
              focusBorderColor={focusBorderColor}
              onPress={() => navigation.navigate('Achievements')}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel="Ver mis logros y nivel"
            >
              <Ionicons name="medal-outline" size={16} color={themeColors.primary} />
              <Text style={[styles.outlineBtnText, { color: themeColors.primary }]}>Ver mis logros y nivel</Text>
            </ActionPressable>
          </SectionCard>
        ) : null}

        {/* Patient-specific */}
        {!isNutri ? (
          <SectionCard title="Datos de salud" icon="heart-outline" themeColors={themeColors} isDark={isDark}>
            <FieldLabel color={themeColors.gray}>Obra social / prepaga</FieldLabel>
            <InsuranceSearch
              value={form.patientInsurance}
              onChange={(v) => setForm((p) => ({ ...p, patientInsurance: v }))}
              multi={false}
              placeholder="Buscar obra social..."
              themeColors={themeColors}
              isDark={isDark}
            />
            <PatientProfileForm form={form} setForm={setForm} styles={themedFormStyles} />

            {/* Embarazo */}
            <View style={[styles.pregnancyDivider, { borderTopColor: themeColors.border }]} />
            <View style={styles.pregnancyToggleRow}>
              <View style={[styles.pregnancyToggleIcon, { backgroundColor: '#FDF2F8' }]}>
                <Ionicons name="heart" size={16} color="#EC4899" />
              </View>
              <Text style={[styles.pregnancyToggleLabel, { color: themeColors.dark, flex: 1 }]}>Estoy embarazada</Text>
              <Switch
                value={!!form.isPregnant}
                onValueChange={(v) => setForm((p) => ({ ...p, isPregnant: v, lmpDate: v ? p.lmpDate : '', preGestationalWeightKg: v ? p.preGestationalWeightKg : '' }))}
                trackColor={{ false: themeColors.border, true: '#EC4899' }}
                thumbColor={form.isPregnant ? '#fff' : themeColors.grayMid}
              />
            </View>
            <Text style={[styles.pregnancyToggleSub, { color: themeColors.gray }]}>
              Activá esta opción para habilitar el seguimiento de ganancia de peso gestacional según las recomendaciones IOM 2009.
            </Text>
            {form.isPregnant ? (
              <View style={styles.pregnancyFields}>
                <FieldLabel color={themeColors.gray}>Fecha de última menstruación (FUM)</FieldLabel>
                <LmpDatePicker
                  value={form.lmpDate}
                  onChange={(v) => setForm((p) => ({ ...p, lmpDate: v }))}
                  themeColors={themeColors}
                  isDark={isDark}
                />
                {gestationalWeekFromLmp(form.lmpDate) != null && (
                  <Text style={[styles.pregnancyWeekInfo, { color: '#EC4899' }]}>
                    Semana gestacional actual: {gestationalWeekFromLmp(form.lmpDate)} semanas
                  </Text>
                )}
                <FieldLabel color={themeColors.gray}>Peso pregestacional (kg)</FieldLabel>
                <TextInput
                  style={[themedFormStyles.input, { marginTop: 8 }]}
                  placeholder="Ej: 62.5"
                  placeholderTextColor={themeColors.grayMid}
                  keyboardType="decimal-pad"
                  value={form.preGestationalWeightKg}
                  onChangeText={(v) => setForm((p) => ({ ...p, preGestationalWeightKg: v }))}
                />
              </View>
            ) : null}
          </SectionCard>
        ) : null}

        {/* Nutritionist-specific */}
        {isNutri ? (
          <SectionCard title="Datos profesionales" icon="medkit-outline" themeColors={themeColors} isDark={isDark}>
            <NutritionistProfileForm form={form} setForm={setForm} styles={themedFormStyles} themeColors={themeColors} isDark={isDark} />
            <ActionPressable
              style={[styles.outlineBtn, { borderColor: themeColors.primary }]}
              focusBorderColor={focusBorderColor}
              onPress={() => navigation.navigate('NutritionistAvailability')}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel="Gestionar disponibilidad"
            >
              <Ionicons name="time-outline" size={16} color={themeColors.primary} />
              <Text style={[styles.outlineBtnText, { color: themeColors.primary }]}>Gestionar disponibilidad</Text>
            </ActionPressable>
          </SectionCard>
        ) : null}

        {/* Appearance */}
        <SectionCard title="Apariencia" icon="contrast-outline" themeColors={themeColors} isDark={isDark}>
          <FieldLabel color={themeColors.gray}>Tema de la app</FieldLabel>
          <View style={styles.chipsRow}>
            {THEME_OPTIONS.map((option) => {
              const selected = preference === option.key;
              return (
                <ActionPressable
                  key={option.key}
                  style={[
                    styles.chip,
                    {
                      borderColor: themeColors.border,
                      backgroundColor: themeColors.white,
                    },
                    selected && {
                      borderColor: themeColors.primary,
                      backgroundColor: themeColors.primaryLight,
                    },
                  ]}
                  focusBorderColor={focusBorderColor}
                  onPress={() => setPreference(option.key)}
                  accessibilityRole="button"
                  accessibilityLabel={`Seleccionar tema ${option.label}`}
                >
                  <Text style={[styles.chipText, { color: themeColors.gray }, selected && { color: themeColors.primary, fontWeight: '700' }]}>
                    {option.label}
                  </Text>
                </ActionPressable>
              );
            })}
          </View>
          <ActionPressable
            style={[
              styles.quickThemeToggle,
              {
                borderColor: themeColors.primary,
                backgroundColor: themeColors.primaryLight,
              },
            ]}
            focusBorderColor={focusBorderColor}
            onPress={handleQuickThemeToggle}
            accessibilityRole="button"
            accessibilityLabel={`Cambiar a modo ${nextThemeLabel}`}
          >
            <Ionicons
              name={resolvedTheme === 'dark' ? 'sunny-outline' : 'moon-outline'}
              size={16}
              color={themeColors.primary}
            />
            <Text style={[styles.quickThemeToggleText, { color: themeColors.primary }]}>
              Cambiar a modo {nextThemeLabel}
            </Text>
          </ActionPressable>
          <Text style={[styles.themeHelperText, { color: themeColors.gray }]}>
            Tema activo: {resolvedTheme === 'dark' ? 'Oscuro' : 'Claro'}.
          </Text>
        </SectionCard>

        {/* Security */}
        <SectionCard title="Seguridad" icon="lock-closed-outline" themeColors={themeColors} isDark={isDark}>
          <FieldLabel color={themeColors.gray}>Nueva contraseña (opcional)</FieldLabel>
          <View style={styles.passwordRow}>
            <TextInput
              style={[themedFormStyles.input, styles.passwordInput]}
              value={form.newPassword}
              onChangeText={(v) => setForm((p) => ({ ...p, newPassword: v }))}
              secureTextEntry={!showPassword}
              placeholder="Dejar vacío para no cambiar"
              placeholderTextColor={themeColors.grayMid}
            />
            <Pressable style={styles.eyeBtn} onPress={() => setShowPassword((v) => !v)}>
              <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color={themeColors.grayMid} />
            </Pressable>
          </View>
          {form.newPassword.length > 0 && (
            <>
              <FieldLabel color={themeColors.gray}>Confirmar contraseña</FieldLabel>
              <View style={styles.passwordRow}>
                <TextInput
                  style={[themedFormStyles.input, styles.passwordInput]}
                  value={form.confirmPassword}
                  onChangeText={(v) => setForm((p) => ({ ...p, confirmPassword: v }))}
                  secureTextEntry={!showConfirmPassword}
                  placeholder="Repetí la nueva contraseña"
                  placeholderTextColor={themeColors.grayMid}
                />
                <Pressable style={styles.eyeBtn} onPress={() => setShowConfirmPassword((v) => !v)}>
                  <Ionicons name={showConfirmPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color={themeColors.grayMid} />
                </Pressable>
              </View>
            </>
          )}
        </SectionCard>

        {/* Save */}
        <PrimaryButton
          label={isSaving ? 'Guardando...' : isLoading ? 'Cargando...' : 'Guardar cambios'}
          onPress={handleSave}
          disabled={isLoading || isSaving}
          icon={<Ionicons name="checkmark-circle-outline" size={20} color="#fff" />}
          gradient={heroGradient}
          style={styles.saveBtnWrap}
        />

        {/* Logout */}
        <ActionPressable
          style={[styles.logoutBtn, { borderColor: themeColors.error }]}
          focusBorderColor={focusBorderColor}
          onPress={onLogout}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel="Cerrar sesión"
        >
          <Ionicons name="log-out-outline" size={18} color={themeColors.error} />
          <Text style={[styles.logoutText, { color: themeColors.error }]}>Cerrar sesión</Text>
        </ActionPressable>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { paddingBottom: 40 },
  contentWrap: { width: '100%', alignSelf: 'center' },

  // Hero
  hero: { paddingTop: 28, paddingBottom: 24, paddingHorizontal: 24, overflow: 'hidden' },
  hCircle1: { position: 'absolute', width: 200, height: 200, borderRadius: 100, backgroundColor: 'rgba(255,255,255,0.07)', top: -60, right: -40 },
  hCircle2: { position: 'absolute', width: 130, height: 130, borderRadius: 65, backgroundColor: 'rgba(255,255,255,0.05)', bottom: -20, left: -20 },
  heroInner: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 16 },
  avatarWrap: {
    width: 72, height: 72, borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center', justifyContent: 'center',
    overflow: 'hidden', borderWidth: 3, borderColor: 'rgba(255,255,255,0.7)',
    flexShrink: 0,
  },
  avatarImg: { width: 72, height: 72 },
  avatarInitial: { fontSize: 30, fontWeight: '900', color: '#fff' },
  avatarCamera: {
    position: 'absolute', bottom: 0, right: 0,
    width: 24, height: 24, borderRadius: 8,
    backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center',
  },
  heroInfo: { flex: 1 },
  heroName: { fontSize: 20, fontWeight: '900', color: '#fff', marginBottom: 2 },
  heroEmail: { fontSize: 12, color: 'rgba(255,255,255,0.75)', marginBottom: 6 },
  roleBadgeWrap: { alignSelf: 'flex-start' },
  roleBadge: { alignSelf: 'flex-start' },
  ratingBadge: { alignSelf: 'flex-start', marginTop: 6 },
  mascot: { width: 64, height: 64, flexShrink: 0 },
  memberRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  memberText: { fontSize: 12, color: 'rgba(255,255,255,0.7)' },

  // Section cards
  sectionCard: { marginHorizontal: 16, marginTop: 16, borderRadius: radius.xl, padding: 20 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 16 },
  sectionIconWrap: { width: 32, height: 32, borderRadius: 10, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: colors.dark },

  // Form fields
  label: { fontSize: 13, fontWeight: '600', color: colors.gray, marginBottom: 6, marginTop: 14 },
  input: {
    borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.md,
    padding: 14, fontSize: 15, color: colors.dark, backgroundColor: colors.background,
  },
  // Pregnancy
  pregnancyDivider: { borderTopWidth: 1, marginVertical: 16 },
  pregnancyToggleRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  pregnancyToggleIcon: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  pregnancyToggleLabel: { fontSize: 15, fontWeight: '700' },
  pregnancyToggleSub: { fontSize: 12, lineHeight: 18, marginTop: 6, marginBottom: 2 },
  pregnancyFields: { marginTop: 12, gap: 4 },
  pregnancyWeekInfo: { fontSize: 12, fontWeight: '700', marginBottom: 8 },

  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  chip: { borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.full, paddingHorizontal: 14, minHeight: 40, justifyContent: 'center' },
  chipActive: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  chipText: { color: colors.gray, fontSize: 13 },
  chipTextActive: { color: colors.primary, fontWeight: '700' },

  // Upload button
  uploadBtn: { marginTop: 14, borderRadius: radius.md, overflow: 'hidden' },
  uploadBtnInner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 13 },
  uploadBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },

  // Outline button
  outlineBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 14, borderWidth: 1.5, borderColor: colors.primary, borderRadius: radius.md, paddingVertical: 12 },
  outlineBtnText: { color: colors.primary, fontWeight: '700', fontSize: 14 },

  // Save button
  saveBtnWrap: { marginHorizontal: 16, marginTop: 20 },
  disabled: { opacity: 0.6 },

  // Logout
  logoutBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginHorizontal: 16, marginTop: 12, borderWidth: 1.5, borderColor: colors.error, borderRadius: radius.lg, paddingVertical: 14 },
  logoutText: { color: colors.error, fontWeight: '700', fontSize: 15 },

  // Passed to child forms
  optionsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 },
  optionChip: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.full, paddingHorizontal: 12, paddingVertical: 8 },
  optionChipActive: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  optionChipText: { color: colors.gray, fontSize: 13 },
  optionChipTextActive: { color: colors.primary, fontWeight: '700' },
  quickThemeToggle: {
    marginTop: 12,
    borderWidth: 1.5,
    borderRadius: radius.md,
    minHeight: 44,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  quickThemeToggleText: { fontSize: 14, fontWeight: '700' },
  themeHelperText: { marginTop: 10, color: colors.gray, fontSize: 12 },
  passwordRow: { flexDirection: 'row', alignItems: 'center' },
  passwordInput: { flex: 1 },
  eyeBtn: { padding: 8, marginLeft: 4 },
});
