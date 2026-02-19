import React, { useCallback, useState } from 'react';
import { Alert, FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { apiRequest } from '../services/api';

export default function InvitationsScreen({ user }) {
  const navigation = useNavigation();
  const [invitations, setInvitations] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  const loadInvitations = async () => {
    setIsLoading(true);
    try {
      const data = await apiRequest(`/matches/received/${user.id}`);
      setInvitations(data.invitations || []);
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'No se pudo cargar invitaciones');
    } finally {
      setIsLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadInvitations();
    }, [user.id])
  );

  const respondInvitation = async (invitationId, action) => {
    try {
      const data = await apiRequest(`/matches/${invitationId}/respond`, {
        method: 'POST',
        body: JSON.stringify({
          nutritionistId: user.id,
          action,
        }),
      });

      Alert.alert('Listo', action === 'accept' ? 'Match aceptado' : 'Match rechazado');
      await loadInvitations();

      if (action === 'accept' && data.conversation?.id) {
        navigation.navigate('Chat', {
          conversationId: data.conversation.id,
          peerName: 'Paciente',
        });
      }
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'No se pudo responder invitación');
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Invitaciones</Text>
      {isLoading ? <Text style={styles.loading}>Cargando...</Text> : null}

      <FlatList
        data={invitations}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.name}>{item.patient?.name || 'Paciente'}</Text>
            <Text style={styles.text}>Mail: {item.patient?.email || '-'}</Text>
            <Text style={styles.text}>Busca: {item.patient?.searchGoal || '-'}</Text>
            <View style={styles.actions}>
              <TouchableOpacity
                style={[styles.button, styles.accept]}
                onPress={() => respondInvitation(item.id, 'accept')}
              >
                <Text style={styles.buttonText}>Aceptar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.button, styles.reject]}
                onPress={() => respondInvitation(item.id, 'reject')}
              >
                <Text style={styles.buttonText}>Rechazar</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
        ListEmptyComponent={<Text style={styles.empty}>No tienes invitaciones pendientes.</Text>}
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
  text: { marginTop: 4, color: '#444' },
  actions: { flexDirection: 'row', gap: 8, marginTop: 10 },
  button: { flex: 1, borderRadius: 8, padding: 10, alignItems: 'center' },
  accept: { backgroundColor: '#2E8B57' },
  reject: { backgroundColor: '#c0392b' },
  buttonText: { color: '#fff', fontWeight: '700' },
  empty: { color: '#777', textAlign: 'center', marginTop: 20 },
});
