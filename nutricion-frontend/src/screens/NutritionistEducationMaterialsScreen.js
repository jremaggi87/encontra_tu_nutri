import { useCallback, useMemo, useState } from 'react';
import { Platform, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { apiRequest } from '../services/api';
import {
  createEducationMaterial,
  listEducationMaterialsByNutritionist,
} from '../services/educationMaterialsStorage';
import { showToast } from '../services/feedback';
import SubscriptionGate from '../components/ui/SubscriptionGate';
import { colors, getThemeColors, radius, shadows } from '../theme';
import { useAppTheme } from '../components/theme/AppThemeProvider';
import AppCard from '../components/ui/AppCard';
import EmptyState from '../components/ui/EmptyState';
import PrimaryButton from '../components/ui/PrimaryButton';
import SectionHeader from '../components/ui/SectionHeader';

function ActionPressable({ style, children, accessibilityRole = 'button', ...props }) {
  return (
    <Pressable
      {...props}
      accessibilityRole={accessibilityRole}
      style={({ hovered, focused, pressed }) => [
        style,
        Platform.OS === 'web' ? { cursor: 'pointer' } : null,
        hovered ? { opacity: 0.96 } : null,
        focused ? styles.interactiveFocus : null,
        pressed ? styles.interactivePressed : null,
      ]}
    >
      {children}
    </Pressable>
  );
}

function LabeledInput({ label, value, onChangeText, placeholder, multiline = false }) {
  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        style={[styles.input, multiline ? styles.inputMultiline : null]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.gray}
        multiline={multiline}
      />
    </View>
  );
}

function NutritionistEducationMaterialsScreenInner({ user }) {
  const { resolvedTheme, isDark } = useAppTheme();
  const themeColors = getThemeColors(resolvedTheme);
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [imageUrls, setImageUrls] = useState('');
  const [videoUrls, setVideoUrls] = useState('');
  const [links, setLinks] = useState('');
  const [patients, setPatients] = useState([]);
  const [selectedPatientIds, setSelectedPatientIds] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [isSaving, setIsSaving] = useState(false);

  const loadData = useCallback(async () => {
    if (!user?.id) return;
    try {
      const [patientsRes, myMaterials] = await Promise.all([
        apiRequest(`/nutritionists/${user.id}/patients`),
        listEducationMaterialsByNutritionist(user.id),
      ]);
      setPatients(patientsRes?.patients || patientsRes?.nutritionists || []);
      setMaterials(myMaterials || []);
    } catch (error) {
      showToast({
        type: 'error',
        title: 'No se pudo cargar',
        message: error instanceof Error ? error.message : 'Intentá nuevamente.',
      });
    }
  }, [user?.id]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const togglePatient = (patientId) => {
    setSelectedPatientIds((prev) =>
      prev.includes(patientId) ? prev.filter((item) => item !== patientId) : [...prev, patientId]
    );
  };

  const selectedPatientsCountLabel = useMemo(
    () => `${selectedPatientIds.length} paciente${selectedPatientIds.length === 1 ? '' : 's'} seleccionado${selectedPatientIds.length === 1 ? '' : 's'}`,
    [selectedPatientIds.length]
  );

  const handleCreateMaterial = async () => {
    if (!title.trim() || !text.trim()) {
      showToast({
        type: 'warning',
        title: 'Completá campos',
        message: 'Título y contenido son obligatorios.',
      });
      return;
    }
    if (selectedPatientIds.length === 0) {
      showToast({
        type: 'warning',
        title: 'Seleccioná pacientes',
        message: 'Asigná al menos un paciente.',
      });
      return;
    }

    setIsSaving(true);
    try {
      await createEducationMaterial({
        nutritionistId: user.id,
        title,
        text,
        imageUrls,
        videoUrls,
        links,
        patientIds: selectedPatientIds,
      });
      setTitle('');
      setText('');
      setImageUrls('');
      setVideoUrls('');
      setLinks('');
      setSelectedPatientIds([]);
      await loadData();
      showToast({
        type: 'success',
        title: 'Material creado',
        message: 'Se guardó y quedó asignado a tus pacientes seleccionados.',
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

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: themeColors.background }]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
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
          <SectionHeader
            title="Crear material educativo"
            subtitle="Podés agregar texto, fotos, videos y enlaces para compartir con pacientes."
          />

          <LabeledInput
            label="Título"
            value={title}
            onChangeText={setTitle}
            placeholder="Ej: Cómo armar un desayuno balanceado"
          />
          <LabeledInput
            label="Contenido"
            value={text}
            onChangeText={setText}
            placeholder="Explicá el material en detalle..."
            multiline
          />
          <LabeledInput
            label="Fotos (URLs separadas por coma o salto de línea)"
            value={imageUrls}
            onChangeText={setImageUrls}
            placeholder="https://... , https://..."
          />
          <LabeledInput
            label="Videos (URLs)"
            value={videoUrls}
            onChangeText={setVideoUrls}
            placeholder="https://youtube.com/..."
          />
          <LabeledInput
            label="Enlaces útiles"
            value={links}
            onChangeText={setLinks}
            placeholder="https://argentina.gob.ar/..."
          />

          <SectionHeader
            title="Asignar a pacientes"
            subtitle={patients.length ? selectedPatientsCountLabel : 'No tenés pacientes asignados todavía'}
            style={styles.assignHeader}
          />

          {patients.length === 0 ? (
            <EmptyState
              icon="people-outline"
              title="Sin pacientes asignados"
              description="Cuando tengas pacientes vinculados, vas a poder asignarles material."
            />
          ) : (
            <View style={styles.patientsWrap}>
              {patients.map((item) => {
                const isSelected = selectedPatientIds.includes(item.id);
                return (
                  <ActionPressable
                    key={item.id}
                    style={[
                      styles.patientChip,
                      {
                        backgroundColor: isSelected ? themeColors.primaryLight : themeColors.background,
                        borderColor: isSelected ? themeColors.primary : themeColors.border,
                      },
                    ]}
                    onPress={() => togglePatient(item.id)}
                  >
                    <Ionicons
                      name={isSelected ? 'checkmark-circle' : 'ellipse-outline'}
                      size={16}
                      color={isSelected ? themeColors.primary : themeColors.gray}
                    />
                    <Text style={[styles.patientChipText, { color: themeColors.dark }]}>
                      {item.name}
                    </Text>
                  </ActionPressable>
                );
              })}
            </View>
          )}

          <PrimaryButton
            label={isSaving ? 'Guardando...' : 'Guardar y asignar material'}
            onPress={handleCreateMaterial}
            disabled={isSaving}
            icon={<Ionicons name="save-outline" size={18} color="#fff" />}
            gradient={themeColors.gradients.green}
            style={styles.saveButton}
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
          <SectionHeader
            title="Materiales creados"
            subtitle={`${materials.length} elemento${materials.length === 1 ? '' : 's'} en tu biblioteca`}
          />
          {materials.length === 0 ? (
            <EmptyState
              icon="library-outline"
              title="Todavía no creaste material"
              description="Creá tu primer material y asignalo a pacientes."
            />
          ) : (
            <View style={styles.materialsList}>
              {materials.map((item) => (
                <View key={item.id} style={[styles.materialItem, { borderColor: themeColors.border }]}>
                  <Text style={[styles.materialTitle, { color: themeColors.dark }]}>{item.title}</Text>
                  <Text style={[styles.materialText, { color: themeColors.darkMid }]} numberOfLines={2}>
                    {item.text}
                  </Text>
                  <Text style={[styles.materialMeta, { color: themeColors.gray }]}>
                    Asignado a {item.patientIds?.length || 0} paciente{(item.patientIds?.length || 0) === 1 ? '' : 's'}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </AppCard>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  interactiveFocus: { borderWidth: 2, borderColor: '#111827' },
  interactivePressed: { opacity: 0.9, transform: [{ scale: 0.985 }] },
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, paddingBottom: 30, gap: 14 },
  card: { padding: 14, borderRadius: radius.xl, ...shadows.card },
  fieldWrap: { marginTop: 10 },
  fieldLabel: { fontSize: 13, fontWeight: '700', color: colors.darkMid, marginBottom: 6 },
  input: {
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.white,
    minHeight: 44,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.dark,
  },
  inputMultiline: { minHeight: 110, textAlignVertical: 'top' },
  assignHeader: { marginTop: 16, marginBottom: 8 },
  patientsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  patientChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1.5,
    borderRadius: radius.full,
    paddingHorizontal: 12,
    minHeight: 38,
  },
  patientChipText: { fontSize: 13, fontWeight: '600' },
  saveButton: { marginTop: 16 },
  materialsList: { gap: 10, marginTop: 8 },
  materialItem: { borderWidth: 1, borderRadius: radius.lg, padding: 10 },
  materialTitle: { fontSize: 14, fontWeight: '800' },
  materialText: { fontSize: 13, marginTop: 4, lineHeight: 18 },
  materialMeta: { fontSize: 12, marginTop: 6 },
});

export default function NutritionistEducationMaterialsScreen(props) {
  return (
    <SubscriptionGate moduleKey="education_materials">
      <NutritionistEducationMaterialsScreenInner {...props} />
    </SubscriptionGate>
  );
}
