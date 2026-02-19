import React, { useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { apiRequest } from '../services/api';
import { INSURANCE_OPTIONS } from '../services/insuranceOptions';

export default function DiscoverScreen({ user, navigation }) {
  const [location, setLocation] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [receivesInsurance, setReceivesInsurance] = useState('any');
  const [insuranceProvider, setInsuranceProvider] = useState('any');
  const [nutritionists, setNutritionists] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  const loadNutritionists = async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (location.trim()) params.set('location', location.trim());
      if (specialty.trim()) params.set('specialty', specialty.trim());
      if (maxPrice.trim()) params.set('maxPrice', maxPrice.trim());
      if (receivesInsurance !== 'any') params.set('receivesInsurance', receivesInsurance);
      if (insuranceProvider !== 'any') params.set('insuranceProvider', insuranceProvider);
      if (user?.userType === 'patient' && user?.id) params.set('patientId', user.id);

      const query = params.toString() ? `?${params.toString()}` : '';
      const data = await apiRequest(`/nutritionists/search${query}`);
      setNutritionists(data.nutritionists || []);
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'No se pudo buscar');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadNutritionists();
  }, []);

  const handleMatch = async (nutritionistId) => {
    try {
      await apiRequest('/matches/invite', {
        method: 'POST',
        body: JSON.stringify({
          patientId: user.id,
          nutritionistId,
        }),
      });
      Alert.alert('Listo', 'Invitación enviada al nutricionista');
    } catch (error) {
      if (error?.status === 409) {
        Alert.alert('Info', 'Ya habías enviado una invitación pendiente a este nutricionista.');
        return;
      }
      Alert.alert('Error', error instanceof Error ? error.message : 'No se pudo enviar match');
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Buscar Nutricionistas</Text>

      <TextInput style={styles.input} placeholder="Ubicación" value={location} onChangeText={setLocation} />
      <TextInput style={styles.input} placeholder="Especialidad" value={specialty} onChangeText={setSpecialty} />
      <TextInput
        style={styles.input}
        placeholder="Precio máximo"
        value={maxPrice}
        onChangeText={setMaxPrice}
        keyboardType="decimal-pad"
      />

      <Text style={styles.label}>¿Recibe obra social/prepaga?</Text>
      <View style={styles.filterRow}>
        {[
          { key: 'any', label: 'Cualquiera' },
          { key: 'true', label: 'Sí' },
          { key: 'false', label: 'No' },
        ].map((option) => (
          <TouchableOpacity
            key={option.key}
            style={[styles.filterButton, receivesInsurance === option.key && styles.filterButtonActive]}
            onPress={() => setReceivesInsurance(option.key)}
          >
            <Text
              style={[styles.filterButtonText, receivesInsurance === option.key && styles.filterButtonTextActive]}
            >
              {option.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>Obra social/prepaga específica</Text>
      <View style={styles.filterRowWrap}>
        {['any', ...INSURANCE_OPTIONS].map((option) => (
          <TouchableOpacity
            key={option}
            style={[styles.filterButton, insuranceProvider === option && styles.filterButtonActive]}
            onPress={() => setInsuranceProvider(option)}
          >
            <Text
              style={[styles.filterButtonText, insuranceProvider === option && styles.filterButtonTextActive]}
            >
              {option === 'any' ? 'Cualquiera' : option}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity style={styles.searchButton} onPress={loadNutritionists} disabled={isLoading}>
        <Text style={styles.searchButtonText}>{isLoading ? 'Buscando...' : 'Buscar'}</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.mapButton}
        onPress={() => navigation.navigate('NutritionistsMap')}
      >
        <Text style={styles.mapButtonText}>Ver en mapa</Text>
      </TouchableOpacity>

      {user?.userType === 'patient' ? (
        <TouchableOpacity
          style={styles.recommendedButton}
          onPress={() => navigation.navigate('RecommendedNutritionists')}
        >
          <Text style={styles.recommendedButtonText}>Ver más adecuado (Tinder)</Text>
        </TouchableOpacity>
      ) : null}

      <FlatList
        data={nutritionists}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.name}>{item.name}</Text>
            {typeof item.compatibilityScore === 'number' ? (
              <Text style={styles.compatibility}>{item.compatibilityScore}% compatibilidad</Text>
            ) : null}
            <Text style={styles.text}>Especialidad: {item.specialty || 'No especificada'}</Text>
            <Text style={styles.text}>Dirección: {item.address || 'No especificada'}</Text>
            <Text style={styles.text}>Precio: {item.consultationPrice ?? '-'} </Text>
            <Text style={styles.text}>
              Coberturas: {Array.isArray(item.insuranceOptions) && item.insuranceOptions.length > 0 ? item.insuranceOptions.join(', ') : 'Solo particular'}
            </Text>
            <TouchableOpacity style={styles.matchButton} onPress={() => handleMatch(item.id)}>
              <Text style={styles.matchButtonText}>Match</Text>
            </TouchableOpacity>
            {item.isMatched ? (
              <TouchableOpacity
                style={styles.scheduleButton}
                onPress={() => navigation.navigate('ScheduleAppointment', { nutritionist: item })}
              >
                <Text style={styles.scheduleButtonText}>Agendar turno</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        )}
        ListEmptyComponent={<Text style={styles.empty}>No se encontraron nutricionistas.</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', padding: 16 },
  title: { fontSize: 26, fontWeight: '700', color: '#2E8B57', marginBottom: 12 },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    padding: 12,
    fontSize: 16,
    marginBottom: 10,
  },
  label: { marginTop: 4, marginBottom: 8, color: '#444' },
  filterRow: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  filterRowWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 },
  filterButton: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  filterButtonActive: { backgroundColor: '#E8F5E9', borderColor: '#2E8B57' },
  filterButtonText: { color: '#666' },
  filterButtonTextActive: { color: '#2E8B57', fontWeight: '700' },
  searchButton: {
    backgroundColor: '#2E8B57',
    borderRadius: 10,
    padding: 12,
    alignItems: 'center',
    marginBottom: 10,
  },
  searchButtonText: { color: '#fff', fontWeight: '700' },
  mapButton: {
    borderColor: '#2E8B57',
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    alignItems: 'center',
    marginBottom: 12,
  },
  mapButtonText: {
    color: '#2E8B57',
    fontWeight: '700',
  },
  recommendedButton: {
    borderColor: '#1f7a8c',
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    alignItems: 'center',
    marginBottom: 12,
  },
  recommendedButtonText: {
    color: '#1f7a8c',
    fontWeight: '700',
  },
  list: { paddingBottom: 16 },
  card: {
    borderWidth: 1,
    borderColor: '#e4e4e4',
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
  },
  name: { fontSize: 18, fontWeight: '700', color: '#2E8B57' },
  compatibility: { color: '#0b6b3a', fontWeight: '800', marginTop: 4 },
  text: { color: '#444', marginTop: 3 },
  matchButton: {
    marginTop: 10,
    backgroundColor: '#2E8B57',
    borderRadius: 8,
    padding: 10,
    alignItems: 'center',
  },
  matchButtonText: { color: '#fff', fontWeight: '700' },
  scheduleButton: {
    marginTop: 8,
    backgroundColor: '#1f7a8c',
    borderRadius: 8,
    padding: 10,
    alignItems: 'center',
  },
  scheduleButtonText: {
    color: '#fff',
    fontWeight: '700',
  },
  empty: { color: '#777', textAlign: 'center', marginTop: 20 },
});
