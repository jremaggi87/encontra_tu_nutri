import React, { useCallback, useState } from 'react';
import {
  Alert,
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { apiRequest } from '../services/api';

export default function NutritionistPatientsScreen({ user }) {
  const navigation = useNavigation();
  const [patients, setPatients] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [filters, setFilters] = useState({
    q: '',
    gender: '',
    patientInsurance: '',
    searchGoal: '',
    minAge: '',
    maxAge: '',
  });

  const buildQuery = () => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      const normalized = typeof value === 'string' ? value.trim() : '';
      if (normalized) {
        params.set(key, normalized);
      }
    });
    const query = params.toString();
    return query ? `?${query}` : '';
  };

  const loadPatients = async () => {
    if (user?.userType !== 'nutritionist') return;
    setIsLoading(true);
    try {
      const data = await apiRequest(`/nutritionists/${user.id}/patients${buildQuery()}`);
      setPatients(data.patients || []);
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'No se pudieron cargar pacientes');
    } finally {
      setIsLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadPatients();
    }, [user?.id, user?.userType])
  );

  const clearFilters = () => {
    setFilters({
      q: '',
      gender: '',
      patientInsurance: '',
      searchGoal: '',
      minAge: '',
      maxAge: '',
    });
    setTimeout(() => {
      loadPatients();
    }, 0);
  };

  if (user?.userType !== 'nutritionist') {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Mis Pacientes</Text>
        <Text style={styles.empty}>Esta pantalla es solo para nutricionistas.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Mis Pacientes</Text>
      <Text style={styles.subtitle}>Búsqueda y filtrado</Text>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filtersRow}>
        <TextInput
          style={[styles.input, styles.searchInput]}
          placeholder="Buscar por nombre o email"
          value={filters.q}
          onChangeText={(value) => setFilters((prev) => ({ ...prev, q: value }))}
        />
        <TextInput
          style={[styles.input, styles.smallInput]}
          placeholder="Género"
          value={filters.gender}
          onChangeText={(value) => setFilters((prev) => ({ ...prev, gender: value }))}
        />
        <TextInput
          style={[styles.input, styles.mediumInput]}
          placeholder="Obra social"
          value={filters.patientInsurance}
          onChangeText={(value) => setFilters((prev) => ({ ...prev, patientInsurance: value }))}
        />
        <TextInput
          style={[styles.input, styles.mediumInput]}
          placeholder="Objetivo"
          value={filters.searchGoal}
          onChangeText={(value) => setFilters((prev) => ({ ...prev, searchGoal: value }))}
        />
        <TextInput
          style={[styles.input, styles.ageInput]}
          placeholder="Edad min"
          value={filters.minAge}
          onChangeText={(value) => setFilters((prev) => ({ ...prev, minAge: value }))}
          keyboardType="numeric"
        />
        <TextInput
          style={[styles.input, styles.ageInput]}
          placeholder="Edad max"
          value={filters.maxAge}
          onChangeText={(value) => setFilters((prev) => ({ ...prev, maxAge: value }))}
          keyboardType="numeric"
        />
      </ScrollView>

      <View style={styles.actions}>
        <TouchableOpacity style={styles.primaryBtn} onPress={loadPatients}>
          <Text style={styles.btnText}>Aplicar filtros</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.secondaryBtn} onPress={clearFilters}>
          <Text style={styles.secondaryText}>Limpiar</Text>
        </TouchableOpacity>
      </View>

      {isLoading ? <Text style={styles.loading}>Cargando...</Text> : null}
      <FlatList
        data={patients}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.card}
            onPress={() =>
              navigation.navigate('NutritionistPatientWorkspace', {
                patient: item,
              })
            }
          >
            <Text style={styles.name}>{item.name}</Text>
            <Text style={styles.text}>{item.email}</Text>
            <Text style={styles.meta}>
              {item.age ? `${item.age} años` : 'Edad s/d'} · {item.gender || 'Género s/d'}
            </Text>
            <Text style={styles.meta}>
              OS: {item.patientInsurance || 'Sin dato'} · Objetivo: {item.searchGoal || 'Sin dato'}
            </Text>
            <Text style={styles.link}>Abrir historia clínica, plan y recetas</Text>
          </TouchableOpacity>
        )}
        ListEmptyComponent={<Text style={styles.empty}>No hay pacientes con los filtros elegidos.</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', padding: 16 },
  title: { fontSize: 26, fontWeight: '800', color: '#2E8B57' },
  subtitle: { color: '#5d6b63', marginTop: 4, marginBottom: 10 },
  filtersRow: { gap: 8, paddingBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: '#dce7e1',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    backgroundColor: '#fff',
  },
  searchInput: { minWidth: 220 },
  smallInput: { minWidth: 120 },
  mediumInput: { minWidth: 160 },
  ageInput: { minWidth: 95 },
  actions: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  primaryBtn: {
    backgroundColor: '#2E8B57',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  btnText: { color: '#fff', fontWeight: '700' },
  secondaryBtn: {
    borderWidth: 1,
    borderColor: '#2E8B57',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  secondaryText: { color: '#2E8B57', fontWeight: '700' },
  loading: { color: '#666', marginBottom: 8 },
  card: {
    borderWidth: 1,
    borderColor: '#e4e4e4',
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
  },
  name: { fontSize: 18, fontWeight: '700', color: '#2E8B57' },
  text: { marginTop: 4, color: '#444' },
  meta: { marginTop: 4, color: '#54635b', fontSize: 12 },
  link: { marginTop: 8, color: '#1f7a8c', fontWeight: '700' },
  empty: { color: '#777', textAlign: 'center', marginTop: 20 },
});
