import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { apiRequest } from '../services/api';
import { showToast } from '../services/feedback';
import { getHttpErrorState } from '../services/httpErrors';
import { exportSectionsToPdf } from '../utils/pdfExport';
import {
  DEFAULT_NUTRITIONIST_MODULES,
  getNutritionistModules,
} from '../services/nutritionistModulesStorage';
import { colors, getThemeColors, radius, shadows } from '../theme';
import { useAppTheme } from '../components/theme/AppThemeProvider';
import AppCard from '../components/ui/AppCard';
import EmptyState from '../components/ui/EmptyState';
import PrimaryButton from '../components/ui/PrimaryButton';
import ScreenErrorState from '../components/ui/ScreenErrorState';

// ─────────────────────────────────────────────
// Template storage helpers
// ─────────────────────────────────────────────
const templateKey = (userId) => `nutri_templates_${userId}`;

async function loadTemplates(userId) {
  try {
    const raw = await AsyncStorage.getItem(templateKey(userId));
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

async function saveTemplates(userId, templates) {
  await AsyncStorage.setItem(templateKey(userId), JSON.stringify(templates));
}

// ─────────────────────────────────────────────
// Default template starters
// ─────────────────────────────────────────────
const DEFAULT_TEMPLATES = [
  {
    id: 'default_1',
    name: 'Plan semanal básico',
    content: `LUNES
Desayuno:
Colación AM:
Almuerzo:
Colación PM:
Cena:

MARTES
Desayuno:
Colación AM:
Almuerzo:
Colación PM:
Cena:

MIÉRCOLES
Desayuno:
Colación AM:
Almuerzo:
Colación PM:
Cena:

JUEVES
Desayuno:
Colación AM:
Almuerzo:
Colación PM:
Cena:

VIERNES
Desayuno:
Colación AM:
Almuerzo:
Colación PM:
Cena:

SÁBADO
Desayuno:
Almuerzo:
Cena:

DOMINGO
Desayuno:
Almuerzo:
Cena: `,
  },
  {
    id: 'default_2',
    name: 'Plan hipocalórico',
    content: `OBJETIVO: Déficit calórico moderado para descenso de peso gradual.

Calorías objetivo: _____ kcal/día
Proteínas: _____g  |  Carbohidratos: _____g  |  Grasas: _____g

━━━━━━━━━━━━━━━━━━━━━━━━━
DESAYUNO (aprox. ___ kcal)
•
•
•

COLACIÓN AM (aprox. ___ kcal)
•

ALMUERZO (aprox. ___ kcal)
• Proteína:
• Verduras (mitad del plato):
• Carbohidratos (¼ plato):
• Grasa saludable:

COLACIÓN PM (aprox. ___ kcal)
•

CENA (aprox. ___ kcal)
•
•
•

━━━━━━━━━━━━━━━━━━━━━━━━━
RECOMENDACIONES
• Agua: mínimo 2 litros/día
• Actividad física:
• Evitar: `,
  },
  {
    id: 'default_3',
    name: 'Plan vegetariano',
    content: `PLAN VEGETARIANO

Proteínas vegetales clave: legumbres, tofu, tempeh, seitán, huevo, lácteos, frutos secos.

━━━━━━━━━━━━━━━━━━━━━━━━━
DESAYUNO
•
•

ALMUERZO
• Proteína vegetal:
• Cereal/legumbre:
• Verduras:
• Grasa saludable:

MERIENDA
•

CENA
•
•

━━━━━━━━━━━━━━━━━━━━━━━━━
SUPLEMENTACIÓN SUGERIDA
• Vitamina B12:
• Hierro:
• Otros:

OBSERVACIONES
`,
  },
];

function ActionPressable({ style, activeOpacity, children, accessibilityRole = 'button', focusBorderColor = '#111827', ...props }) {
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

// ─────────────────────────────────────────────
// Template Modal
// ─────────────────────────────────────────────
function TemplateModal({ visible, onClose, templates, onUse, onDelete, onCreateNew, themeColors, isDark, focusBorderColor }) {
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={[modal.root, { backgroundColor: themeColors.background }]}>
        <View style={[modal.header, { backgroundColor: themeColors.white, borderBottomColor: themeColors.border }]}>
          <Text style={[modal.title, { color: themeColors.dark }]}>Plantillas</Text>
          <ActionPressable onPress={onClose} style={[modal.closeBtn, { backgroundColor: themeColors.background }]} activeOpacity={0.75} focusBorderColor={focusBorderColor}>
            <Ionicons name="close-outline" size={22} color={themeColors.dark} />
          </ActionPressable>
        </View>

        <ScrollView contentContainerStyle={modal.list}>
          <PrimaryButton
            label="Crear nueva plantilla"
            icon={<Ionicons name="add-circle-outline" size={18} color="#fff" />}
            onPress={onCreateNew}
            gradient={themeColors.gradients.teal}
            style={modal.newBtn}
          />

          {templates.length === 0 ? (
            <EmptyState
              icon="document-outline"
              title="Sin plantillas guardadas"
              description="Creá una plantilla para reutilizar tus estructuras de plan."
              ctaLabel="Crear primera plantilla"
              onCta={onCreateNew}
              secondaryLabel="Cerrar"
              onSecondary={onClose}
              style={modal.empty}
            />
          ) : (
            templates.map((t) => (
              <AppCard
                key={t.id}
                style={[
                  modal.card,
                  {
                    backgroundColor: themeColors.white,
                    borderColor: themeColors.border,
                    borderWidth: isDark ? 1 : 0,
                  },
                ]}
              >
                <View style={[modal.cardIconWrap, { backgroundColor: themeColors.primaryLight }]}>
                  <Ionicons name="document-text-outline" size={20} color={themeColors.primary} />
                </View>
                <View style={modal.cardInfo}>
                  <Text style={[modal.cardName, { color: themeColors.dark }]}>{t.name}</Text>
                  <Text style={[modal.cardPreview, { color: themeColors.gray }]} numberOfLines={2}>{t.content}</Text>
                </View>
                <View style={modal.cardActions}>
                  <ActionPressable style={[modal.useBtn, { backgroundColor: themeColors.primary }]} onPress={() => onUse(t)} activeOpacity={0.85} focusBorderColor={focusBorderColor}>
                    <Text style={modal.useBtnText}>Usar</Text>
                  </ActionPressable>
                  {!t.id.startsWith('default_') && (
                    <ActionPressable style={[modal.deleteBtn, { backgroundColor: isDark ? '#3F1F1F' : '#FEF2F2' }]} onPress={() => onDelete(t.id)} activeOpacity={0.85} focusBorderColor={focusBorderColor}>
                      <Ionicons name="trash-outline" size={16} color={themeColors.error} />
                    </ActionPressable>
                  )}
                </View>
              </AppCard>
            ))
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

// ─────────────────────────────────────────────
// Create/Edit Template Modal
// ─────────────────────────────────────────────
function CreateTemplateModal({ visible, onClose, onSave, themeColors, focusBorderColor }) {
  const [name, setName] = useState('');
  const [content, setContent] = useState('');

  const handleSave = () => {
    if (!name.trim()) {
      showToast({ type: 'warning', title: 'Falta nombre', message: 'Ingresá un nombre para la plantilla.' });
      return;
    }
    if (!content.trim()) {
      showToast({ type: 'warning', title: 'Falta contenido', message: 'Escribí el contenido base de la plantilla.' });
      return;
    }
    onSave({ name: name.trim(), content: content.trim() });
    setName('');
    setContent('');
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={[modal.root, { backgroundColor: themeColors.background }]}>
        <View style={[modal.header, { backgroundColor: themeColors.white, borderBottomColor: themeColors.border }]}>
          <Text style={[modal.title, { color: themeColors.dark }]}>Nueva Plantilla</Text>
          <ActionPressable onPress={onClose} style={[modal.closeBtn, { backgroundColor: themeColors.background }]} activeOpacity={0.75} focusBorderColor={focusBorderColor}>
            <Ionicons name="close-outline" size={22} color={themeColors.dark} />
          </ActionPressable>
        </View>
        <ScrollView contentContainerStyle={modal.list}>
          <Text style={[createStyles.label, { color: themeColors.dark }]}>Nombre de la plantilla</Text>
          <TextInput
            style={[createStyles.input, { borderColor: themeColors.border, backgroundColor: themeColors.white, color: themeColors.dark }]}
            placeholder="Ej: Plan deportivo, Plan celíaco..."
            value={name}
            onChangeText={setName}
            placeholderTextColor={themeColors.grayMid}
          />
          <Text style={[createStyles.label, { color: themeColors.dark }]}>Contenido base</Text>
          <Text style={[createStyles.hint, { color: themeColors.gray }]}>Definí la estructura que vas a completar para cada paciente.</Text>
          <TextInput
            style={[createStyles.input, createStyles.large, { borderColor: themeColors.border, backgroundColor: themeColors.white, color: themeColors.dark }]}
            placeholder="DESAYUNO:&#10;ALMUERZO:&#10;CENA:&#10;..."
            value={content}
            onChangeText={setContent}
            multiline
            textAlignVertical="top"
            placeholderTextColor={themeColors.grayMid}
          />
          <PrimaryButton
            label="Guardar plantilla"
            icon={<Ionicons name="checkmark-circle-outline" size={18} color="#fff" />}
            onPress={handleSave}
            gradient={themeColors.gradients.teal}
            style={createStyles.saveBtn}
          />
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

// ─────────────────────────────────────────────
// Section wrapper for workspace
// ─────────────────────────────────────────────
function Section({ title, icon, children, themeColors, isDark }) {
  return (
    <AppCard
      style={[
        ws.section,
        {
          backgroundColor: themeColors.white,
          borderColor: themeColors.border,
          borderWidth: isDark ? 1 : 0,
        },
      ]}
    >
      <View style={ws.sectionHeader}>
        <View style={[ws.sectionIconWrap, { backgroundColor: themeColors.primaryLight }]}>
          <Ionicons name={icon} size={16} color={themeColors.primary} />
        </View>
        <Text style={[ws.sectionTitle, { color: themeColors.dark }]}>{title}</Text>
      </View>
      {children}
    </AppCard>
  );
}

// ─────────────────────────────────────────────
// Main Screen
// ─────────────────────────────────────────────
export default function NutritionistPatientWorkspaceScreen({ route, user, navigation }) {
  const { resolvedTheme, isDark } = useAppTheme();
  const themeColors = getThemeColors(resolvedTheme);
  const focusBorderColor = isDark ? themeColors.darkMid : '#111827';
  const patient = route.params?.patient;

  const [record, setRecord] = useState({ diagnosis: '', allergies: '', objectives: '', notes: '' });
  const [planTitle, setPlanTitle] = useState('');
  const [planContent, setPlanContent] = useState('');
  const [assistantInstructions, setAssistantInstructions] = useState('');
  const [assistantMeta, setAssistantMeta] = useState({ source: 'manual', model: null, prompt: null });
  const [recipeTitle, setRecipeTitle] = useState('');
  const [recipeIngredients, setRecipeIngredients] = useState('');
  const [recipeInstructions, setRecipeInstructions] = useState('');
  const [plans, setPlans] = useState([]);
  const [recipes, setRecipes] = useState([]);
  const [planVersions, setPlanVersions] = useState([]);

  // Anamnesis
  const [anamnesis, setAnamnesis] = useState(null);
  const [anamnesisLoading, setAnamnesisLoading] = useState(false);

  // Clinical notes
  const [clinicalNotes, setClinicalNotes] = useState([]);
  const [noteInput, setNoteInput] = useState('');
  const [isSavingNote, setIsSavingNote] = useState(false);
  const [editingNote, setEditingNote] = useState(null); // { id, content }

  // Templates
  const [templates, setTemplates] = useState([]);
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [nutriModules, setNutriModules] = useState(DEFAULT_NUTRITIONIST_MODULES);
  const toastError = (title, message) => showToast({ type: 'error', title, message });
  const toastSuccess = (title, message) => showToast({ type: 'success', title, message });
  const toastWarning = (title, message) => showToast({ type: 'warning', title, message });
  const toastInfo = (title, message) => showToast({ type: 'info', title, message });

  // Load templates on mount
  useEffect(() => {
    if (!user?.id) return;
    loadTemplates(user.id).then((saved) => {
      // Merge defaults + custom (deduplicate)
      const customIds = new Set(saved.map((t) => t.id));
      const defaults = DEFAULT_TEMPLATES.filter((d) => !customIds.has(d.id));
      setTemplates([...defaults, ...saved.filter((t) => !t.id.startsWith('default_'))]);
    });
  }, [user?.id]);

  const loadData = async () => {
    if (!user?.id || !patient?.id) return;
    try {
      setLoadError(null);
      const [recordRes, plansRes, recipesRes, notesRes] = await Promise.all([
        apiRequest(`/nutritionists/${user.id}/patients/${patient.id}/clinical-record`),
        apiRequest(`/nutritionists/${user.id}/patients/${patient.id}/plans`),
        apiRequest(`/nutritionists/${user.id}/patients/${patient.id}/recipes`),
        apiRequest(`/patients/${patient.id}/clinical-notes`).catch(() => ({ notes: [] })),
      ]);
      if (recordRes.record) {
        setRecord({
          diagnosis: recordRes.record.diagnosis || '',
          allergies: recordRes.record.allergies || '',
          objectives: recordRes.record.objectives || '',
          notes: recordRes.record.notes || '',
        });
      }
      setPlans(plansRes.plans || []);
      setRecipes(recipesRes.recipes || []);
      setClinicalNotes(notesRes.notes || []);
      setPlanVersions([]);
    } catch (error) {
      setLoadError(getHttpErrorState(error, 'No se pudo cargar el workspace'));
      toastError('No se pudo cargar workspace', error instanceof Error ? error.message : 'Intentá nuevamente.');
    }
    // Load anamnesis separately (non-blocking)
    try {
      const aRes = await apiRequest(`/nutritionists/${user.id}/patients/${patient.id}/anamnesis`);
      setAnamnesis(aRes.anamnesis || null);
    } catch {
      // anamnesis endpoint may not exist yet — fail silently
    }
  };

  useEffect(() => { loadData(); }, [user?.id, patient?.id]);

  useFocusEffect(
    useCallback(() => {
      let isMounted = true;
      const loadModules = async () => {
        if (!user?.id || user?.userType !== 'nutritionist') return;
        try {
          const current = await getNutritionistModules(user.id);
          if (isMounted) {
            setNutriModules(current);
          }
        } catch {
          if (isMounted) {
            setNutriModules(DEFAULT_NUTRITIONIST_MODULES);
          }
        }
      };
      loadModules();
      return () => {
        isMounted = false;
      };
    }, [user?.id, user?.userType])
  );

  if (!patient?.id) {
    return (
      <SafeAreaView style={[ws.root, { backgroundColor: themeColors.background }]}>
        <EmptyState
          icon="person-outline"
          title="No encontramos al paciente"
          description="Volvé a la lista e ingresá de nuevo al workspace del paciente."
          ctaLabel="Ver pacientes"
          onCta={() => navigation.navigate('NutritionistPatients')}
          secondaryLabel="Volver al inicio"
          onSecondary={() => navigation.navigate('Dashboard')}
        />
      </SafeAreaView>
    );
  }

  if (loadError) {
    return (
      <SafeAreaView style={[ws.root, { backgroundColor: themeColors.background }]}>
        <View style={ws.errorWrap}>
          <ScreenErrorState
            title={loadError.title}
            description={loadError.description}
            icon={loadError.icon}
            retryLabel={loadError.retryLabel}
            onRetry={loadData}
            secondaryLabel="Ver pacientes"
            onSecondary={() => navigation.navigate('NutritionistPatients')}
          />
        </View>
      </SafeAreaView>
    );
  }

  // ── Clinical record ──
  const saveClinicalRecord = async () => {
    try {
      await apiRequest(`/nutritionists/${user.id}/patients/${patient.id}/clinical-record`, {
        method: 'PUT',
        body: JSON.stringify({ requesterId: user.id, ...record }),
      });
      toastSuccess('Historia clínica guardada', 'Los cambios se guardaron correctamente.');
    } catch (error) {
      toastError('No se pudo guardar', error instanceof Error ? error.message : 'Intentá nuevamente.');
    }
  };

  // ── Clinical notes ──
  const saveNote = async () => {
    const content = noteInput.trim();
    if (!content) return;
    setIsSavingNote(true);
    try {
      if (editingNote) {
        const data = await apiRequest(`/patients/${patient.id}/clinical-notes/${editingNote.id}`, {
          method: 'PATCH',
          body: JSON.stringify({ content }),
        });
        setClinicalNotes((prev) => prev.map((n) => n.id === editingNote.id ? data.note : n));
        setEditingNote(null);
        toastSuccess('Nota actualizada');
      } else {
        const data = await apiRequest(`/patients/${patient.id}/clinical-notes`, {
          method: 'POST',
          body: JSON.stringify({ content, nutritionistId: user.id }),
        });
        setClinicalNotes((prev) => [data.note, ...prev]);
        toastSuccess('Nota guardada');
      }
      setNoteInput('');
    } catch (e) {
      toastError('No se pudo guardar la nota', e?.message);
    } finally {
      setIsSavingNote(false);
    }
  };

  const deleteNote = (note) => {
    const doDelete = async () => {
      try {
        await apiRequest(`/patients/${patient.id}/clinical-notes/${note.id}`, { method: 'DELETE' });
        setClinicalNotes((prev) => prev.filter((n) => n.id !== note.id));
        toastSuccess('Nota eliminada');
      } catch (e) {
        toastError('No se pudo eliminar', e?.message);
      }
    };
    if (Platform.OS === 'web') {
      if (window.confirm('¿Eliminar esta nota?')) doDelete();
    } else {
      Alert.alert('Eliminar nota', '¿Eliminar esta nota clínica?', [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Eliminar', style: 'destructive', onPress: doDelete },
      ]);
    }
  };

  // ── AI assistant ──
  const generateDraft = async () => {
    try {
      const data = await apiRequest(`/nutritionists/${user.id}/patients/${patient.id}/plan-assistant`, {
        method: 'POST',
        body: JSON.stringify({ requesterId: user.id, extraInstructions: assistantInstructions.trim() || null }),
      });
      if (data?.draft) {
        setPlanTitle(data.draft.title || '');
        setPlanContent(data.draft.content || '');
        setAssistantMeta({ source: data.draft.source || 'manual', model: data.draft.model || null, prompt: data.draft.prompt || null });
      }
    } catch (error) {
      toastError('No se pudo generar borrador', error instanceof Error ? error.message : 'Intentá nuevamente.');
    }
  };

  // ── Plans ──
  const createPlan = async () => {
    if (!planTitle.trim()) {
      toastWarning('Falta título', 'Ingresá un título para el plan.');
      return;
    }
    try {
      await apiRequest(`/nutritionists/${user.id}/patients/${patient.id}/plans`, {
        method: 'POST',
        body: JSON.stringify({
          requesterId: user.id,
          title: planTitle,
          content: planContent,
          status: 'active',
          source: assistantMeta.source || 'manual',
          assistantModel: assistantMeta.model,
          assistantPrompt: assistantMeta.prompt,
        }),
      });
      setPlanTitle('');
      setPlanContent('');
      setAssistantMeta({ source: 'manual', model: null, prompt: null });
      await loadData();
      toastSuccess('Plan creado', 'El plan fue compartido con el paciente.');
    } catch (error) {
      toastError('No se pudo crear plan', error instanceof Error ? error.message : 'Intentá nuevamente.');
    }
  };

  // ── Recipes ──
  const createRecipe = async () => {
    if (!recipeTitle.trim()) {
      toastWarning('Falta título', 'Ingresá un título para la receta.');
      return;
    }
    try {
      await apiRequest(`/nutritionists/${user.id}/patients/${patient.id}/recipes`, {
        method: 'POST',
        body: JSON.stringify({ requesterId: user.id, title: recipeTitle, ingredients: recipeIngredients, instructions: recipeInstructions }),
      });
      setRecipeTitle('');
      setRecipeIngredients('');
      setRecipeInstructions('');
      await loadData();
      toastSuccess('Receta creada', 'La receta fue guardada correctamente.');
    } catch (error) {
      toastError('No se pudo crear receta', error instanceof Error ? error.message : 'Intentá nuevamente.');
    }
  };

  const loadPlanVersions = async (planId) => {
    try {
      const data = await apiRequest(`/nutrition-plans/${planId}/versions?requesterId=${encodeURIComponent(user.id)}`);
      setPlanVersions(data.versions || []);
    } catch (error) {
      toastError('No se pudieron cargar versiones', error instanceof Error ? error.message : 'Intentá nuevamente.');
    }
  };

  // ── PDFs ──
  const downloadPlanPdf = async (plan) => {
    try {
      await exportSectionsToPdf({
        fileName: `plan-${patient?.name || patient?.id}-${plan.title || plan.id}`,
        title: `Plan nutricional - ${patient?.name || 'Paciente'}`,
        sections: [
          { heading: 'Título', body: plan.title || '-' },
          { heading: 'Estado', body: plan.status || '-' },
          { heading: 'Contenido', body: plan.content || '-' },
        ],
      });
      toastSuccess('PDF generado', 'La descarga o el menú para compartir debería abrirse en breve.');
    } catch (error) {
      toastError('No se pudo descargar el PDF', error instanceof Error ? error.message : 'Intentá nuevamente.');
    }
  };

  const downloadClinicalRecordPdf = async () => {
    try {
      await exportSectionsToPdf({
        fileName: `historial-${patient?.name || patient?.id}`,
        title: `Historial de atención - ${patient?.name || 'Paciente'}`,
        sections: [
          { heading: 'Diagnóstico', body: record.diagnosis || '-' },
          { heading: 'Alergias', body: record.allergies || '-' },
          { heading: 'Objetivos', body: record.objectives || '-' },
          { heading: 'Notas', body: record.notes || '-' },
          { heading: 'Planes registrados', body: plans.length > 0 ? plans.map((p, i) => `${i + 1}. ${p.title} (${p.status})`).join('\n') : 'Sin planes' },
          { heading: 'Recetas registradas', body: recipes.length > 0 ? recipes.map((r, i) => `${i + 1}. ${r.title}`).join('\n') : 'Sin recetas' },
        ],
      });
      toastSuccess('PDF generado', 'La descarga o el menú para compartir debería abrirse en breve.');
    } catch (error) {
      toastError('No se pudo descargar el PDF', error instanceof Error ? error.message : 'Intentá nuevamente.');
    }
  };

  const downloadRecipePdf = async (recipe) => {
    try {
      await exportSectionsToPdf({
        fileName: `receta-${patient?.name || patient?.id}-${recipe.title || recipe.id}`,
        title: `Receta - ${patient?.name || 'Paciente'}`,
        sections: [
          { heading: 'Título', body: recipe.title || '-' },
          { heading: 'Ingredientes', body: recipe.ingredients || '-' },
          { heading: 'Instrucciones', body: recipe.instructions || '-' },
        ],
      });
      toastSuccess('PDF generado', 'La descarga o el menú para compartir debería abrirse en breve.');
    } catch (error) {
      toastError('No se pudo descargar el PDF', error instanceof Error ? error.message : 'Intentá nuevamente.');
    }
  };

  // ── Anamnesis ──
  const sendAnamnesisRequest = async () => {
    setAnamnesisLoading(true);
    try {
      const res = await apiRequest(`/nutritionists/${user.id}/patients/${patient.id}/anamnesis`, {
        method: 'POST',
        body: JSON.stringify({ requesterId: user.id }),
      });
      setAnamnesis(res.anamnesis || { status: 'pending' });
      toastSuccess('Solicitud enviada', 'Se envió la solicitud de anamnesis al paciente.');
    } catch (error) {
      toastError('No se pudo enviar la solicitud', error instanceof Error ? error.message : 'Intentá nuevamente.');
    } finally {
      setAnamnesisLoading(false);
    }
  };

  // ── Template handlers ──
  const handleUseTemplate = (template) => {
    setPlanContent(template.content);
    if (!planTitle.trim()) setPlanTitle(template.name);
    setShowTemplateModal(false);
    toastInfo('Plantilla cargada', `"${template.name}" fue cargada en el editor.`);
  };

  const handleDeleteTemplate = async (id) => {
    Alert.alert('Eliminar plantilla', '¿Seguro que querés eliminar esta plantilla?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar', style: 'destructive',
        onPress: () => {
          const updated = templates.filter((t) => t.id !== id);
          setTemplates(updated);
          const customOnly = updated.filter((t) => t.id.startsWith('custom_'));
          saveTemplates(user.id, customOnly).catch(() => {});
        },
      },
    ]);
  };

  const handleSaveNewTemplate = async ({ name, content }) => {
    const newTemplate = { id: `custom_${Date.now()}`, name, content };
    const custom = [...templates.filter((t) => t.id.startsWith('custom_')), newTemplate];
    setTemplates([...DEFAULT_TEMPLATES, ...custom]);
    await saveTemplates(user.id, custom);
    setShowCreateModal(false);
    setShowTemplateModal(true);
    toastSuccess('Plantilla guardada', `"${name}" agregada a tus plantillas.`);
  };

  const modulesSummary = useMemo(() => {
    const parts = [];
    if (nutriModules.plans !== false) {
      parts.push(`${plans.length} plan${plans.length !== 1 ? 'es' : ''}`);
    }
    if (nutriModules.recipes !== false) {
      parts.push(`${recipes.length} receta${recipes.length !== 1 ? 's' : ''}`);
    }
    return parts.join(' · ') || 'Workspace clínico';
  }, [nutriModules.plans, nutriModules.recipes, plans.length, recipes.length]);

  return (
    <SafeAreaView style={[ws.root, { backgroundColor: themeColors.background }]}>
      <ScrollView contentContainerStyle={ws.content}>

        {/* Patient header */}
        <LinearGradient colors={themeColors.gradients.green} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={ws.header}>
          <View style={ws.hCircle1} />
          <View style={ws.headerInner}>
            <View style={ws.avatarWrap}>
              <Text style={ws.avatarText}>{(patient?.name || 'P').charAt(0).toUpperCase()}</Text>
            </View>
            <View style={ws.headerInfo}>
              <Text style={ws.headerName}>{patient?.name || 'Paciente'}</Text>
              <Text style={ws.headerSub}>{modulesSummary}</Text>
            </View>
            <ActionPressable style={ws.pdfHeaderBtn} onPress={downloadClinicalRecordPdf} activeOpacity={0.85} focusBorderColor={focusBorderColor}>
              <Ionicons name="download-outline" size={16} color="#fff" />
              <Text style={ws.pdfHeaderText}>PDF</Text>
            </ActionPressable>
          </View>
          <View style={ws.flowHint}>
            <Ionicons name="trail-sign-outline" size={12} color="rgba(255,255,255,0.9)" />
            <Text style={ws.flowHintText}>Flujo: Pacientes {'>'} Workspace clínico</Text>
          </View>
          <Text style={ws.backHint}>Podés volver a Mis Pacientes cuando termines.</Text>
        </LinearGradient>

        {/* Acciones rápidas */}
        <Section title="Acciones rápidas" icon="flash-outline" themeColors={themeColors} isDark={isDark}>
          <View style={ws.quickActionsGrid}>
            {[
              { screen: 'PatientFoodLog', label: 'Registro', icon: 'journal-outline', params: { patient } },
              { screen: 'MealPlan', label: 'Plan de comidas', icon: 'restaurant-outline', params: { patientId: patient?.id, patientName: patient?.name, nutritionistId: user?.id } },
              { screen: 'WeightLog', label: 'Peso', icon: 'scale-outline', params: { patientId: patient?.id, patientName: patient?.name, patientIsPregnant: patient?.isPregnant, patientLmpDate: patient?.lmpDate,patientPreGestationalWeightKg: patient?.preGestationalWeightKg, patientHeightCm: patient?.heightCm } },
              { screen: 'Stats', label: 'Estadísticas', icon: 'bar-chart-outline', params: { patientId: patient?.id, patientName: patient?.name, patientIsPregnant: patient?.isPregnant, patientLmpDate: patient?.lmpDate,patientPreGestationalWeightKg: patient?.preGestationalWeightKg, patientHeightCm: patient?.heightCm } },
              { screen: 'LabResults', label: 'Análisis Clínicos', icon: 'flask-outline', params: { patientId: patient?.id, patientName: patient?.name, isNutritionist: true, patientAge: patient?.age, patientGender: patient?.gender } },
            ].map((a) => (
              <ActionPressable
                key={a.screen}
                style={[ws.quickActionBtn, { backgroundColor: themeColors.background, borderColor: themeColors.border }]}
                onPress={() => navigation.navigate(a.screen, a.params)}
                activeOpacity={0.8}
                focusBorderColor={focusBorderColor}
              >
                <Ionicons name={a.icon} size={20} color={themeColors.primary} />
                <Text style={[ws.quickActionLabel, { color: themeColors.dark }]}>{a.label}</Text>
              </ActionPressable>
            ))}
          </View>
        </Section>

        {/* Historia clínica */}
        <Section title="Historia Clínica Electrónica" icon="clipboard-outline" themeColors={themeColors} isDark={isDark}>
          {[
            { key: 'diagnosis', label: 'Diagnóstico', placeholder: 'Diagnóstico nutricional...' },
            { key: 'allergies', label: 'Alergias e intolerancias', placeholder: 'Ej: lactosa, gluten...' },
            { key: 'objectives', label: 'Objetivos del tratamiento', placeholder: 'Descenso de peso, control glucémico...' },
          ].map((f) => (
            <View key={f.key} style={ws.fieldWrap}>
              <Text style={ws.fieldLabel}>{f.label}</Text>
              <TextInput
                style={ws.input}
                placeholder={f.placeholder}
                placeholderTextColor={themeColors.grayMid}
                value={record[f.key]}
                onChangeText={(v) => setRecord((prev) => ({ ...prev, [f.key]: v }))}
              />
            </View>
          ))}
          <View style={ws.fieldWrap}>
            <Text style={ws.fieldLabel}>Notas clínicas</Text>
            <TextInput
              style={[ws.input, ws.multiline]}
              placeholder="Observaciones, evolución, antecedentes..."
              placeholderTextColor={themeColors.grayMid}
              value={record.notes}
              onChangeText={(v) => setRecord((prev) => ({ ...prev, notes: v }))}
              multiline
              textAlignVertical="top"
            />
          </View>
          <PrimaryButton
            label="Guardar historia clínica"
            icon={<Ionicons name="save-outline" size={16} color="#fff" />}
            onPress={saveClinicalRecord}
            gradient={themeColors.gradients.green}
            style={ws.primaryBtn}
          />
        </Section>

        {/* Notas clínicas */}
        <Section title="Notas Clínicas" icon="document-text-outline" themeColors={themeColors} isDark={isDark}>
          <View style={ws.noteInputWrap}>
            <TextInput
              style={[ws.input, ws.multiline, { flex: 1 }]}
              placeholder={editingNote ? 'Editá la nota...' : 'Nueva nota clínica...'}
              placeholderTextColor={themeColors.grayMid}
              value={noteInput}
              onChangeText={setNoteInput}
              multiline
              textAlignVertical="top"
            />
            <View style={ws.noteInputActions}>
              {editingNote && (
                <Pressable
                  style={[ws.noteActionBtn, { backgroundColor: themeColors.background, borderColor: themeColors.border }]}
                  onPress={() => { setEditingNote(null); setNoteInput(''); }}
                >
                  <Ionicons name="close" size={16} color={themeColors.gray} />
                </Pressable>
              )}
              <Pressable
                style={[ws.noteActionBtn, { backgroundColor: themeColors.primary, opacity: isSavingNote ? 0.6 : 1 }]}
                onPress={saveNote}
                disabled={isSavingNote}
              >
                <Ionicons name={editingNote ? 'checkmark' : 'add'} size={16} color="#fff" />
              </Pressable>
            </View>
          </View>

          {clinicalNotes.length === 0 ? (
            <Text style={[ws.emptyNotesText, { color: themeColors.grayMid }]}>Sin notas clínicas aún.</Text>
          ) : (
            clinicalNotes.map((note) => (
              <View key={note.id} style={[ws.noteCard, { backgroundColor: isDark ? '#1a1a1a' : '#F9FAFB', borderColor: themeColors.border }]}>
                <Text style={[ws.noteContent, { color: themeColors.dark }]}>{note.content}</Text>
                <View style={ws.noteMeta}>
                  <Text style={[ws.noteDate, { color: themeColors.gray }]}>
                    {new Date(note.created_at).toLocaleDateString('es-AR', { day: 'numeric', month: 'short', year: 'numeric' })}
                    {note.updated_at !== note.created_at ? ' · editada' : ''}
                  </Text>
                  <View style={ws.noteActions}>
                    <Pressable style={ws.noteIconBtn} onPress={() => { setEditingNote(note); setNoteInput(note.content); }}>
                      <Ionicons name="pencil-outline" size={14} color={themeColors.primary} />
                    </Pressable>
                    <Pressable style={ws.noteIconBtn} onPress={() => deleteNote(note)}>
                      <Ionicons name="trash-outline" size={14} color={colors.error} />
                    </Pressable>
                  </View>
                </View>
              </View>
            ))
          )}
        </Section>

        {/* Plan nutricional */}
        {nutriModules.plans !== false ? (
        <Section title="Plan Nutricional" icon="nutrition-outline" themeColors={themeColors} isDark={isDark}>
          {/* Template button */}
          <ActionPressable style={[ws.templateBtn, { backgroundColor: themeColors.primaryLight }]} onPress={() => setShowTemplateModal(true)} activeOpacity={0.85} focusBorderColor={focusBorderColor}>
            <Ionicons name="albums-outline" size={16} color={themeColors.primary} />
            <Text style={[ws.templateBtnText, { color: themeColors.primary }]}>Usar plantilla</Text>
            <View style={[ws.templateCount, { backgroundColor: themeColors.primary }]}>
              <Text style={ws.templateCountText}>{templates.length}</Text>
            </View>
          </ActionPressable>

          {/* AI assistant */}
          <View style={ws.assistantCard}>
            <View style={ws.assistantHeader}>
              <Ionicons name="sparkles-outline" size={16} color="#7C3AED" />
              <Text style={ws.assistantTitle}>Asistente IA</Text>
            </View>
            <TextInput
              style={[ws.input, ws.multilineSmall]}
              placeholder="Instrucciones extra para el asistente (opcional)"
              placeholderTextColor={themeColors.grayMid}
              value={assistantInstructions}
              onChangeText={setAssistantInstructions}
              multiline
              textAlignVertical="top"
            />
            <ActionPressable style={ws.assistantBtn} onPress={generateDraft} activeOpacity={0.85}>
              <Ionicons name="flash-outline" size={14} color="#7C3AED" />
              <Text style={ws.assistantBtnText}>Generar borrador con IA</Text>
            </ActionPressable>
          </View>

          <View style={ws.fieldWrap}>
            <Text style={ws.fieldLabel}>Título del plan</Text>
            <TextInput
              style={ws.input}
              placeholder="Ej: Plan semana 1 - Descenso de peso"
              placeholderTextColor={themeColors.grayMid}
              value={planTitle}
              onChangeText={setPlanTitle}
            />
          </View>
          <View style={ws.fieldWrap}>
            <Text style={ws.fieldLabel}>Contenido del plan</Text>
            <TextInput
              style={[ws.input, ws.multilineLarge]}
              placeholder="Completá el plan aquí..."
              placeholderTextColor={themeColors.grayMid}
              value={planContent}
              onChangeText={setPlanContent}
              multiline
              textAlignVertical="top"
            />
          </View>
          <PrimaryButton
            label="Guardar y compartir con paciente"
            icon={<Ionicons name="send-outline" size={16} color="#fff" />}
            onPress={createPlan}
            gradient={themeColors.gradients.teal}
            style={ws.primaryBtn}
          />
        </Section>
        ) : null}

        {/* Recetas */}
        {nutriModules.recipes !== false ? (
        <Section title="Recetas" icon="restaurant-outline" themeColors={themeColors} isDark={isDark}>
          {[
            { key: 'recipeTitle', label: 'Título', placeholder: 'Nombre de la receta', val: recipeTitle, set: setRecipeTitle },
            { key: 'recipeIngredients', label: 'Ingredientes', placeholder: '1 taza de arroz integral\n200g de pollo...', val: recipeIngredients, set: setRecipeIngredients, multi: true },
            { key: 'recipeInstructions', label: 'Instrucciones', placeholder: '1. Cocinar el arroz...\n2. ...', val: recipeInstructions, set: setRecipeInstructions, multi: true },
          ].map((f) => (
            <View key={f.key} style={ws.fieldWrap}>
              <Text style={ws.fieldLabel}>{f.label}</Text>
              <TextInput
                style={[ws.input, f.multi && ws.multiline]}
                placeholder={f.placeholder}
                placeholderTextColor={themeColors.grayMid}
                value={f.val}
                onChangeText={f.set}
                multiline={f.multi}
                textAlignVertical={f.multi ? 'top' : 'auto'}
              />
            </View>
          ))}
          <PrimaryButton
            label="Guardar receta"
            icon={<Ionicons name="add-circle-outline" size={16} color="#fff" />}
            onPress={createRecipe}
            gradient={themeColors.gradients.gold}
            style={ws.primaryBtn}
          />
        </Section>
        ) : null}

        {/* Saved plans */}
        {nutriModules.plans !== false && plans.length > 0 && (
          <Section title={`Planes guardados (${plans.length})`} icon="document-text-outline" themeColors={themeColors} isDark={isDark}>
            {plans.map((plan) => (
              <AppCard key={plan.id} style={ws.savedCard}>
                <View style={ws.savedCardHeader}>
                  <Text style={ws.savedCardTitle}>{plan.title}</Text>
                  <View style={[ws.statusBadge, plan.status === 'active' && ws.statusActive]}>
                    <Text style={[ws.statusText, plan.status === 'active' && ws.statusTextActive]}>{plan.status}</Text>
                  </View>
                </View>
                {plan.content ? <Text style={ws.savedCardContent} numberOfLines={3}>{plan.content}</Text> : null}
                <View style={ws.savedCardActions}>
                  <ActionPressable style={[ws.inlineBtn, { borderColor: themeColors.primary }]} onPress={() => loadPlanVersions(plan.id)} activeOpacity={0.85} focusBorderColor={focusBorderColor}>
                    <Ionicons name="git-branch-outline" size={13} color={themeColors.primary} />
                    <Text style={[ws.inlineBtnText, { color: themeColors.primary }]}>Versiones</Text>
                  </ActionPressable>
                  <ActionPressable style={[ws.inlineBtn, { borderColor: themeColors.primary }]} onPress={() => downloadPlanPdf(plan)} activeOpacity={0.85} focusBorderColor={focusBorderColor}>
                    <Ionicons name="download-outline" size={13} color={themeColors.primary} />
                    <Text style={[ws.inlineBtnText, { color: themeColors.primary }]}>PDF</Text>
                  </ActionPressable>
                </View>
              </AppCard>
            ))}
            {planVersions.length > 0 ? (
              <View style={ws.versionsCard}>
                <Text style={ws.versionsTitle}>Versiones del plan</Text>
                {planVersions.map((v) => (
                  <Text key={v.id} style={ws.versionItem}>
                    v{v.version_number} · {v.source}{v.model ? ` · ${v.model}` : ''}
                  </Text>
                ))}
              </View>
            ) : null}
          </Section>
        )}

        {/* Saved recipes */}
        {nutriModules.recipes !== false && recipes.length > 0 && (
          <Section title={`Recetas guardadas (${recipes.length})`} icon="fast-food-outline" themeColors={themeColors} isDark={isDark}>
            {recipes.map((recipe) => (
              <AppCard key={recipe.id} style={ws.savedCard}>
                <Text style={ws.savedCardTitle}>{recipe.title}</Text>
                <ActionPressable style={[ws.inlineBtn, { borderColor: themeColors.primary }]} onPress={() => downloadRecipePdf(recipe)} activeOpacity={0.85} focusBorderColor={focusBorderColor}>
                  <Ionicons name="download-outline" size={13} color={themeColors.primary} />
                  <Text style={[ws.inlineBtnText, { color: themeColors.primary }]}>PDF</Text>
                </ActionPressable>
              </AppCard>
            ))}
          </Section>
        )}

        {/* Anamnesis */}
        {nutriModules.anamnesis !== false ? (
        <Section title="Anamnesis del Paciente" icon="clipboard-outline" themeColors={themeColors} isDark={isDark}>
          {!anamnesis ? (
            <EmptyState
              icon="document-text-outline"
              title="Sin anamnesis"
              description={`Enviá una solicitud para que ${patient?.name || 'el paciente'} complete su historial nutricional.`}
              ctaLabel={anamnesisLoading ? 'Enviando...' : 'Enviar solicitud de anamnesis'}
              onCta={anamnesisLoading ? undefined : sendAnamnesisRequest}
              secondaryLabel="Ver pacientes"
              onSecondary={() => navigation.navigate('NutritionistPatients')}
              style={ws.anamnesisEmpty}
            />
          ) : anamnesis.status === 'pending' ? (
            <View style={ws.anamnesisEmpty}>
              <View style={ws.anamnesisStatusBadge}>
                <Ionicons name="time-outline" size={14} color="#D97706" />
                <Text style={ws.anamnesisStatusText}>Esperando respuesta del paciente</Text>
              </View>
              <Text style={ws.anamnesisEmptyText}>
                La solicitud fue enviada. El paciente aún no completó la anamnesis.
              </Text>
              <PrimaryButton
                label={anamnesisLoading ? 'Reenviando...' : 'Reenviar solicitud'}
                icon={<Ionicons name="mail-outline" size={16} color="#fff" />}
                onPress={anamnesisLoading ? undefined : sendAnamnesisRequest}
                disabled={anamnesisLoading}
                gradient={themeColors.gradients.teal}
                style={ws.anamnesisPendingCta}
              />
            </View>
          ) : (
            <View>
              <View style={ws.anamnesisCompletedBadge}>
                <Ionicons name="checkmark-circle-outline" size={14} color="#16A34A" />
                <Text style={ws.anamnesisCompletedText}>Anamnesis completada por el paciente</Text>
              </View>
              {[
                { label: 'Motivo de consulta', value: anamnesis.motivo_consulta },
                { label: 'Antecedentes personales', value: anamnesis.antecedentes_personales },
                { label: 'Medicamentos', value: anamnesis.medicamentos },
                { label: 'Alergias e intolerancias', value: anamnesis.alergias_intolerancias },
                { label: 'Restricciones alimentarias', value: anamnesis.restricciones_alimentarias },
                { label: 'Actividad física', value: anamnesis.actividad_fisica },
                { label: 'Nivel de estrés', value: anamnesis.nivel_estres },
                { label: 'Horas de sueño', value: anamnesis.horas_sueno },
                { label: 'Comidas por día', value: anamnesis.comidas_por_dia },
                { label: 'Peso actual / deseado', value: anamnesis.peso_actual ? `${anamnesis.peso_actual} kg / ${anamnesis.peso_deseado || '-'} kg` : null },
                { label: 'Observaciones del paciente', value: anamnesis.observaciones_paciente },
              ]
                .filter((f) => f.value)
                .map((f) => (
                  <View key={f.label} style={[ws.anamnesisField, { borderBottomColor: themeColors.border }]}>
                    <Text style={[ws.anamnesisFieldLabel, { color: themeColors.gray }]}>{f.label}</Text>
                    <Text style={[ws.anamnesisFieldValue, { color: themeColors.dark }]}>{f.value}</Text>
                  </View>
                ))}
            </View>
          )}
        </Section>
        ) : null}

      </ScrollView>

      {/* Modals */}
      <TemplateModal
        visible={showTemplateModal}
        onClose={() => setShowTemplateModal(false)}
        templates={templates}
        onUse={handleUseTemplate}
        onDelete={handleDeleteTemplate}
        onCreateNew={() => { setShowTemplateModal(false); setShowCreateModal(true); }}
        themeColors={themeColors}
        isDark={isDark}
        focusBorderColor={focusBorderColor}
      />
      <CreateTemplateModal
        visible={showCreateModal}
        onClose={() => { setShowCreateModal(false); setShowTemplateModal(true); }}
        onSave={handleSaveNewTemplate}
        themeColors={themeColors}
        focusBorderColor={focusBorderColor}
      />
    </SafeAreaView>
  );
}

// ─────────────────────────────────────────────
// Styles
// ─────────────────────────────────────────────
const ws = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  errorWrap: { flex: 1, paddingHorizontal: 16, justifyContent: 'center' },
  content: { paddingBottom: 40 },

  // Header
  header: { paddingTop: 24, paddingBottom: 24, paddingHorizontal: 20, overflow: 'hidden' },
  hCircle1: { position: 'absolute', width: 180, height: 180, borderRadius: 90, backgroundColor: 'rgba(255,255,255,0.08)', top: -50, right: -40 },
  headerInner: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatarWrap: { width: 52, height: 52, borderRadius: 17, backgroundColor: 'rgba(255,255,255,0.25)', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  avatarText: { fontSize: 24, fontWeight: '900', color: '#fff' },
  headerInfo: { flex: 1 },
  headerName: { fontSize: 20, fontWeight: '900', color: '#fff' },
  headerSub: { fontSize: 13, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
  pdfHeaderBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: radius.lg, paddingHorizontal: 12, paddingVertical: 8 },
  pdfHeaderText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  flowHint: { marginTop: 10, alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: radius.full, paddingHorizontal: 10, paddingVertical: 5 },
  flowHintText: { color: 'rgba(255,255,255,0.92)', fontSize: 11, fontWeight: '700' },
  backHint: { marginTop: 6, fontSize: 12, color: 'rgba(255,255,255,0.9)' },

  // Section
  section: { marginHorizontal: 16, marginTop: 20, padding: 14 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  sectionIconWrap: { width: 32, height: 32, borderRadius: 10, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: colors.dark },

  // Quick actions
  quickActionsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  quickActionBtn: { flexBasis: '47%', flexGrow: 1, alignItems: 'center', gap: 6, padding: 14, borderRadius: radius.md, borderWidth: 1 },
  quickActionLabel: { fontSize: 13, fontWeight: '600', textAlign: 'center' },

  // Fields
  fieldWrap: { marginBottom: 10 },
  fieldLabel: { fontSize: 12, fontWeight: '700', color: colors.gray, textTransform: 'uppercase', letterSpacing: 0.4, marginBottom: 6 },
  input: {
    backgroundColor: colors.white, borderWidth: 1.5, borderColor: colors.border,
    borderRadius: radius.lg, padding: 12, fontSize: 14, color: colors.dark, ...shadows.sm,
  },
  multiline: { minHeight: 90, textAlignVertical: 'top' },
  multilineSmall: { minHeight: 70, textAlignVertical: 'top' },
  multilineLarge: { minHeight: 200, textAlignVertical: 'top' },

  // Buttons
  primaryBtn: { marginTop: 6 },

  // Template button
  templateBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: colors.primaryLight, borderRadius: radius.lg,
    paddingHorizontal: 14, paddingVertical: 11, marginBottom: 12,
  },
  templateBtnText: { flex: 1, color: colors.primary, fontWeight: '700', fontSize: 14 },
  templateCount: { width: 22, height: 22, borderRadius: 11, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  templateCountText: { color: '#fff', fontSize: 11, fontWeight: '900' },

  // AI assistant card
  assistantCard: { backgroundColor: '#F5F3FF', borderRadius: radius.lg, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: '#DDD6FE' },
  assistantHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 10 },
  assistantTitle: { fontSize: 13, fontWeight: '800', color: '#7C3AED' },
  assistantBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', marginTop: 8, borderWidth: 1.5, borderColor: '#7C3AED', borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 7 },
  assistantBtnText: { color: '#7C3AED', fontWeight: '700', fontSize: 13 },

  // Saved cards
  savedCard: { backgroundColor: colors.white, borderRadius: radius.lg, padding: 14, marginBottom: 8 },
  savedCardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  savedCardTitle: { fontSize: 14, fontWeight: '800', color: colors.dark, flex: 1 },
  savedCardContent: { fontSize: 13, color: colors.darkMid, lineHeight: 19, marginTop: 4, marginBottom: 8 },
  savedCardActions: { flexDirection: 'row', gap: 8 },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.full, backgroundColor: colors.border },
  statusActive: { backgroundColor: colors.primaryLight },
  statusText: { fontSize: 11, fontWeight: '700', color: colors.gray },
  statusTextActive: { color: colors.primary },
  inlineBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1.5, borderColor: colors.primary, borderRadius: radius.md, paddingHorizontal: 10, paddingVertical: 6 },
  inlineBtnText: { color: colors.primary, fontWeight: '700', fontSize: 12 },

  versionsCard: { backgroundColor: colors.background, borderRadius: radius.lg, padding: 12, marginTop: 4, borderWidth: 1, borderColor: colors.border },
  versionsTitle: { fontSize: 13, fontWeight: '700', color: colors.dark, marginBottom: 6 },
  versionItem: { fontSize: 12, color: colors.gray, marginBottom: 3 },
  // Anamnesis styles
  anamnesisEmpty: { alignItems: 'center', paddingVertical: 16, gap: 8 },
  anamnesisEmptyTitle: { fontSize: 15, fontWeight: '800', color: colors.dark },
  anamnesisEmptyText: { fontSize: 13, color: colors.gray, textAlign: 'center', lineHeight: 19, marginBottom: 4 },
  anamnesisPendingCta: { marginTop: 6, width: '100%' },
  anamnesisStatusBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#FEF3C7', borderRadius: radius.full, paddingHorizontal: 12, paddingVertical: 6, alignSelf: 'center', marginBottom: 8 },
  anamnesisStatusText: { fontSize: 13, color: '#D97706', fontWeight: '700' },
  anamnesisCompletedBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#DCFCE7', borderRadius: radius.full, paddingHorizontal: 12, paddingVertical: 6, alignSelf: 'flex-start', marginBottom: 12 },
  anamnesisCompletedText: { fontSize: 13, color: '#16A34A', fontWeight: '700' },
  anamnesisField: { marginBottom: 10, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: colors.border },
  anamnesisFieldLabel: { fontSize: 11, fontWeight: '700', color: colors.gray, textTransform: 'uppercase', letterSpacing: 0.4, marginBottom: 3 },
  anamnesisFieldValue: { fontSize: 14, color: colors.dark, lineHeight: 20 },

  // Clinical notes
  noteInputWrap: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  noteInputActions: { flexDirection: 'column', gap: 6, paddingTop: 4 },
  noteActionBtn: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5 },
  emptyNotesText: { fontSize: 13, textAlign: 'center', paddingVertical: 12, fontStyle: 'italic' },
  noteCard: { borderWidth: 1, borderRadius: radius.lg, padding: 12, gap: 8, marginBottom: 6 },
  noteContent: { fontSize: 14, lineHeight: 20 },
  noteMeta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  noteDate: { fontSize: 11 },
  noteActions: { flexDirection: 'row', gap: 6 },
  noteIconBtn: { padding: 4 },
});

const modal = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 16, backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.border },
  title: { fontSize: 18, fontWeight: '900', color: colors.dark },
  closeBtn: { width: 36, height: 36, borderRadius: 12, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' },
  list: { padding: 16, paddingBottom: 40, gap: 10 },
  newBtn: { borderRadius: radius.lg, overflow: 'hidden', marginBottom: 4 },
  card: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, backgroundColor: colors.white, borderRadius: radius.xl, padding: 14 },
  cardIconWrap: { width: 40, height: 40, borderRadius: 13, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  cardInfo: { flex: 1 },
  cardName: { fontSize: 15, fontWeight: '800', color: colors.dark, marginBottom: 3 },
  cardPreview: { fontSize: 12, color: colors.gray, lineHeight: 17 },
  cardActions: { gap: 6, alignItems: 'flex-end' },
  useBtn: { backgroundColor: colors.primary, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 7 },
  useBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  deleteBtn: { width: 30, height: 30, borderRadius: 10, backgroundColor: '#FEF2F2', alignItems: 'center', justifyContent: 'center' },
  empty: { alignItems: 'center', paddingVertical: 32, gap: 8 },
  emptyText: { color: colors.gray, fontSize: 14, textAlign: 'center' },
});

const createStyles = StyleSheet.create({
  label: { fontSize: 13, fontWeight: '700', color: colors.dark, marginBottom: 6, marginTop: 8 },
  hint: { fontSize: 12, color: colors.gray, marginBottom: 8 },
  input: {
    backgroundColor: colors.white, borderWidth: 1.5, borderColor: colors.border,
    borderRadius: radius.lg, padding: 12, fontSize: 14, color: colors.dark, ...shadows.sm,
  },
  large: { minHeight: 200, textAlignVertical: 'top' },
  saveBtn: { borderRadius: radius.lg, overflow: 'hidden', marginTop: 16 },
});
