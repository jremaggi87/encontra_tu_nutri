import { useState } from 'react';
import {
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { INSURANCE_OPTIONS } from '../services/insuranceOptions';
import {
  DIETARY_PREFERENCE_OPTIONS,
  GENDER_OPTIONS,
  NUTRITIONIST_SERVICE_OPTIONS,
  SPECIALTY_OPTIONS,
} from '../services/profileOptions';
import { colors, getThemeColors, radius, shadows } from '../theme';
import TestifyTechFooter from '../components/TestifyTechFooter';
import AppCard from '../components/ui/AppCard';
import PrimaryButton from '../components/ui/PrimaryButton';
import SectionHeader from '../components/ui/SectionHeader';
import StepProgress from '../components/ui/StepProgress';
import { useAppTheme } from '../components/theme/AppThemeProvider';

const API_BASE_URL =
  Platform.OS === 'android' ? 'http://10.0.2.2:3001' : 'http://localhost:3001';

// Color palette for insurance options
const INSURANCE_COLORS = {
  'OSDE':            { bg: '#EFF6FF', border: '#3B82F6', text: '#1D4ED8' },
  'Swiss Medical':   { bg: '#F0FDF4', border: '#22C55E', text: '#15803D' },
  'Medife':          { bg: '#FAF5FF', border: '#A855F7', text: '#7E22CE' },
  'Galeno':          { bg: '#FFF7ED', border: '#F97316', text: '#C2410C' },
  'Sancor Salud':    { bg: '#ECFDF5', border: '#10B981', text: '#065F46' },
  'Solo particular': { bg: '#F9FAFB', border: '#9CA3AF', text: '#4B5563' },
};

// Color palette for specialty options
const SPECIALTY_COLORS = {
  'Nutrición clínica':            { bg: '#EFF6FF', border: '#3B82F6', text: '#1D4ED8' },
  'Nutrición deportiva':          { bg: '#FFF7ED', border: '#F97316', text: '#C2410C' },
  'Nutrición funcional':          { bg: '#ECFDF5', border: '#10B981', text: '#065F46' },
  'Nutrición pediátrica':         { bg: '#FAF5FF', border: '#A855F7', text: '#7E22CE' },
  'Nutrición vegetariana/vegana': { bg: '#F0FDF4', border: '#22C55E', text: '#15803D' },
  'Nutrición para diabetes':      { bg: '#FFF1F2', border: '#F43F5E', text: '#BE123C' },
};

// Color palette for dietary preferences
const DIETARY_COLORS = {
  'Sin gluten (celíaco)': { bg: '#FFFBEB', border: '#F59E0B', text: '#92400E' },
  'Sin lactosa':          { bg: '#FEF3C7', border: '#D97706', text: '#78350F' },
  'Vegetariano':          { bg: '#F0FDF4', border: '#22C55E', text: '#15803D' },
  'Vegano':               { bg: '#ECFDF5', border: '#10B981', text: '#065F46' },
  'Keto':                 { bg: '#FAF5FF', border: '#A855F7', text: '#7E22CE' },
  'Diabetes friendly':    { bg: '#FFF1F2', border: '#F43F5E', text: '#BE123C' },
};

// Color palette for nutritionist services
const SERVICES_COLORS = {
  'Planes de alimentación': { bg: '#EFF6FF', border: '#3B82F6', text: '#1D4ED8' },
  'Bioimpedancia':          { bg: '#ECFDF5', border: '#10B981', text: '#065F46' },
  'Rutinas deportivas':     { bg: '#FFF7ED', border: '#F97316', text: '#C2410C' },
  'Antropometría':          { bg: '#FEF2F2', border: '#EF4444', text: '#B91C1C' },
  'Educación alimentaria':  { bg: '#F0FDF4', border: '#22C55E', text: '#15803D' },
  'Seguimiento online':     { bg: '#FAF5FF', border: '#A855F7', text: '#7E22CE' },
  'Talleres grupales':      { bg: '#FFFBEB', border: '#F59E0B', text: '#92400E' },
};

function LabeledInput({ label, icon, themeColors, isDark, ...inputProps }) {
  const [focused, setFocused] = useState(false);
  return (
    <>
      <Text style={[styles.fieldLabel, { color: themeColors.darkMid }]}>{label}</Text>
      <View
        style={[
          styles.inputWrapper,
          {
            borderColor: themeColors.border,
            backgroundColor: themeColors.white,
          },
          focused && [
            styles.inputWrapperFocused,
            {
              borderColor: themeColors.primary,
              backgroundColor: isDark ? '#11231F' : '#FAFFFE',
            },
          ],
        ]}
      >
        {icon && (
          <Ionicons
            name={icon}
            size={20}
            color={focused ? themeColors.primary : themeColors.grayMid}
            style={styles.inputIcon}
          />
        )}
        <TextInput
          style={[styles.input, { color: themeColors.dark }]}
          placeholderTextColor={themeColors.grayMid}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          {...inputProps}
        />
      </View>
    </>
  );
}

function ColorChip({ label, selected, onPress, colorMap, themeColors, focusBorderColor }) {
  const palette = colorMap?.[label];
  const activeBg     = palette?.bg     ?? colors.primaryLight;
  const activeBorder = palette?.border ?? colors.primary;
  const activeText   = palette?.text   ?? colors.primary;

  return (
    <ActionPressable
      style={[
        styles.chip,
        { backgroundColor: themeColors.white, borderColor: themeColors.border },
        selected && { backgroundColor: activeBg, borderColor: activeBorder },
      ]}
      onPress={onPress}
      activeOpacity={0.75}
      focusBorderColor={focusBorderColor}
      accessibilityRole="button"
      accessibilityLabel={`Seleccionar ${label}`}
    >
      {selected && (
        <View style={[styles.chipDot, { backgroundColor: activeBorder }]} />
      )}
      <Text
        style={[
          styles.chipText,
          { color: themeColors.gray },
          selected && { color: activeText, fontWeight: '700' },
        ]}
      >
        {label}
      </Text>
    </ActionPressable>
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

export default function RegisterScreen({ navigation }) {
  const { resolvedTheme, isDark } = useAppTheme();
  const themeColors = getThemeColors(resolvedTheme);
  const focusBorderColor = isDark ? themeColors.darkMid : '#111827';
  const headerGradient = isDark ? themeColors.gradients.indigo : themeColors.gradients.green;
  const { width } = useWindowDimensions();
  const contentMaxWidth = width >= 1200 ? 1040 : width >= 992 ? 920 : '100%';
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [userType, setUserType] = useState('patient');
  const [photoUrl, setPhotoUrl] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [patientInsurance, setPatientInsurance] = useState('');
  const [dietaryPreferences, setDietaryPreferences] = useState([]);
  const [diseases, setDiseases] = useState('');
  const [searchGoal, setSearchGoal] = useState('');
  const [degree, setDegree] = useState('');
  const [specialties, setSpecialties] = useState([]);
  const [servicesOffered, setServicesOffered] = useState([]);
  const [insuranceOptions, setInsuranceOptions] = useState([]);
  const [customInsuranceOption, setCustomInsuranceOption] = useState('');
  const [consultationPrice, setConsultationPrice] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const registrationStep = 1;
  const registrationTotalSteps = 3;

  const resetForm = () => {
    setName(''); setEmail(''); setPassword(''); setUserType('patient');
    setPhotoUrl(''); setAge(''); setGender(''); setAddress('');
    setPhone(''); setPatientInsurance(''); setDietaryPreferences([]);
    setDiseases(''); setSearchGoal(''); setDegree(''); setSpecialties([]);
    setServicesOffered([]); setInsuranceOptions([]); setCustomInsuranceOption(''); setConsultationPrice('');
  };

  const addCustomInsuranceOption = () => {
    const normalized = customInsuranceOption.trim();
    if (!normalized) return;
    const exists = insuranceOptions.some(
      (option) => option.toLowerCase() === normalized.toLowerCase()
    );
    if (!exists) {
      setInsuranceOptions((prev) => [...prev, normalized]);
    }
    setCustomInsuranceOption('');
  };

  const insuranceSelectionOptions = [
    ...INSURANCE_OPTIONS,
    ...insuranceOptions.filter((option) => !INSURANCE_OPTIONS.includes(option)),
  ];

  const validateForm = () => {
    const missingFields = [];

    if (!name.trim()) missingFields.push('Nombre completo');
    if (!email.trim()) missingFields.push('Correo electrónico');
    if (!password) missingFields.push('Contraseña');
    if (!age) missingFields.push('Edad');
    if (!gender) missingFields.push('Género');
    if (!address.trim()) missingFields.push('Dirección');

    if (email && !email.includes('@')) {
      return { message: 'El correo electrónico no es válido.', missingFields: [] };
    }
    if (password && password.length < 6) {
      return { message: 'La contraseña debe tener al menos 6 caracteres.', missingFields: [] };
    }
    if (age && Number.isNaN(Number(age))) {
      return { message: 'La edad debe ser numérica.', missingFields: [] };
    }

    if (userType === 'patient') {
      if (!phone.trim()) missingFields.push('Teléfono');
      if (!patientInsurance) missingFields.push('Obra social / prepaga');
      if (dietaryPreferences.length === 0) missingFields.push('Preferencias alimentarias');
      if (!diseases.trim()) missingFields.push('Enfermedades / condiciones');
      if (!searchGoal) missingFields.push('¿Qué buscás?');
    }
    if (userType === 'nutritionist') {
      if (!degree.trim()) missingFields.push('Título');
      if (specialties.length === 0) missingFields.push('Especialidad');
      if (servicesOffered.length === 0) missingFields.push('Servicios ofrecidos');
      if (!consultationPrice) missingFields.push('Precio de consulta');
      if (insuranceOptions.length === 0) missingFields.push('Obras sociales / prepagas que atiende');
    }

    if (missingFields.length > 0) {
      return {
        message: 'Faltan campos obligatorios para crear la cuenta.',
        missingFields,
      };
    }

    return null;
  };

  const handleRegister = async () => {
    setFeedback(null);
    const validationError = validateForm();
    if (validationError) {
      setFeedback({
        type: 'error',
        title: 'Revisá el formulario',
        message: validationError.message,
        missingFields: validationError.missingFields || [],
      });
      return;
    }

    setIsLoading(true);
    try {
      const payload = {
        name, email, password, userType, photoUrl,
        age: Number(age), gender, address,
        ...(userType === 'patient'
          ? { phone, patientInsurance, dietaryPreferences, diseases, searchGoal }
          : { degree, specialty: specialties, servicesOffered, insuranceOptions, consultationPrice: Number(consultationPrice) }),
      };

      const response = await fetch(`${API_BASE_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      if (!response.ok) {
        const detail = data?.supabaseError ? `\nDetalle: ${data.supabaseError}` : '';
        setFeedback({
          type: 'error',
          title: 'No se pudo crear la cuenta',
          message: `${data.message || 'Error desconocido'}${detail}`,
          missingFields: [],
        });
        return;
      }

      setFeedback({
        type: 'success',
        title: 'Cuenta creada correctamente',
        message: `Registrado como ${userType === 'patient' ? 'Paciente' : 'Nutricionista'}. Ya podés iniciar sesión.`,
        missingFields: [],
      });
      resetForm();
    } catch {
      setFeedback({
        type: 'error',
        title: 'Error de red',
        message: 'No fue posible conectar con el servidor.',
        missingFields: [],
      });
    } finally {
      setIsLoading(false);
    }
  };

  const requiredFields =
    userType === 'patient'
      ? ['Nombre', 'Email', 'Contraseña', 'Edad', 'Género', 'Dirección', 'Teléfono', 'Obra social', 'Preferencias', 'Enfermedades', 'Objetivo']
      : ['Nombre', 'Email', 'Contraseña', 'Edad', 'Género', 'Dirección', 'Título', 'Especialidad', 'Servicios ofrecidos', 'Obras sociales', 'Precio'];

  return (
    <ScrollView
      contentContainerStyle={[styles.container, { backgroundColor: themeColors.background }]}
      keyboardShouldPersistTaps="handled"
    >
      <LinearGradient
        colors={headerGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.header}
      >
        <View style={[styles.headerIconBg, { backgroundColor: themeColors.white }]}>
          <Ionicons name="person-add-outline" size={32} color={themeColors.primary} />
        </View>
        <Text style={styles.headerTitle}>Crear cuenta</Text>
        <Text style={styles.headerSub}>Únete a NutriMatch hoy</Text>
        <View style={styles.progressWrap}>
          <StepProgress
            current={registrationStep}
            total={registrationTotalSteps}
            label="Registro inicial"
          />
        </View>
      </LinearGradient>

      <AppCard
        style={[
          styles.form,
          {
            maxWidth: contentMaxWidth,
            backgroundColor: themeColors.white,
            borderColor: themeColors.border,
            borderWidth: isDark ? 1 : 0,
          },
        ]}
      >
        {/* User type toggle */}
        <SectionHeader title="Soy..." style={styles.sectionHeader} />
        <View style={styles.userTypeRow}>
          <ActionPressable
            style={[
              styles.userTypeBtn,
              { borderColor: themeColors.border, backgroundColor: themeColors.white },
              userType === 'patient' && styles.userTypeBtnActive,
            ]}
            onPress={() => setUserType('patient')}
            focusBorderColor={focusBorderColor}
            accessibilityRole="button"
            accessibilityLabel="Seleccionar perfil de paciente"
          >
            <LinearGradient
              colors={
                userType === 'patient'
                  ? themeColors.gradients.green
                  : isDark
                    ? ['#1F2937', '#1F2937']
                    : ['#f5f5f5', '#f5f5f5']
              }
              style={styles.userTypeBtnInner}
            >
              <Ionicons name="person-outline" size={26} color={userType === 'patient' ? '#fff' : themeColors.gray} />
              <Text style={[styles.userTypeTxt, { color: themeColors.gray }, userType === 'patient' && styles.userTypeTxtActive]}>
                Paciente
              </Text>
            </LinearGradient>
          </ActionPressable>
          <ActionPressable
            style={[
              styles.userTypeBtn,
              { borderColor: themeColors.border, backgroundColor: themeColors.white },
              userType === 'nutritionist' && styles.userTypeBtnActiveBlue,
            ]}
            onPress={() => setUserType('nutritionist')}
            focusBorderColor={focusBorderColor}
            accessibilityRole="button"
            accessibilityLabel="Seleccionar perfil de nutricionista"
          >
            <LinearGradient
              colors={
                userType === 'nutritionist'
                  ? themeColors.gradients.blue
                  : isDark
                    ? ['#1F2937', '#1F2937']
                    : ['#f5f5f5', '#f5f5f5']
              }
              style={styles.userTypeBtnInner}
            >
              <Ionicons name="medkit-outline" size={26} color={userType === 'nutritionist' ? '#fff' : themeColors.gray} />
              <Text style={[styles.userTypeTxt, { color: themeColors.gray }, userType === 'nutritionist' && styles.userTypeTxtActive]}>
                Nutricionista
              </Text>
            </LinearGradient>
          </ActionPressable>
        </View>

        <View
          style={[
            styles.requiredInfoBox,
            {
              borderColor: isDark ? '#1E3A8A' : '#BFDBFE',
              backgroundColor: isDark ? '#0F172A' : '#EFF6FF',
            },
          ]}
        >
          <Ionicons name="information-circle-outline" size={16} color={themeColors.info} />
          <Text style={[styles.requiredInfoText, { color: isDark ? '#93C5FD' : '#1E3A8A' }]}>
            Campos obligatorios ({userType === 'patient' ? 'Paciente' : 'Nutricionista'}): {requiredFields.join(', ')}.
          </Text>
        </View>
        <Text style={[styles.flowHint, { color: themeColors.gray }]}>
          Paso {registrationStep} de {registrationTotalSteps}: elegí tu perfil y completá los datos requeridos.
        </Text>

        {feedback ? (
          <View
            style={[
              styles.feedbackBox,
              feedback.type === 'success' ? styles.feedbackSuccess : styles.feedbackError,
            ]}
          >
            <Ionicons
              name={feedback.type === 'success' ? 'checkmark-circle-outline' : 'alert-circle-outline'}
              size={18}
              color={feedback.type === 'success' ? '#047857' : themeColors.error}
            />
            <View style={styles.feedbackTextWrap}>
              <Text style={[styles.feedbackTitle, { color: themeColors.dark }]}>{feedback.title}</Text>
              <Text style={[styles.feedbackMessage, { color: themeColors.darkMid }]}>{feedback.message}</Text>
              {feedback.missingFields?.length ? (
                <Text style={[styles.feedbackMissing, { color: themeColors.darkMid }]}>
                  Faltan: {feedback.missingFields.join(', ')}.
                </Text>
              ) : null}
              {feedback.type === 'success' ? (
                <ActionPressable
                  onPress={() => navigation.replace('Login')}
                  style={styles.feedbackActionBtn}
                  focusBorderColor={focusBorderColor}
                >
                  <Text style={styles.feedbackActionText}>Ir a iniciar sesión</Text>
                </ActionPressable>
              ) : null}
            </View>
          </View>
        ) : null}

        {/* Personal data */}
        <SectionHeader title="Datos personales" style={styles.sectionHeader} />
        <LabeledInput label="Nombre completo" icon="person-outline" themeColors={themeColors} isDark={isDark} value={name} onChangeText={setName} placeholder="Nombre y apellido" />
        <LabeledInput label="Correo electrónico" icon="mail-outline" themeColors={themeColors} isDark={isDark} value={email} onChangeText={setEmail} placeholder="tu@email.com" autoCapitalize="none" keyboardType="email-address" />
        <LabeledInput label="Contraseña" icon="lock-closed-outline" themeColors={themeColors} isDark={isDark} value={password} onChangeText={setPassword} placeholder="Mínimo 6 caracteres" secureTextEntry />
        <LabeledInput label="URL de foto de perfil (opcional)" icon="image-outline" themeColors={themeColors} isDark={isDark} value={photoUrl} onChangeText={setPhotoUrl} placeholder="https://..." autoCapitalize="none" />
        {photoUrl ? <Image source={{ uri: photoUrl }} style={styles.avatarPreview} resizeMode="cover" /> : null}
        <LabeledInput label="Edad" icon="calendar-outline" themeColors={themeColors} isDark={isDark} value={age} onChangeText={setAge} placeholder="Ej: 28" keyboardType="numeric" />

        <Text style={[styles.fieldLabel, { color: themeColors.darkMid }]}>Género</Text>
        <View style={styles.chipsRow}>
          {GENDER_OPTIONS.map((option) => (
            <ColorChip
              key={option}
              label={option}
              selected={gender === option}
              onPress={() => setGender(option)}
              themeColors={themeColors}
              focusBorderColor={focusBorderColor}
            />
          ))}
        </View>

        <LabeledInput label="Dirección" icon="location-outline" themeColors={themeColors} isDark={isDark} value={address} onChangeText={setAddress} placeholder="Ciudad, provincia" />

        {/* Patient fields */}
        {userType === 'patient' && (
          <>
            <SectionHeader title="Datos como paciente" style={styles.sectionHeader} />
            <LabeledInput label="Teléfono" icon="call-outline" themeColors={themeColors} isDark={isDark} value={phone} onChangeText={setPhone} placeholder="+54 11..." keyboardType="phone-pad" />

            <Text style={[styles.fieldLabel, { color: themeColors.darkMid }]}>Obra social / prepaga</Text>
            <View style={styles.chipsRow}>
              {INSURANCE_OPTIONS.map((option) => (
                <ColorChip
                  key={option}
                  label={option}
                  selected={patientInsurance === option}
                  onPress={() => setPatientInsurance(option)}
                  colorMap={INSURANCE_COLORS}
                  themeColors={themeColors}
                  focusBorderColor={focusBorderColor}
                />
              ))}
            </View>

            <Text style={[styles.fieldLabel, { color: themeColors.darkMid }]}>Preferencias alimentarias</Text>
            <View style={styles.chipsRow}>
              {DIETARY_PREFERENCE_OPTIONS.map((option) => (
                <ColorChip
                  key={option}
                  label={option}
                  selected={dietaryPreferences.includes(option)}
                  onPress={() => setDietaryPreferences((prev) =>
                    prev.includes(option) ? prev.filter((i) => i !== option) : [...prev, option]
                  )}
                  colorMap={DIETARY_COLORS}
                  themeColors={themeColors}
                  focusBorderColor={focusBorderColor}
                />
              ))}
            </View>

            <LabeledInput label="Enfermedades / condiciones" icon="fitness-outline" themeColors={themeColors} isDark={isDark} value={diseases} onChangeText={setDiseases} placeholder="Ej: diabetes, celiaquía..." />

            <Text style={[styles.fieldLabel, { color: themeColors.darkMid }]}>¿Qué buscás?</Text>
            <View style={styles.chipsRow}>
              {SPECIALTY_OPTIONS.map((option) => (
                <ColorChip
                  key={option}
                  label={option}
                  selected={searchGoal === option}
                  onPress={() => setSearchGoal(option)}
                  colorMap={SPECIALTY_COLORS}
                  themeColors={themeColors}
                  focusBorderColor={focusBorderColor}
                />
              ))}
            </View>
          </>
        )}

        {/* Nutritionist fields */}
        {userType === 'nutritionist' && (
          <>
            <SectionHeader title="Datos profesionales" style={styles.sectionHeader} />
            <LabeledInput label="Título" icon="school-outline" themeColors={themeColors} isDark={isDark} value={degree} onChangeText={setDegree} placeholder="Ej: Lic. en Nutrición" />

            <Text style={[styles.fieldLabel, { color: themeColors.darkMid }]}>Especialidad</Text>
            <View style={styles.chipsRow}>
              {SPECIALTY_OPTIONS.map((option) => (
                <ColorChip
                  key={option}
                  label={option}
                  selected={specialties.includes(option)}
                  onPress={() =>
                    setSpecialties((prev) =>
                      prev.includes(option)
                        ? prev.filter((item) => item !== option)
                        : [...prev, option]
                    )
                  }
                  colorMap={SPECIALTY_COLORS}
                  themeColors={themeColors}
                  focusBorderColor={focusBorderColor}
                />
              ))}
            </View>

            <Text style={[styles.fieldLabel, { color: themeColors.darkMid }]}>Servicios ofrecidos</Text>
            <View style={styles.chipsRow}>
              {NUTRITIONIST_SERVICE_OPTIONS.map((option) => (
                <ColorChip
                  key={option}
                  label={option}
                  selected={servicesOffered.includes(option)}
                  onPress={() =>
                    setServicesOffered((prev) =>
                      prev.includes(option) ? prev.filter((item) => item !== option) : [...prev, option]
                    )
                  }
                  colorMap={SERVICES_COLORS}
                  themeColors={themeColors}
                  focusBorderColor={focusBorderColor}
                />
              ))}
            </View>

            <Text style={[styles.fieldLabel, { color: themeColors.darkMid }]}>Obras sociales / prepagas que atiende</Text>
            <View style={styles.chipsRow}>
              {insuranceSelectionOptions.map((option) => (
                <ColorChip
                  key={option}
                  label={option}
                  selected={insuranceOptions.includes(option)}
                  onPress={() => setInsuranceOptions((prev) =>
                    prev.includes(option) ? prev.filter((i) => i !== option) : [...prev, option]
                  )}
                  colorMap={INSURANCE_COLORS}
                  themeColors={themeColors}
                  focusBorderColor={focusBorderColor}
                />
              ))}
            </View>
            <View style={styles.customInsuranceRow}>
              <View style={styles.customInsuranceInputWrap}>
                <LabeledInput
                  label="Agregar obra social manual"
                  icon="add-circle-outline"
                  themeColors={themeColors}
                  isDark={isDark}
                  value={customInsuranceOption}
                  onChangeText={setCustomInsuranceOption}
                  placeholder="Ej: Prevención Salud"
                  onSubmitEditing={addCustomInsuranceOption}
                />
              </View>
              <ActionPressable
                style={[styles.addInsuranceBtn, { backgroundColor: themeColors.primary }]}
                onPress={addCustomInsuranceOption}
                focusBorderColor={focusBorderColor}
                accessibilityRole="button"
                accessibilityLabel="Agregar obra social manual"
              >
                <Ionicons name="add" size={20} color="#fff" />
              </ActionPressable>
            </View>

            <LabeledInput
              label="Precio de consulta ($)"
              icon="cash-outline"
              themeColors={themeColors}
              isDark={isDark}
              value={consultationPrice}
              onChangeText={setConsultationPrice}
              placeholder="Ej: 15000"
              keyboardType="decimal-pad"
            />
          </>
        )}

        <PrimaryButton
          label={isLoading ? 'Creando cuenta...' : 'Crear cuenta'}
          onPress={handleRegister}
          disabled={isLoading}
          icon={<Ionicons name="checkmark-circle-outline" size={22} color="#fff" />}
          gradient={themeColors.gradients.green}
          style={styles.submitButton}
        />

        <ActionPressable style={styles.linkBtn} onPress={() => navigation.navigate('Login')} focusBorderColor={focusBorderColor}>
          <Text style={[styles.linkText, { color: themeColors.gray }]}>
            ¿Ya tenés cuenta? <Text style={[styles.linkHighlight, { color: themeColors.primary }]}>Iniciá sesión</Text>
          </Text>
        </ActionPressable>

        <TestifyTechFooter style={styles.footerSpacing} />
      </AppCard>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, backgroundColor: colors.background, paddingBottom: 40 },
  header: { paddingTop: 32, paddingBottom: 44, paddingHorizontal: 24, alignItems: 'center', gap: 8 },
  headerIconBg: {
    width: 60, height: 60, borderRadius: 20,
    backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center',
    marginBottom: 4, ...shadows.card,
  },
  headerTitle: { fontSize: 26, fontWeight: '800', color: '#fff', marginTop: 4 },
  headerSub: { fontSize: 15, color: 'rgba(255,255,255,0.85)' },
  progressWrap: { width: '100%', maxWidth: 320, marginTop: 6 },
  form: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    marginTop: -22,
    padding: 24,
    width: '100%',
    alignSelf: 'center',
    ...shadows.card,
  },
  flowHint: { marginTop: -2, marginBottom: 12, color: colors.gray, fontSize: 12, lineHeight: 17 },
  requiredInfoBox: {
    marginTop: 8,
    marginBottom: 14,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    backgroundColor: '#EFF6FF',
    padding: 10,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  requiredInfoText: { flex: 1, fontSize: 12, lineHeight: 17, color: '#1E3A8A', fontWeight: '500' },
  feedbackBox: {
    borderRadius: radius.md,
    borderWidth: 1,
    padding: 12,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  feedbackSuccess: { backgroundColor: '#ECFDF5', borderColor: '#6EE7B7' },
  feedbackError: { backgroundColor: '#FEF2F2', borderColor: '#FCA5A5' },
  feedbackTextWrap: { flex: 1 },
  feedbackTitle: { fontSize: 14, fontWeight: '800', color: colors.dark },
  feedbackMessage: { fontSize: 13, color: colors.darkMid, marginTop: 2, lineHeight: 18 },
  feedbackMissing: { fontSize: 12, color: colors.darkMid, marginTop: 6, lineHeight: 17 },
  feedbackActionBtn: {
    marginTop: 10,
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: '#D1FAE5',
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: '#34D399',
  },
  feedbackActionText: { fontSize: 12, fontWeight: '700', color: '#065F46' },
  sectionHeader: { marginTop: 24, marginBottom: 14 },
  userTypeRow: { flexDirection: 'row', gap: 12, marginBottom: 8 },
  userTypeBtn: {
    flex: 1, borderRadius: radius.lg, overflow: 'hidden',
    borderWidth: 2, borderColor: colors.border,
  },
  userTypeBtnActive: { borderColor: colors.primary },
  userTypeBtnActiveBlue: { borderColor: colors.blue },
  userTypeBtnInner: { paddingVertical: 18, alignItems: 'center', gap: 6 },
  userTypeTxt: { fontSize: 16, fontWeight: '600', color: colors.gray },
  userTypeTxtActive: { color: '#fff' },

  // Field label — larger and bolder
  fieldLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.darkMid,
    marginBottom: 10,
    marginTop: 6,
  },

  // Input
  inputWrapper: {
    flexDirection: 'row', alignItems: 'center',
    borderWidth: 2, borderColor: colors.border,
    borderRadius: radius.md, backgroundColor: colors.white,
    marginBottom: 16, paddingHorizontal: 14,
    minHeight: 54,
  },
  inputWrapperFocused: { borderColor: colors.primary, backgroundColor: '#FAFFFE' },
  inputIcon: { marginRight: 10 },
  input: { flex: 1, paddingVertical: 14, fontSize: 16, color: colors.dark },

  // Chips
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  customInsuranceRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, marginBottom: 4 },
  customInsuranceInputWrap: { flex: 1 },
  addInsuranceBtn: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    ...shadows.sm,
  },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    borderWidth: 2, borderColor: colors.border,
    borderRadius: radius.full,
    paddingHorizontal: 14, minHeight: 40,
    backgroundColor: colors.white,
  },
  chipDot: { width: 7, height: 7, borderRadius: 4 },
  chipText: { color: colors.gray, fontSize: 14, fontWeight: '500' },

  avatarPreview: { width: 80, height: 80, borderRadius: 40, marginBottom: 16, borderWidth: 2, borderColor: colors.primary },

  submitButton: { marginTop: 28, marginBottom: 16 },
  linkBtn: { alignItems: 'center', paddingVertical: 10 },
  linkText: { fontSize: 16, color: colors.gray },
  linkHighlight: { color: colors.primary, fontWeight: '700' },
  footerSpacing: { marginTop: 16 },
});
