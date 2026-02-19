import React, { useEffect, useState } from 'react';
import { Alert, FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { apiRequest } from '../services/api';

export default function RescheduleAppointmentScreen({ route, user, navigation }) {
  const appointment = route.params?.appointment;
  const [slots, setSlots] = useState([]);

  const loadSlots = async () => {
    if (!appointment?.nutritionist_id) return;
    try {
      const data = await apiRequest(
        `/nutritionists/${appointment.nutritionist_id}/availability`
      );
      setSlots(data.slots || []);
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'No se pudo cargar horarios');
    }
  };

  useEffect(() => {
    loadSlots();
  }, [appointment?.nutritionist_id]);

  const reschedule = async (newSlotId) => {
    try {
      await apiRequest(`/appointments/${appointment.id}/reschedule`, {
        method: 'POST',
        body: JSON.stringify({
          userId: user.id,
          newSlotId,
        }),
      });
      Alert.alert('Listo', 'Turno reprogramado');
      navigation.goBack();
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'No se pudo reprogramar');
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Reprogramar turno</Text>
      <Text style={styles.subtitle}>Selecciona un nuevo bloque disponible</Text>

      <FlatList
        data={slots}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.slot} onPress={() => reschedule(item.id)}>
            <Text style={styles.slotText}>{new Date(item.start_time).toLocaleString()}</Text>
            <Text style={styles.slotMeta}>
              {item.location_name || 'Consultorio'} · {item.location_address || 'Sin dirección'}
            </Text>
          </TouchableOpacity>
        )}
        ListEmptyComponent={<Text style={styles.empty}>No hay bloques disponibles.</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', padding: 16 },
  title: { fontSize: 24, fontWeight: '800', color: '#2E8B57' },
  subtitle: { marginTop: 6, marginBottom: 12, color: '#666' },
  slot: {
    borderWidth: 1,
    borderColor: '#e4e4e4',
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
  },
  slotText: { color: '#2E8B57', fontWeight: '700' },
  slotMeta: { marginTop: 4, color: '#4b5a52', fontSize: 12 },
  empty: { color: '#777', textAlign: 'center', marginTop: 20 },
});
