import { useCallback, useEffect, useMemo, useState } from 'react';
import { Platform, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { apiRequest } from '../services/api';
import {
  createNutritionContentItem,
  listNutritionContentByNutritionist,
  markNutritionContentAssigned,
} from '../services/nutritionContentLibraryStorage';
import {
  DEFAULT_NUTRITIONIST_MODULES,
  getNutritionistModules,
} from '../services/nutritionistModulesStorage';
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

const TYPE_OPTIONS = [
  { key: 'plan', label: 'Plan', icon: 'document-text-outline' },
  { key: 'recipe', label: 'Receta', icon: 'restaurant-outline' },
];

function NutritionistContentLibraryScreenInner({ user }) {
  const { resolvedTheme, isDark } = useAppTheme();
  const themeColors = getThemeColors(resolvedTheme);
  const [itemType, setItemType] = useState('plan');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [ingredients, setIngredients] = useState('');
  const [instructions, setInstructions] = useState('');
  const [patients, setPatients] = useState([]);
  const [selectedPatientIds, setSelectedPatientIds] = useState([]);
  const [items, setItems] = useState([]);
  const [nutriModules, setNutriModules] = useState(DEFAULT_NUTRITIONIST_MODULES);
  const [isSaving, setIsSaving] = useState(false);
  const [assigningItemId, setAssigningItemId] = useState(null);

  const loadData = useCallback(async () => {
    if (!user?.id) return;
    try {
      const [patientsRes, libraryItems] = await Promise.all([
        apiRequest(`/nutritionists/${user.id}/patients`),
        listNutritionContentByNutritionist(user.id),
      ]);
      setPatients(patientsRes?.patients || []);
      setItems(libraryItems || []);
      const currentModules = await getNutritionistModules(user.id);
      setNutriModules(currentModules);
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
      prev.includes(patientId) ? prev.filter((id) => id !== patientId) : [...prev, patientId]
    );
  };

  const selectedPatientsLabel = useMemo(
    () => `${selectedPatientIds.length} paciente${selectedPatientIds.length === 1 ? '' : 's'} seleccionado${selectedPatientIds.length === 1 ? '' : 's'}`,
    [selectedPatientIds.length]
  );

  const enabledTypeOptions = useMemo(
    () =>
      TYPE_OPTIONS.filter((option) => {
        if (option.key === 'plan') return nutriModules.plans !== false;
        if (option.key === 'recipe') return nutriModules.recipes !== false;
        return true;
      }),
    [nutriModules.plans, nutriModules.recipes]
  );

  const visibleItems = useMemo(
    () =>
      items.filter((item) => {
        if (item.type === 'plan') return nutriModules.plans !== false;
        if (item.type === 'recipe') return nutriModules.recipes !== false;
        return true;
      }),
    [items, nutriModules.plans, nutriModules.recipes]
  );

  useEffect(() => {
    if (!enabledTypeOptions.length) return;
    const exists = enabledTypeOptions.some((option) => option.key === itemType);
    if (!exists) {
      setItemType(enabledTypeOptions[0].key);
    }
  }, [enabledTypeOptions, itemType]);

  const resetForm = () => {
    setTitle('');
    setContent('');
    setIngredients('');
    setInstructions('');
  };

  const validateForm = () => {
    if (!title.trim()) {
      showToast({
        type: 'warning',
        title: 'Falta título',
        message: `Ingresá un título para la ${itemType === 'plan' ? 'plantilla' : 'receta'}.`,
      });
      return false;
    }
    if (itemType === 'plan' && !content.trim()) {
      showToast({
        type: 'warning',
        title: 'Falta contenido',
        message: 'Ingresá el contenido del plan.',
      });
      return false;
    }
    if (itemType === 'recipe' && !instructions.trim()) {
      showToast({
        type: 'warning',
        title: 'Faltan instrucciones',
        message: 'Completá las instrucciones de la receta.',
      });
      return false;
    }
    return true;
  };

  const createDraft = async () => {
    if (!validateForm()) return null;
    setIsSaving(true);
    try {
      const created = await createNutritionContentItem({
        nutritionistId: user.id,
        type: itemType,
        title,
        content,
        ingredients,
        instructions,
      });
      resetForm();
      await loadData();
      showToast({
        type: 'success',
        title: 'Guardado en biblioteca',
        message: `La ${created.type === 'plan' ? 'plantilla' : 'receta'} quedó lista para asignar.`,
      });
      return created;
    } catch (error) {
      showToast({
        type: 'error',
        title: 'No se pudo guardar',
        message: error instanceof Error ? error.message : 'Intentá nuevamente.',
      });
      return null;
    } finally {
      setIsSaving(false);
    }
  };

  const assignItemToPatients = async (item) => {
    if (!item) return;
    if (selectedPatientIds.length === 0) {
      showToast({
        type: 'warning',
        title: 'Seleccioná pacientes',
        message: 'Elegí al menos un paciente para asignar.',
      });
      return;
    }
    setAssigningItemId(item.id);
    try {
      const results = await Promise.allSettled(
        selectedPatientIds.map((patientId) => {
          if (item.type === 'plan') {
            return apiRequest(`/nutritionists/${user.id}/patients/${patientId}/plans`, {
              method: 'POST',
              body: JSON.stringify({
                requesterId: user.id,
                title: item.title,
                content: item.content || '-',
                status: 'active',
                source: 'library',
              }),
            });
          }

          return apiRequest(`/nutritionists/${user.id}/patients/${patientId}/recipes`, {
            method: 'POST',
            body: JSON.stringify({
              requesterId: user.id,
              title: item.title,
              ingredients: item.ingredients || '-',
              instructions: item.instructions || '-',
            }),
          });
        })
      );

      const successCount = results.filter((r) => r.status === 'fulfilled').length;
      const failCount = results.length - successCount;

      if (successCount > 0) {
        await markNutritionContentAssigned({ itemId: item.id, patientIds: selectedPatientIds });
      }
      await loadData();

      if (successCount > 0 && failCount === 0) {
        showToast({
          type: 'success',
          title: 'Asignación completada',
          message: `${item.type === 'plan' ? 'Plan' : 'Receta'} asignado${successCount === 1 ? '' : 's'} a ${successCount} paciente${successCount === 1 ? '' : 's'}.`,
        });
        return;
      }

      if (successCount > 0) {
        showToast({
          type: 'warning',
          title: 'Asignación parcial',
          message: `Se asignó a ${successCount} paciente${successCount === 1 ? '' : 's'} y falló en ${failCount}.`,
        });
        return;
      }

      const firstRejected = results.find((r) => r.status === 'rejected');
      const detail = firstRejected?.status === 'rejected' && firstRejected.reason instanceof Error
        ? firstRejected.reason.message
        : 'Intentá nuevamente.';
      showToast({
        type: 'error',
        title: 'No se pudo asignar',
        message: detail,
      });
    } finally {
      setAssigningItemId(null);
    }
  };

  const saveAndAssign = async () => {
    const created = await createDraft();
    if (created) {
      await assignItemToPatients(created);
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
            title="Biblioteca de planes y recetas"
            subtitle="Creá contenido sin paciente y asignalo cuando quieras."
          />

          <View style={styles.typeRow}>
            {enabledTypeOptions.map((option) => {
              const isActive = itemType === option.key;
              return (
                <ActionPressable
                  key={option.key}
                  style={[
                    styles.typeChip,
                    {
                      backgroundColor: isActive ? themeColors.primaryLight : themeColors.background,
                      borderColor: isActive ? themeColors.primary : themeColors.border,
                    },
                  ]}
                  onPress={() => setItemType(option.key)}
                >
                  <Ionicons
                    name={option.icon}
                    size={15}
                    color={isActive ? themeColors.primary : themeColors.gray}
                  />
                  <Text
                    style={[
                      styles.typeChipText,
                      { color: isActive ? themeColors.primary : themeColors.gray },
                    ]}
                  >
                    {option.label}
                  </Text>
                </ActionPressable>
              );
            })}
          </View>

          {enabledTypeOptions.length === 0 ? (
            <EmptyState
              icon="options-outline"
              title="Módulos desactivados"
              description="Activá Planes o Recetas desde Módulos de la app para usar esta sección."
            />
          ) : null}

          {enabledTypeOptions.length > 0 ? (
          <LabeledInput
            label="Título"
            value={title}
            onChangeText={setTitle}
            placeholder={itemType === 'plan' ? 'Ej: Plan base antiinflamatorio' : 'Ej: Bowl proteico rápido'}
          />
          ) : null}

          {enabledTypeOptions.length > 0 && itemType === 'plan' ? (
            <LabeledInput
              label="Contenido del plan"
              value={content}
              onChangeText={setContent}
              placeholder="Escribí el plan completo..."
              multiline
            />
          ) : (
            <>
              <LabeledInput
                label="Ingredientes"
                value={ingredients}
                onChangeText={setIngredients}
                placeholder="Ej: 2 huevos, 1 taza de espinaca..."
                multiline
              />
              <LabeledInput
                label="Instrucciones"
                value={instructions}
                onChangeText={setInstructions}
                placeholder="Paso a paso de preparación..."
                multiline
              />
            </>
          )}

          {enabledTypeOptions.length > 0 ? (
          <SectionHeader
            title="Pacientes para asignar"
            subtitle={patients.length ? selectedPatientsLabel : 'No tenés pacientes asignados'}
            style={styles.assignHeader}
          />
          ) : null}

          {enabledTypeOptions.length > 0 && patients.length === 0 ? (
            <EmptyState
              icon="people-outline"
              title="Sin pacientes vinculados"
              description="Cuando tengas pacientes activos vas a poder asignar este contenido."
            />
          ) : enabledTypeOptions.length > 0 ? (
            <View style={styles.patientsWrap}>
              {patients.map((patient) => {
                const isSelected = selectedPatientIds.includes(patient.id);
                return (
                  <ActionPressable
                    key={patient.id}
                    style={[
                      styles.patientChip,
                      {
                        backgroundColor: isSelected ? themeColors.primaryLight : themeColors.background,
                        borderColor: isSelected ? themeColors.primary : themeColors.border,
                      },
                    ]}
                    onPress={() => togglePatient(patient.id)}
                  >
                    <Ionicons
                      name={isSelected ? 'checkmark-circle' : 'ellipse-outline'}
                      size={16}
                      color={isSelected ? themeColors.primary : themeColors.gray}
                    />
                    <Text style={[styles.patientChipText, { color: themeColors.dark }]}>
                      {patient.name}
                    </Text>
                  </ActionPressable>
                );
              })}
            </View>
          ) : null}

          {enabledTypeOptions.length > 0 ? (
          <View style={styles.actionsRow}>
            <PrimaryButton
              label={isSaving ? 'Guardando...' : 'Guardar borrador'}
              onPress={createDraft}
              disabled={isSaving}
              icon={<Ionicons name="save-outline" size={16} color="#fff" />}
              gradient={themeColors.gradients.teal}
              style={styles.actionButton}
            />
            <PrimaryButton
              label={isSaving ? 'Guardando...' : 'Guardar y asignar'}
              onPress={saveAndAssign}
              disabled={isSaving}
              icon={<Ionicons name="send-outline" size={16} color="#fff" />}
              gradient={themeColors.gradients.green}
              style={styles.actionButton}
            />
          </View>
          ) : null}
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
            title="Contenido guardado"
            subtitle={`${visibleItems.length} elemento${visibleItems.length === 1 ? '' : 's'} en tu biblioteca`}
          />

          {visibleItems.length === 0 ? (
            <EmptyState
              icon="library-outline"
              title="Todavía no creaste contenido"
              description="Guardá tu primer plan o receta para reutilizarlo con pacientes."
            />
          ) : (
            <View style={styles.itemsList}>
              {visibleItems.map((item) => (
                <View key={item.id} style={[styles.itemCard, { borderColor: themeColors.border }]}>
                  <View style={styles.itemHeader}>
                    <View
                      style={[
                        styles.itemTypeBadge,
                        { backgroundColor: item.type === 'plan' ? '#DBEAFE' : '#DCFCE7' },
                      ]}
                    >
                      <Ionicons
                        name={item.type === 'plan' ? 'document-text-outline' : 'restaurant-outline'}
                        size={12}
                        color={item.type === 'plan' ? '#1D4ED8' : '#16A34A'}
                      />
                      <Text
                        style={[
                          styles.itemTypeText,
                          { color: item.type === 'plan' ? '#1D4ED8' : '#16A34A' },
                        ]}
                      >
                        {item.type === 'plan' ? 'Plan' : 'Receta'}
                      </Text>
                    </View>
                    <Text style={[styles.itemAssignedText, { color: themeColors.gray }]}>
                      Asignado a {item.assignedPatientIds?.length || 0}
                    </Text>
                  </View>
                  <Text style={[styles.itemTitle, { color: themeColors.dark }]}>{item.title}</Text>
                  <Text style={[styles.itemPreview, { color: themeColors.darkMid }]} numberOfLines={2}>
                    {item.type === 'plan' ? item.content : item.instructions}
                  </Text>
                  <PrimaryButton
                    label={assigningItemId === item.id ? 'Asignando...' : 'Asignar a seleccionados'}
                    onPress={() => assignItemToPatients(item)}
                    disabled={assigningItemId === item.id}
                    icon={<Ionicons name="share-social-outline" size={15} color="#fff" />}
                    gradient={themeColors.gradients.green}
                    style={styles.assignButton}
                  />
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
  content: { padding: 16, paddingBottom: 28, gap: 14 },
  card: { padding: 14, borderRadius: radius.xl, ...shadows.card },
  typeRow: { flexDirection: 'row', gap: 8, marginTop: 8 },
  typeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    minHeight: 36,
    borderRadius: radius.full,
    borderWidth: 1.5,
  },
  typeChipText: { fontSize: 13, fontWeight: '700' },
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
    paddingHorizontal: 10,
    minHeight: 34,
  },
  patientChipText: { fontSize: 12.5, fontWeight: '700' },
  actionsRow: { flexDirection: 'row', gap: 10, marginTop: 14 },
  actionButton: { flex: 1 },
  itemsList: { gap: 10, marginTop: 6 },
  itemCard: { borderWidth: 1, borderRadius: radius.lg, padding: 10 },
  itemHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  itemTypeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: radius.full,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  itemTypeText: { fontSize: 11, fontWeight: '800', textTransform: 'uppercase' },
  itemAssignedText: { fontSize: 11, fontWeight: '700' },
  itemTitle: { fontSize: 14, fontWeight: '800', marginTop: 8 },
  itemPreview: { fontSize: 12.5, lineHeight: 18, marginTop: 4 },
  assignButton: { marginTop: 10 },
});

export default function NutritionistContentLibraryScreen(props) {
  return (
    <SubscriptionGate moduleKey="content_library">
      <NutritionistContentLibraryScreenInner {...props} />
    </SubscriptionGate>
  );
}
