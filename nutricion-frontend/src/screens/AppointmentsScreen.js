import React, { useCallback, useState } from 'react';
import { Alert, FlatList, Linking, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { apiRequest } from '../services/api';

export default function AppointmentsScreen({ user }) {
  const navigation = useNavigation();
  const [appointments, setAppointments] = useState([]);

  const loadAppointments = async () => {
    try {
      const data = await apiRequest(`/appointments?userId=${encodeURIComponent(user.id)}`);
      setAppointments(data.appointments || []);
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'No se pudo cargar turnos');
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadAppointments();
    }, [user.id])
  );

  const cancelAppointment = async (appointmentId) => {
    try {
      await apiRequest(`/appointments/${appointmentId}/cancel`, {
        method: 'POST',
        body: JSON.stringify({ userId: user.id }),
      });
      Alert.alert('Listo', 'Turno cancelado');
      await loadAppointments();
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'No se pudo cancelar');
    }
  };

  const payAppointment = async (appointmentId) => {
    try {
      const data = await apiRequest('/payments/mercadopago/preference', {
        method: 'POST',
        body: JSON.stringify({
          appointmentId,
          payerId: user.id,
        }),
      });
      if (!data?.checkoutUrl) {
        Alert.alert('Error', 'No se pudo generar link de pago');
        return;
      }
      await Linking.openURL(data.checkoutUrl);
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'No se pudo iniciar pago');
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Mis Turnos</Text>
      <FlatList
        data={appointments}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => {
          const counterpart =
            user.userType === 'patient' ? item.nutritionist?.name : item.patient?.name;
          const canModify = item.status !== 'cancelled';

          return (
            <View style={styles.card}>
              <Text style={styles.name}>{counterpart || 'Contacto'}</Text>
              <Text style={styles.text}>Inicio: {new Date(item.start_time).toLocaleString()}</Text>
              <Text style={styles.text}>Estado: {item.status}</Text>

              {canModify ? (
                <View style={styles.actionsRow}>
                  <TouchableOpacity
                    style={styles.cancelBtn}
                    onPress={() => cancelAppointment(item.id)}
                  >
                    <Text style={styles.btnText}>Cancelar</Text>
                  </TouchableOpacity>

                  {user.userType === 'patient' ? (
                    <>
                      <TouchableOpacity
                        style={styles.rescheduleBtn}
                        onPress={() =>
                          navigation.navigate('RescheduleAppointment', {
                            appointment: item,
                          })
                        }
                      >
                        <Text style={styles.btnText}>Reprogramar</Text>
                      </TouchableOpacity>
                      {item.status === 'scheduled' ? (
                        <TouchableOpacity
                          style={styles.payBtn}
                          onPress={() => payAppointment(item.id)}
                        >
                          <Text style={styles.btnText}>Pagar</Text>
                        </TouchableOpacity>
                      ) : null}
                    </>
                  ) : null}
                </View>
              ) : null}
            </View>
          );
        }}
        ListEmptyComponent={<Text style={styles.empty}>No tienes turnos.</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', padding: 16 },
  title: { fontSize: 24, fontWeight: '800', color: '#2E8B57', marginBottom: 10 },
  card: {
    borderWidth: 1,
    borderColor: '#e4e4e4',
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
  },
  name: { fontSize: 17, fontWeight: '700', color: '#2E8B57' },
  text: { color: '#444', marginTop: 4 },
  actionsRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  cancelBtn: {
    flex: 1,
    backgroundColor: '#c0392b',
    borderRadius: 8,
    padding: 10,
    alignItems: 'center',
  },
  rescheduleBtn: {
    flex: 1,
    backgroundColor: '#1f7a8c',
    borderRadius: 8,
    padding: 10,
    alignItems: 'center',
  },
  payBtn: {
    flex: 1,
    backgroundColor: '#f39c12',
    borderRadius: 8,
    padding: 10,
    alignItems: 'center',
  },
  btnText: { color: '#fff', fontWeight: '700' },
  empty: { color: '#777', textAlign: 'center', marginTop: 20 },
});
