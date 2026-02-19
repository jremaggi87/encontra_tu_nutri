import React, { useCallback, useState } from 'react';
import { Alert, FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { apiRequest } from '../services/api';
import { exportSectionsToPdf } from '../utils/pdfExport';

export default function PatientPlansRecipesScreen({ user }) {
  const [plans, setPlans] = useState([]);
  const [recipes, setRecipes] = useState([]);

  const loadData = async () => {
    if (user?.userType !== 'patient') return;
    try {
      const [plansRes, recipesRes] = await Promise.all([
        apiRequest(`/patients/${user.id}/plans`),
        apiRequest(`/patients/${user.id}/recipes`),
      ]);
      setPlans(plansRes.plans || []);
      setRecipes(recipesRes.recipes || []);
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'No se pudo cargar contenido');
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [user?.id, user?.userType])
  );

  const downloadPlanPdf = async (plan) => {
    try {
      await exportSectionsToPdf({
        fileName: `plan-${plan.title || plan.id}`,
        title: `Plan nutricional: ${plan.title || 'Sin título'}`,
        sections: [
          { heading: 'Estado', body: plan.status || '-' },
          { heading: 'Contenido', body: plan.content || '-' },
        ],
      });
    } catch (error) {
      Alert.alert('PDF', error instanceof Error ? error.message : 'No se pudo descargar el PDF');
    }
  };

  const downloadRecipePdf = async (recipe) => {
    try {
      await exportSectionsToPdf({
        fileName: `receta-${recipe.title || recipe.id}`,
        title: `Receta: ${recipe.title || 'Sin título'}`,
        sections: [
          { heading: 'Ingredientes', body: recipe.ingredients || '-' },
          { heading: 'Instrucciones', body: recipe.instructions || '-' },
        ],
      });
    } catch (error) {
      Alert.alert('PDF', error instanceof Error ? error.message : 'No se pudo descargar el PDF');
    }
  };

  if (user?.userType !== 'patient') {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Planes y Recetas</Text>
        <Text style={styles.empty}>Esta pantalla es solo para pacientes.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Mis Planes y Recetas</Text>

      <Text style={styles.section}>Planes nutricionales</Text>
      <FlatList
        data={plans}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{item.title}</Text>
            <Text style={styles.meta}>Estado: {item.status}</Text>
            <Text style={styles.text}>{item.content}</Text>
            <TouchableOpacity style={styles.pdfButton} onPress={() => downloadPlanPdf(item)}>
              <Text style={styles.pdfButtonText}>Descargar PDF</Text>
            </TouchableOpacity>
          </View>
        )}
        ListEmptyComponent={<Text style={styles.empty}>Aún no tienes planes.</Text>}
      />

      <Text style={styles.section}>Recetas</Text>
      <FlatList
        data={recipes}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{item.title}</Text>
            <Text style={styles.meta}>Ingredientes</Text>
            <Text style={styles.text}>{item.ingredients}</Text>
            <Text style={styles.meta}>Instrucciones</Text>
            <Text style={styles.text}>{item.instructions}</Text>
            <TouchableOpacity style={styles.pdfButton} onPress={() => downloadRecipePdf(item)}>
              <Text style={styles.pdfButtonText}>Descargar PDF</Text>
            </TouchableOpacity>
          </View>
        )}
        ListEmptyComponent={<Text style={styles.empty}>Aún no tienes recetas.</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', padding: 16 },
  title: { fontSize: 24, fontWeight: '800', color: '#2E8B57', marginBottom: 8 },
  section: { marginTop: 8, marginBottom: 8, color: '#2E8B57', fontWeight: '700', fontSize: 16 },
  card: {
    borderWidth: 1,
    borderColor: '#e4e4e4',
    borderRadius: 10,
    padding: 10,
    marginBottom: 8,
  },
  cardTitle: { color: '#2E8B57', fontWeight: '700', fontSize: 16 },
  meta: { color: '#666', marginTop: 6, fontWeight: '700' },
  text: { color: '#444', marginTop: 4 },
  pdfButton: {
    marginTop: 10,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: '#2E8B57',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  pdfButtonText: { color: '#2E8B57', fontWeight: '700', fontSize: 12 },
  empty: { color: '#777', textAlign: 'center', marginTop: 14 },
});
