import React, { useEffect, useMemo, useState } from 'react';
import { Alert, FlatList, Linking, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { apiRequest } from '../services/api';

const formatSlot = (iso) => new Date(iso).toLocaleString();

export default function ScheduleAppointmentScreen({ route, user, navigation }) {
  const nutritionist = route.params?.nutritionist;
  const [slots, setSlots] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [bookingSlotId, setBookingSlotId] = useState(null);

  const showFeedback = (title, message) => {
    if (Platform.OS === 'web' && typeof window !== 'undefined' && typeof window.alert === 'function') {
      window.alert(`${title}\n\n${message}`);
      return;
    }
    Alert.alert(title, message);
  };

  const loadSlots = async () => {
    if (!nutritionist?.id) return;
    setIsLoading(true);
    try {
      const data = await apiRequest(`/nutritionists/${nutritionist.id}/availability`);
      setSlots(data.slots || []);
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'No se pudo cargar agenda');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadSlots();
  }, [nutritionist?.id]);

  const groupedSlots = useMemo(() => {
    const map = new Map();
    for (const slot of slots) {
      const day = new Date(slot.start_time).toLocaleDateString();
      if (!map.has(day)) map.set(day, []);
      map.get(day).push(slot);
    }
    return Array.from(map.entries()).map(([day, daySlots]) => ({ day, daySlots }));
  }, [slots]);

  const bookSlot = async (slotId) => {
    if (bookingSlotId) return;
    setBookingSlotId(slotId);
    try {
      const data = await apiRequest('/appointments', {
        method: 'POST',
        body: JSON.stringify({
          patientId: user.id,
          nutritionistId: nutritionist.id,
          slotId,
        }),
      });
      const whatsappUrl = data?.whatsapp?.toNutritionistUrl;
      if (whatsappUrl && Platform.OS !== 'web') {
        Alert.alert(
          'Turno reservado',
          'Se confirmó el turno. ¿Querés enviar confirmación por WhatsApp?',
          [
            { text: 'Ver turnos', onPress: () => navigation.navigate('Appointments') },
            {
              text: 'WhatsApp',
              onPress: async () => {
                try {
                  await Linking.openURL(whatsappUrl);
                } catch (error) {
                  Alert.alert('Error', 'No se pudo abrir WhatsApp');
                }
              },
            },
          ]
        );
      } else {
        const defaultMessage = whatsappUrl
          ? 'Se confirmó el turno. Te redirigimos a Mis Turnos.'
          : 'Se confirmó el turno con el nutricionista.';
        showFeedback('Turno reservado', defaultMessage);
        if (whatsappUrl && Platform.OS === 'web' && typeof window !== 'undefined') {
          const shouldOpen = window.confirm('¿Querés abrir WhatsApp Web para enviar la confirmación?');
          if (shouldOpen) {
            await Linking.openURL(whatsappUrl).catch(() => null);
          }
        }
        navigation.navigate('Appointments');
      }
      await loadSlots();
    } catch (error) {
      showFeedback('Error', error instanceof Error ? error.message : 'No se pudo reservar');
    } finally {
      setBookingSlotId(null);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Agenda de {nutritionist?.name || 'Nutricionista'}</Text>
      {isLoading ? <Text style={styles.info}>Cargando bloques...</Text> : null}

      <FlatList
        data={groupedSlots}
        keyExtractor={(item) => item.day}
        renderItem={({ item }) => (
          <View style={styles.dayBlock}>
            <Text style={styles.dayTitle}>{item.day}</Text>
            {item.daySlots.map((slot) => (
              <TouchableOpacity
                key={slot.id}
                style={[styles.slotButton, bookingSlotId === slot.id ? styles.slotButtonDisabled : null]}
                onPress={() => bookSlot(slot.id)}
                disabled={Boolean(bookingSlotId)}
              >
                <Text style={styles.slotButtonText}>
                  {bookingSlotId === slot.id ? 'Reservando...' : formatSlot(slot.start_time)}
                </Text>
                <Text style={styles.slotLocation}>
                  {slot.location_name || 'Consultorio'} · {slot.location_address || 'Sin dirección'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
        ListEmptyComponent={<Text style={styles.info}>No hay bloques disponibles.</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', padding: 16 },
  title: { fontSize: 22, fontWeight: '800', color: '#2E8B57', marginBottom: 10 },
  info: { color: '#666', marginVertical: 8 },
  dayBlock: {
    borderWidth: 1,
    borderColor: '#e4e4e4',
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
  },
  dayTitle: { fontSize: 16, fontWeight: '700', color: '#2E8B57', marginBottom: 8 },
  slotButton: {
    backgroundColor: '#2E8B57',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 8,
  },
  slotButtonDisabled: {
    opacity: 0.7,
  },
  slotButtonText: { color: '#fff', fontWeight: '700' },
  slotLocation: { color: '#d8f4e4', marginTop: 4, fontSize: 12 },
});
