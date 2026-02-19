import React from 'react';
import { Alert, Linking, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { apiRequest } from '../services/api';

export default function NutritionistDetailScreen({ route, user, navigation }) {
  const nutritionist = route.params?.nutritionist;

  if (!nutritionist) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>No se encontró información del nutricionista.</Text>
      </View>
    );
  }

  const handleMatch = async () => {
    if (user?.userType !== 'patient') {
      Alert.alert('Info', 'Solo los pacientes pueden enviar match.');
      return;
    }

    try {
      await apiRequest('/matches/invite', {
        method: 'POST',
        body: JSON.stringify({
          patientId: user.id,
          nutritionistId: nutritionist.id,
        }),
      });
      Alert.alert('Listo', 'Invitación enviada al nutricionista');
    } catch (error) {
      if (error?.status === 409) {
        Alert.alert('Info', 'Ya habías enviado una invitación pendiente a este nutricionista.');
        return;
      }
      Alert.alert('Error', error instanceof Error ? error.message : 'No se pudo enviar invitación');
    }
  };

  const handleDirections = async () => {
    if (
      typeof nutritionist.latitude !== 'number' ||
      typeof nutritionist.longitude !== 'number'
    ) {
      Alert.alert('Sin coordenadas', 'Este nutricionista no tiene ubicación disponible.');
      return;
    }

    const lat = nutritionist.latitude;
    const lng = nutritionist.longitude;
    const url = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
    const canOpen = await Linking.canOpenURL(url);
    if (!canOpen) {
      Alert.alert('Error', 'No se pudo abrir la app de mapas.');
      return;
    }
    await Linking.openURL(url);
  };

  const canSchedule = user?.userType === 'patient' && nutritionist.isMatched === true;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.name}>{nutritionist.name}</Text>
      <Text style={styles.specialty}>{nutritionist.specialty || 'Sin especialidad'}</Text>
      {typeof nutritionist.compatibilityScore === 'number' ? (
        <Text style={styles.compatibility}>
          Compatibilidad estimada: {nutritionist.compatibilityScore}%
        </Text>
      ) : null}

      <View style={styles.card}>
        <Text style={styles.label}>Dirección</Text>
        <Text style={styles.value}>{nutritionist.address || '-'}</Text>

        <Text style={styles.label}>Precio consulta</Text>
        <Text style={styles.value}>${nutritionist.consultationPrice || '-'}</Text>

        <Text style={styles.label}>Obras sociales / prepaga</Text>
        <Text style={styles.value}>
          {Array.isArray(nutritionist.insuranceOptions) && nutritionist.insuranceOptions.length > 0
            ? nutritionist.insuranceOptions.join(', ')
            : 'Solo particular'}
        </Text>

        <Text style={styles.label}>Coordenadas</Text>
        <Text style={styles.value}>
          {nutritionist.latitude ?? '-'}, {nutritionist.longitude ?? '-'}
        </Text>
      </View>

      {user?.userType === 'patient' ? (
        <>
          {canSchedule ? (
            <TouchableOpacity
              style={styles.bookButton}
              onPress={() => navigation.navigate('ScheduleAppointment', { nutritionist })}
            >
              <Text style={styles.bookButtonText}>Pactar turno</Text>
            </TouchableOpacity>
          ) : (
            <Text style={styles.infoText}>
              Debes tener match aceptado para agendar turno con este nutricionista.
            </Text>
          )}

          <TouchableOpacity style={styles.matchButton} onPress={handleMatch}>
            <Text style={styles.matchButtonText}>Enviar Match</Text>
          </TouchableOpacity>
        </>
      ) : null}

      <TouchableOpacity style={styles.directionsButton} onPress={handleDirections}>
        <Text style={styles.directionsButtonText}>Cómo llegar</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#fff',
    padding: 16,
  },
  errorText: {
    color: '#c0392b',
    marginTop: 20,
  },
  name: {
    fontSize: 28,
    fontWeight: '800',
    color: '#2E8B57',
    marginTop: 8,
  },
  specialty: {
    marginTop: 6,
    color: '#4d6155',
    fontSize: 16,
    marginBottom: 14,
  },
  compatibility: {
    marginTop: 4,
    marginBottom: 10,
    color: '#0b6b3a',
    fontWeight: '800',
  },
  card: {
    borderWidth: 1,
    borderColor: '#e1e7e2',
    borderRadius: 12,
    padding: 14,
    backgroundColor: '#f9fcfa',
  },
  label: {
    marginTop: 10,
    color: '#55695f',
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  value: {
    marginTop: 4,
    color: '#233128',
    fontSize: 15,
  },
  matchButton: {
    marginTop: 16,
    backgroundColor: '#2E8B57',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
  },
  matchButtonText: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 16,
  },
  bookButton: {
    marginTop: 16,
    backgroundColor: '#1f7a8c',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
  },
  bookButtonText: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 16,
  },
  directionsButton: {
    marginTop: 10,
    borderColor: '#2E8B57',
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  directionsButtonText: {
    color: '#2E8B57',
    fontWeight: '700',
  },
  infoText: {
    marginTop: 12,
    color: '#4d6155',
  },
});
