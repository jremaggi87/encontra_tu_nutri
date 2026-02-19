import React, { useCallback, useState } from 'react';
import { Alert, FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { apiRequest } from '../services/api';

export default function MyNutritionistsScreen({ user }) {
  const navigation = useNavigation();
  const [items, setItems] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  const loadNutritionists = async () => {
    if (user?.userType !== 'patient') {
      setItems([]);
      return;
    }

    setIsLoading(true);
    try {
      const data = await apiRequest(`/patients/${user.id}/nutritionists`);
      setItems(data.nutritionists || []);
    } catch (error) {
      Alert.alert(
        'Error',
        error instanceof Error ? error.message : 'No se pudo cargar tus nutricionistas'
      );
    } finally {
      setIsLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadNutritionists();
    }, [user?.id, user?.userType])
  );

  if (user?.userType !== 'patient') {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Mis Nutricionistas</Text>
        <Text style={styles.empty}>Esta sección es solo para pacientes.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Mis Nutricionistas</Text>
      {isLoading ? <Text style={styles.loading}>Cargando...</Text> : null}

      <FlatList
        data={items}
        keyExtractor={(item) => item.nutritionist.id}
        renderItem={({ item }) => {
          const nutritionist = item.nutritionist;
          const nextAppointment = item.upcomingAppointments?.[0] || null;
          return (
            <View style={styles.card}>
              <Text style={styles.name}>{nutritionist.name}</Text>
              <Text style={styles.text}>{nutritionist.specialty || 'Sin especialidad'}</Text>
              <Text style={styles.text}>{nutritionist.address || 'Sin dirección'}</Text>
              <Text style={styles.text}>
                Próximo turno:{' '}
                {nextAppointment
                  ? new Date(nextAppointment.start_time).toLocaleString()
                  : 'Sin turnos próximos'}
              </Text>

              <View style={styles.actions}>
                <TouchableOpacity
                  style={[styles.button, styles.primary]}
                  onPress={() =>
                    navigation.navigate('ScheduleAppointment', { nutritionist })
                  }
                >
                  <Text style={styles.buttonText}>Agendar turno</Text>
                </TouchableOpacity>

                {item.conversation?.id ? (
                  <TouchableOpacity
                    style={[styles.button, styles.secondary]}
                    onPress={() =>
                      navigation.navigate('Chat', {
                        conversationId: item.conversation.id,
                        peerName: nutritionist.name,
                      })
                    }
                  >
                    <Text style={styles.buttonText}>Conversación</Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>
          );
        }}
        ListEmptyComponent={
          <Text style={styles.empty}>
            Aún no tienes matches aceptados con nutricionistas.
          </Text>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', padding: 16 },
  title: { fontSize: 26, fontWeight: '700', color: '#2E8B57', marginBottom: 12 },
  loading: { color: '#666', marginBottom: 8 },
  card: {
    borderWidth: 1,
    borderColor: '#e4e4e4',
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
  },
  name: { fontSize: 18, fontWeight: '700', color: '#2E8B57' },
  text: { color: '#444', marginTop: 4 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 10 },
  button: { flex: 1, borderRadius: 8, padding: 10, alignItems: 'center' },
  primary: { backgroundColor: '#1f7a8c' },
  secondary: { backgroundColor: '#2E8B57' },
  buttonText: { color: '#fff', fontWeight: '700' },
  empty: { color: '#777', textAlign: 'center', marginTop: 20 },
});
