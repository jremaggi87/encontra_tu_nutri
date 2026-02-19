import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { apiRequest } from '../services/api';
import { exportSectionsToPdf } from '../utils/pdfExport';

export default function NutritionistPatientWorkspaceScreen({ route, user }) {
  const patient = route.params?.patient;
  const [record, setRecord] = useState({
    diagnosis: '',
    allergies: '',
    objectives: '',
    notes: '',
  });
  const [planTitle, setPlanTitle] = useState('');
  const [planContent, setPlanContent] = useState('');
  const [assistantInstructions, setAssistantInstructions] = useState('');
  const [assistantMeta, setAssistantMeta] = useState({
    source: 'manual',
    model: null,
    prompt: null,
  });
  const [recipeTitle, setRecipeTitle] = useState('');
  const [recipeIngredients, setRecipeIngredients] = useState('');
  const [recipeInstructions, setRecipeInstructions] = useState('');
  const [plans, setPlans] = useState([]);
  const [recipes, setRecipes] = useState([]);
  const [planVersions, setPlanVersions] = useState([]);

  const loadData = async () => {
    if (!user?.id || !patient?.id) return;
    try {
      const [recordRes, plansRes, recipesRes] = await Promise.all([
        apiRequest(`/nutritionists/${user.id}/patients/${patient.id}/clinical-record`),
        apiRequest(`/nutritionists/${user.id}/patients/${patient.id}/plans`),
        apiRequest(`/nutritionists/${user.id}/patients/${patient.id}/recipes`),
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
      setPlanVersions([]);
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'No se pudo cargar workspace');
    }
  };

  useEffect(() => {
    loadData();
  }, [user?.id, patient?.id]);

  const saveClinicalRecord = async () => {
    try {
      await apiRequest(`/nutritionists/${user.id}/patients/${patient.id}/clinical-record`, {
        method: 'PUT',
        body: JSON.stringify({
          requesterId: user.id,
          ...record,
        }),
      });
      Alert.alert('Listo', 'Historia clínica guardada');
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'No se pudo guardar');
    }
  };

  const generateDraft = async () => {
    try {
      const data = await apiRequest(`/nutritionists/${user.id}/patients/${patient.id}/plan-assistant`, {
        method: 'POST',
        body: JSON.stringify({
          requesterId: user.id,
          extraInstructions: assistantInstructions.trim() || null,
        }),
      });
      if (data?.draft) {
        setPlanTitle(data.draft.title || '');
        setPlanContent(data.draft.content || '');
        setAssistantMeta({
          source: data.draft.source || 'manual',
          model: data.draft.model || null,
          prompt: data.draft.prompt || null,
        });
      }
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'No se pudo generar borrador');
    }
  };

  const createPlan = async () => {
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
      Alert.alert('Listo', 'Plan creado');
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'No se pudo crear plan');
    }
  };

  const createRecipe = async () => {
    try {
      await apiRequest(`/nutritionists/${user.id}/patients/${patient.id}/recipes`, {
        method: 'POST',
        body: JSON.stringify({
          requesterId: user.id,
          title: recipeTitle,
          ingredients: recipeIngredients,
          instructions: recipeInstructions,
        }),
      });
      setRecipeTitle('');
      setRecipeIngredients('');
      setRecipeInstructions('');
      await loadData();
      Alert.alert('Listo', 'Receta creada');
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'No se pudo crear receta');
    }
  };

  const loadPlanVersions = async (planId) => {
    try {
      const data = await apiRequest(
        `/nutrition-plans/${planId}/versions?requesterId=${encodeURIComponent(user.id)}`
      );
      setPlanVersions(data.versions || []);
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'No se pudieron cargar versiones');
    }
  };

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
    } catch (error) {
      Alert.alert('PDF', error instanceof Error ? error.message : 'No se pudo descargar el PDF');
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
          {
            heading: 'Planes registrados',
            body:
              plans.length > 0
                ? plans.map((plan, index) => `${index + 1}. ${plan.title} (${plan.status})`).join('\n')
                : 'Sin planes',
          },
          {
            heading: 'Recetas registradas',
            body:
              recipes.length > 0
                ? recipes.map((recipe, index) => `${index + 1}. ${recipe.title}`).join('\n')
                : 'Sin recetas',
          },
        ],
      });
    } catch (error) {
      Alert.alert('PDF', error instanceof Error ? error.message : 'No se pudo descargar el PDF');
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
    } catch (error) {
      Alert.alert('PDF', error instanceof Error ? error.message : 'No se pudo descargar el PDF');
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Paciente: {patient?.name || '-'}</Text>

      <Text style={styles.section}>Historia Clínica Electrónica</Text>
      <TextInput style={styles.input} placeholder="Diagnóstico" value={record.diagnosis} onChangeText={(value) => setRecord((prev) => ({ ...prev, diagnosis: value }))} />
      <TextInput style={styles.input} placeholder="Alergias" value={record.allergies} onChangeText={(value) => setRecord((prev) => ({ ...prev, allergies: value }))} />
      <TextInput style={styles.input} placeholder="Objetivos" value={record.objectives} onChangeText={(value) => setRecord((prev) => ({ ...prev, objectives: value }))} />
      <TextInput
        style={[styles.input, styles.multiline]}
        placeholder="Notas clínicas"
        value={record.notes}
        onChangeText={(value) => setRecord((prev) => ({ ...prev, notes: value }))}
        multiline
      />
      <TouchableOpacity style={styles.primaryBtn} onPress={saveClinicalRecord}>
        <Text style={styles.btnText}>Guardar historia clínica</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.secondaryBtn} onPress={downloadClinicalRecordPdf}>
        <Text style={styles.secondaryText}>Descargar historial en PDF</Text>
      </TouchableOpacity>

      <Text style={styles.section}>Asistente para Plan Nutricional</Text>
      <TextInput
        style={[styles.input, styles.multiline]}
        placeholder="Instrucciones extra para el asistente (opcional)"
        value={assistantInstructions}
        onChangeText={setAssistantInstructions}
        multiline
      />
      <TouchableOpacity style={styles.secondaryBtn} onPress={generateDraft}>
        <Text style={styles.secondaryText}>Generar borrador con asistente</Text>
      </TouchableOpacity>
      <TextInput style={styles.input} placeholder="Título del plan" value={planTitle} onChangeText={setPlanTitle} />
      <TextInput
        style={[styles.input, styles.multilineLarge]}
        placeholder="Contenido del plan"
        value={planContent}
        onChangeText={setPlanContent}
        multiline
      />
      <TouchableOpacity style={styles.primaryBtn} onPress={createPlan}>
        <Text style={styles.btnText}>Guardar plan</Text>
      </TouchableOpacity>

      <Text style={styles.section}>Recetas</Text>
      <TextInput style={styles.input} placeholder="Título receta" value={recipeTitle} onChangeText={setRecipeTitle} />
      <TextInput
        style={[styles.input, styles.multiline]}
        placeholder="Ingredientes"
        value={recipeIngredients}
        onChangeText={setRecipeIngredients}
        multiline
      />
      <TextInput
        style={[styles.input, styles.multiline]}
        placeholder="Instrucciones"
        value={recipeInstructions}
        onChangeText={setRecipeInstructions}
        multiline
      />
      <TouchableOpacity style={styles.primaryBtn} onPress={createRecipe}>
        <Text style={styles.btnText}>Guardar receta</Text>
      </TouchableOpacity>

      <Text style={styles.section}>Planes guardados</Text>
      {plans.map((plan) => (
        <View key={plan.id} style={styles.card}>
          <Text style={styles.cardTitle}>{plan.title}</Text>
          <Text style={styles.cardMeta}>Estado: {plan.status}</Text>
          <View style={styles.inlineRow}>
            <TouchableOpacity style={styles.inlineBtn} onPress={() => loadPlanVersions(plan.id)}>
              <Text style={styles.inlineBtnText}>Ver versiones</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.inlineBtn} onPress={() => downloadPlanPdf(plan)}>
              <Text style={styles.inlineBtnText}>PDF</Text>
            </TouchableOpacity>
          </View>
        </View>
      ))}
      {planVersions.length > 0 ? (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Versiones del plan</Text>
          {planVersions.map((version) => (
            <Text key={version.id} style={styles.cardMeta}>
              v{version.version_number} · {version.source}
              {version.model ? ` · ${version.model}` : ''}
            </Text>
          ))}
        </View>
      ) : null}

      <Text style={styles.section}>Recetas guardadas</Text>
      {recipes.map((recipe) => (
        <View key={recipe.id} style={styles.card}>
          <Text style={styles.cardTitle}>{recipe.title}</Text>
          <TouchableOpacity style={styles.inlineBtn} onPress={() => downloadRecipePdf(recipe)}>
            <Text style={styles.inlineBtnText}>PDF</Text>
          </TouchableOpacity>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, backgroundColor: '#fff', padding: 16 },
  title: { fontSize: 24, fontWeight: '800', color: '#2E8B57', marginBottom: 10 },
  section: { fontSize: 17, fontWeight: '700', color: '#2E8B57', marginTop: 14, marginBottom: 8 },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
  },
  multiline: { minHeight: 90, textAlignVertical: 'top' },
  multilineLarge: { minHeight: 160, textAlignVertical: 'top' },
  primaryBtn: {
    backgroundColor: '#2E8B57',
    borderRadius: 10,
    padding: 12,
    alignItems: 'center',
  },
  secondaryBtn: {
    borderWidth: 1,
    borderColor: '#1f7a8c',
    borderRadius: 10,
    padding: 10,
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 10,
  },
  secondaryText: { color: '#1f7a8c', fontWeight: '700' },
  btnText: { color: '#fff', fontWeight: '700' },
  card: {
    borderWidth: 1,
    borderColor: '#e4e4e4',
    borderRadius: 10,
    padding: 10,
    marginBottom: 8,
  },
  cardTitle: { color: '#2E8B57', fontWeight: '700' },
  cardMeta: { color: '#666', marginTop: 4 },
  inlineRow: {
    marginTop: 8,
    flexDirection: 'row',
    gap: 8,
  },
  inlineBtn: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: '#1f7a8c',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  inlineBtnText: {
    color: '#1f7a8c',
    fontWeight: '700',
    fontSize: 12,
  },
});
