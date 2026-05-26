import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { apiRequest } from '../services/api';
import { colors, getThemeColors, radius } from '../theme';
import { showToast } from '../services/feedback';
import { useAppTheme } from '../components/theme/AppThemeProvider';
import AppCard from '../components/ui/AppCard';
import PrimaryButton from '../components/ui/PrimaryButton';

const ACTIVITY_OPTIONS = ['Sedentario', 'Leve (1-2 días/sem)', 'Moderado (3-4 días/sem)', 'Intenso (5+ días/sem)'];
const STRESS_OPTIONS = ['Bajo', 'Moderado', 'Alto', 'Muy alto'];
const MEALS_OPTIONS = ['1-2 comidas', '3 comidas', '4 comidas', '5 o más comidas'];
const SLEEP_OPTIONS = ['< 5 horas', '5-6 horas', '7-8 horas', '> 8 horas'];

function ActionPressable({ style, children, accessibilityRole = 'button', focusBorderColor = '#111827', ...props }) {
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

function SectionHeader({ icon, title, color = colors.primary, themeColors }) {
  return (
    <View style={styles.sectionHeader}>
      <View style={[styles.sectionIconWrap, { backgroundColor: `${color}20` }]}>
        <Ionicons name={icon} size={16} color={color} />
      </View>
      <Text style={[styles.sectionTitle, { color: themeColors.dark }]}>{title}</Text>
    </View>
  );
}

function FieldLabel({ label, required, themeColors }) {
  return (
    <Text style={[styles.fieldLabel, { color: themeColors.gray }]}>
      {label}{required ? <Text style={[styles.required, { color: themeColors.error }]}> *</Text> : null}
    </Text>
  );
}

function OptionChips({ options, value, onChange, color = colors.primary, themeColors, focusBorderColor }) {
  return (
    <View style={styles.chipsRow}>
      {options.map((opt) => (
        <ActionPressable
          key={opt}
          style={[
            styles.chip,
            {
              backgroundColor: themeColors.white,
              borderColor: themeColors.border,
            },
            value === opt && { backgroundColor: color, borderColor: color },
          ]}
          onPress={() => onChange(opt)}
          focusBorderColor={focusBorderColor}
          accessibilityRole="button"
          accessibilityLabel={`Seleccionar ${opt}`}
        >
          <Text style={[styles.chipText, { color: themeColors.gray }, value === opt && styles.chipTextActive]}>{opt}</Text>
        </ActionPressable>
      ))}
    </View>
  );
}

export default function AnamnesisFormScreen({ route, user, navigation }) {
  const { resolvedTheme, isDark } = useAppTheme();
  const themeColors = getThemeColors(resolvedTheme);
  const focusBorderColor = isDark ? themeColors.darkMid : '#111827';
  const { anamnesisId, patientId, nutritionistId, readOnly } = route.params || {};

  const [form, setForm] = useState({
    motivo_consulta: '',
    antecedentes_personales: '',
    medicamentos: '',
    antecedentes_familiares: '',
    alergias_intolerancias: '',
    restricciones_alimentarias: '',
    comidas_por_dia: '',
    consume_agua: '',
    consume_alcohol: '',
    consume_tabaco: '',
    actividad_fisica: '',
    horas_sueno: '',
    nivel_estres: '',
    peso_actual: '',
    talla: '',
    peso_deseado: '',
    objetivo_tratamiento: '',
    observaciones_paciente: '',
  });

  const set = (key) => (value) => setForm((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = async () => {
    if (!form.motivo_consulta.trim()) {
      showToast({
        type: 'warning',
        title: 'Campo requerido',
        message: 'Completá el motivo de consulta para continuar.',
      });
      return;
    }
    try {
      await apiRequest(`/patients/${user.id}/anamnesis/${anamnesisId}`, {
        method: 'PUT',
        body: JSON.stringify({ ...form }),
      });
      showToast({
        type: 'success',
        title: 'Anamnesis enviada',
        message: 'Tu nutricionista ya puede revisarla.',
      });
      navigation.goBack();
    } catch (error) {
      showToast({
        type: 'error',
        title: 'No se pudo guardar',
        message: error instanceof Error ? error.message : 'Intentá nuevamente.',
      });
    }
  };

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: themeColors.background }]}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

          {/* Header */}
          <LinearGradient colors={themeColors.gradients.teal} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.header}>
            <View style={styles.hCircle} />
            <View style={styles.headerIcon}>
              <Ionicons name="clipboard-outline" size={26} color="#fff" />
            </View>
            <Text style={styles.headerTitle}>Anamnesis Nutricional</Text>
            <Text style={styles.headerSub}>
              {readOnly
                ? 'Historial del paciente completado'
                : 'Completá este formulario para que tu nutricionista te conozca mejor'}
            </Text>
            {!readOnly ? (
              <View style={styles.flowHint}>
                <Ionicons name="trail-sign-outline" size={12} color="rgba(255,255,255,0.9)" />
                <Text style={styles.flowHintText}>Paso 3 de 3: completar anamnesis</Text>
              </View>
            ) : null}
          </LinearGradient>

          {readOnly ? (
            <AppCard
              style={[
                styles.readOnlyBanner,
                {
                  backgroundColor: isDark ? '#1E3A54' : '#E0F2FE',
                  borderColor: isDark ? '#2563EB' : '#7DD3FC',
                  borderWidth: 1,
                },
              ]}
            >
              <Ionicons name="eye-outline" size={16} color={themeColors.info} />
              <Text style={[styles.readOnlyText, { color: themeColors.info }]}>Modo solo lectura — formulario ya completado</Text>
            </AppCard>
          ) : null}

          {/* Datos básicos */}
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
            <SectionHeader icon="person-outline" title="Datos básicos" color="#0891B2" themeColors={themeColors} />
            <View style={styles.row3}>
              {[
                { key: 'peso_actual', label: 'Peso actual (kg)', placeholder: 'ej: 72' },
                { key: 'talla', label: 'Talla (cm)', placeholder: 'ej: 168' },
                { key: 'peso_deseado', label: 'Peso deseado (kg)', placeholder: 'ej: 65' },
              ].map((f) => (
                <View key={f.key} style={styles.fieldThird}>
                  <FieldLabel label={f.label} themeColors={themeColors} />
                  <TextInput
                    style={[
                      styles.input,
                      { backgroundColor: themeColors.background, borderColor: themeColors.border, color: themeColors.dark },
                      readOnly && [styles.inputReadOnly, { backgroundColor: isDark ? '#111827' : '#F9FAFB', color: themeColors.darkMid }],
                    ]}
                    placeholder={f.placeholder}
                    placeholderTextColor={themeColors.grayMid}
                    value={form[f.key]}
                    onChangeText={set(f.key)}
                    keyboardType="decimal-pad"
                    editable={!readOnly}
                    accessibilityLabel={f.label}
                  />
                </View>
              ))}
            </View>
          </AppCard>

          {/* Motivo y objetivos */}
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
            <SectionHeader icon="flag-outline" title="Motivo y objetivos" color="#16A34A" themeColors={themeColors} />
            <FieldLabel label="Motivo de consulta" required themeColors={themeColors} />
            <TextInput
              style={[
                styles.input,
                styles.multiline,
                { backgroundColor: themeColors.background, borderColor: themeColors.border, color: themeColors.dark },
                readOnly && [styles.inputReadOnly, { backgroundColor: isDark ? '#111827' : '#F9FAFB', color: themeColors.darkMid }],
              ]}
              placeholder="¿Por qué querés consultar con un nutricionista?"
              placeholderTextColor={themeColors.grayMid}
              value={form.motivo_consulta}
              onChangeText={set('motivo_consulta')}
              multiline
              textAlignVertical="top"
              editable={!readOnly}
              accessibilityLabel="Motivo de consulta"
            />
            <FieldLabel label="Objetivo del tratamiento" themeColors={themeColors} />
            <TextInput
              style={[
                styles.input,
                styles.multiline,
                { backgroundColor: themeColors.background, borderColor: themeColors.border, color: themeColors.dark },
                readOnly && [styles.inputReadOnly, { backgroundColor: isDark ? '#111827' : '#F9FAFB', color: themeColors.darkMid }],
              ]}
              placeholder="Descenso de peso, control de glucemia, mejorar hábitos..."
              placeholderTextColor={themeColors.grayMid}
              value={form.objetivo_tratamiento}
              onChangeText={set('objetivo_tratamiento')}
              multiline
              textAlignVertical="top"
              editable={!readOnly}
              accessibilityLabel="Objetivo del tratamiento"
            />
          </AppCard>

          {/* Antecedentes médicos */}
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
            <SectionHeader icon="medical-outline" title="Antecedentes médicos" color="#EF4444" themeColors={themeColors} />
            {[
              { key: 'antecedentes_personales', label: 'Antecedentes personales', placeholder: 'Diabetes, hipertensión, cirugías, enfermedades crónicas...' },
              { key: 'medicamentos', label: 'Medicamentos actuales', placeholder: 'Nombre y dosis de medicamentos que tomás...' },
              { key: 'antecedentes_familiares', label: 'Antecedentes familiares', placeholder: 'Enfermedades en familiares directos...' },
              { key: 'alergias_intolerancias', label: 'Alergias e intolerancias', placeholder: 'Gluten, lactosa, mariscos, frutos secos...' },
              { key: 'restricciones_alimentarias', label: 'Restricciones alimentarias', placeholder: 'Vegetariano, vegano, kosher, halal...' },
            ].map((f) => (
              <View key={f.key}>
                <FieldLabel label={f.label} themeColors={themeColors} />
                <TextInput
                  style={[
                    styles.input,
                    { backgroundColor: themeColors.background, borderColor: themeColors.border, color: themeColors.dark },
                    readOnly && [styles.inputReadOnly, { backgroundColor: isDark ? '#111827' : '#F9FAFB', color: themeColors.darkMid }],
                  ]}
                  placeholder={f.placeholder}
                  placeholderTextColor={themeColors.grayMid}
                  value={form[f.key]}
                  onChangeText={set(f.key)}
                  editable={!readOnly}
                  accessibilityLabel={f.label}
                />
              </View>
            ))}
          </AppCard>

          {/* Hábitos alimentarios */}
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
            <SectionHeader icon="restaurant-outline" title="Hábitos alimentarios" color="#F97316" themeColors={themeColors} />
            <FieldLabel label="Comidas por día" themeColors={themeColors} />
            {readOnly ? (
              <TextInput
                style={[
                  styles.input,
                  styles.inputReadOnly,
                  { backgroundColor: isDark ? '#111827' : '#F9FAFB', color: themeColors.darkMid, borderColor: themeColors.border },
                ]}
                value={form.comidas_por_dia}
                editable={false}
                accessibilityLabel="Comidas por día"
              />
            ) : (
              <OptionChips options={MEALS_OPTIONS} value={form.comidas_por_dia} onChange={set('comidas_por_dia')} color="#F97316" themeColors={themeColors} focusBorderColor={focusBorderColor} />
            )}
            <FieldLabel label="Consumo de agua diario" themeColors={themeColors} />
            <TextInput
              style={[
                styles.input,
                { backgroundColor: themeColors.background, borderColor: themeColors.border, color: themeColors.dark },
                readOnly && [styles.inputReadOnly, { backgroundColor: isDark ? '#111827' : '#F9FAFB', color: themeColors.darkMid }],
              ]}
              placeholder="ej: 1.5 litros, 6 vasos, poco..."
              placeholderTextColor={themeColors.grayMid}
              value={form.consume_agua}
              onChangeText={set('consume_agua')}
              editable={!readOnly}
              accessibilityLabel="Consumo de agua diario"
            />
            <View style={styles.row2}>
              <View style={styles.fieldHalf}>
                <FieldLabel label="Alcohol" themeColors={themeColors} />
                <TextInput
                  style={[
                    styles.input,
                    { backgroundColor: themeColors.background, borderColor: themeColors.border, color: themeColors.dark },
                    readOnly && [styles.inputReadOnly, { backgroundColor: isDark ? '#111827' : '#F9FAFB', color: themeColors.darkMid }],
                  ]}
                  placeholder="No / Ocasional / Frecuente"
                  placeholderTextColor={themeColors.grayMid}
                  value={form.consume_alcohol}
                  onChangeText={set('consume_alcohol')}
                  editable={!readOnly}
                  accessibilityLabel="Consumo de alcohol"
                />
              </View>
              <View style={styles.fieldHalf}>
                <FieldLabel label="Tabaco" themeColors={themeColors} />
                <TextInput
                  style={[
                    styles.input,
                    { backgroundColor: themeColors.background, borderColor: themeColors.border, color: themeColors.dark },
                    readOnly && [styles.inputReadOnly, { backgroundColor: isDark ? '#111827' : '#F9FAFB', color: themeColors.darkMid }],
                  ]}
                  placeholder="No / Sí / Ex-fumador"
                  placeholderTextColor={themeColors.grayMid}
                  value={form.consume_tabaco}
                  onChangeText={set('consume_tabaco')}
                  editable={!readOnly}
                  accessibilityLabel="Consumo de tabaco"
                />
              </View>
            </View>
          </AppCard>

          {/* Estilo de vida */}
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
            <SectionHeader icon="fitness-outline" title="Estilo de vida" color="#7C3AED" themeColors={themeColors} />
            <FieldLabel label="Actividad física" themeColors={themeColors} />
            {readOnly ? (
              <TextInput
                style={[
                  styles.input,
                  styles.inputReadOnly,
                  { backgroundColor: isDark ? '#111827' : '#F9FAFB', color: themeColors.darkMid, borderColor: themeColors.border },
                ]}
                value={form.actividad_fisica}
                editable={false}
                accessibilityLabel="Actividad física"
              />
            ) : (
              <OptionChips options={ACTIVITY_OPTIONS} value={form.actividad_fisica} onChange={set('actividad_fisica')} color="#7C3AED" themeColors={themeColors} focusBorderColor={focusBorderColor} />
            )}
            <FieldLabel label="Horas de sueño" themeColors={themeColors} />
            {readOnly ? (
              <TextInput
                style={[
                  styles.input,
                  styles.inputReadOnly,
                  { backgroundColor: isDark ? '#111827' : '#F9FAFB', color: themeColors.darkMid, borderColor: themeColors.border },
                ]}
                value={form.horas_sueno}
                editable={false}
                accessibilityLabel="Horas de sueño"
              />
            ) : (
              <OptionChips options={SLEEP_OPTIONS} value={form.horas_sueno} onChange={set('horas_sueno')} color="#0891B2" themeColors={themeColors} focusBorderColor={focusBorderColor} />
            )}
            <FieldLabel label="Nivel de estrés" themeColors={themeColors} />
            {readOnly ? (
              <TextInput
                style={[
                  styles.input,
                  styles.inputReadOnly,
                  { backgroundColor: isDark ? '#111827' : '#F9FAFB', color: themeColors.darkMid, borderColor: themeColors.border },
                ]}
                value={form.nivel_estres}
                editable={false}
                accessibilityLabel="Nivel de estrés"
              />
            ) : (
              <OptionChips options={STRESS_OPTIONS} value={form.nivel_estres} onChange={set('nivel_estres')} color="#EF4444" themeColors={themeColors} focusBorderColor={focusBorderColor} />
            )}
          </AppCard>

          {/* Observaciones */}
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
            <SectionHeader icon="chatbubble-outline" title="Observaciones del paciente" color={themeColors.gray} themeColors={themeColors} />
            <FieldLabel label="¿Algo más que quieras contarle a tu nutricionista?" themeColors={themeColors} />
            <TextInput
              style={[
                styles.input,
                styles.multilineLarge,
                { backgroundColor: themeColors.background, borderColor: themeColors.border, color: themeColors.dark },
                readOnly && [styles.inputReadOnly, { backgroundColor: isDark ? '#111827' : '#F9FAFB', color: themeColors.darkMid }],
              ]}
              placeholder="Cualquier información adicional que consideres relevante..."
              placeholderTextColor={themeColors.grayMid}
              value={form.observaciones_paciente}
              onChangeText={set('observaciones_paciente')}
              multiline
              textAlignVertical="top"
              editable={!readOnly}
              accessibilityLabel="Observaciones del paciente"
            />
          </AppCard>

          {/* Submit */}
          {!readOnly ? (
            <PrimaryButton
              label="Enviar anamnesis"
              icon={<Ionicons name="send-outline" size={18} color="#fff" />}
              style={styles.submitBtn}
              onPress={handleSubmit}
              gradient={themeColors.gradients.teal}
            />
          ) : null}

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { paddingBottom: 40 },

  header: { paddingTop: 24, paddingBottom: 28, paddingHorizontal: 24, alignItems: 'center', gap: 8, overflow: 'hidden' },
  hCircle: { position: 'absolute', width: 200, height: 200, borderRadius: 100, backgroundColor: 'rgba(255,255,255,0.07)', top: -60, right: -40 },
  headerIcon: { width: 56, height: 56, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 22, fontWeight: '900', color: '#fff' },
  headerSub: { fontSize: 13, color: 'rgba(255,255,255,0.85)', textAlign: 'center', lineHeight: 18 },
  flowHint: { marginTop: 6, flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: radius.full, paddingHorizontal: 10, paddingVertical: 5 },
  flowHintText: { color: 'rgba(255,255,255,0.92)', fontSize: 11, fontWeight: '700' },

  readOnlyBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 16, marginTop: 12, backgroundColor: '#E0F2FE', borderRadius: radius.lg, padding: 12 },
  readOnlyText: { flex: 1, fontSize: 13, color: '#0891B2', fontWeight: '600' },

  card: { marginHorizontal: 16, marginTop: 16, backgroundColor: colors.white, borderRadius: radius.xl, padding: 16 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14 },
  sectionIconWrap: { width: 30, height: 30, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: colors.dark },

  fieldLabel: { fontSize: 12, fontWeight: '700', color: colors.gray, textTransform: 'uppercase', letterSpacing: 0.4, marginBottom: 6, marginTop: 8 },
  required: { color: colors.error },

  input: {
    backgroundColor: colors.background, borderWidth: 1.5, borderColor: colors.border,
    borderRadius: radius.lg, padding: 12, fontSize: 14, color: colors.dark, marginBottom: 4,
  },
  inputReadOnly: { backgroundColor: '#F9FAFB', color: colors.darkMid },
  multiline: { minHeight: 80, textAlignVertical: 'top' },
  multilineLarge: { minHeight: 120, textAlignVertical: 'top' },

  row2: { flexDirection: 'row', gap: 10 },
  row3: { flexDirection: 'row', gap: 8 },
  fieldHalf: { flex: 1 },
  fieldThird: { flex: 1 },

  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 4 },
  chip: { paddingHorizontal: 12, minHeight: 40, justifyContent: 'center', borderRadius: radius.full, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.white },
  chipText: { fontSize: 13, fontWeight: '600', color: colors.gray },
  chipTextActive: { color: '#fff', fontWeight: '700' },

  submitBtn: { marginHorizontal: 16, marginTop: 24 },
});
