import React, { useCallback, useState } from 'react';
import { Alert, FlatList, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { apiRequest } from '../services/api';

export default function NotificationsScreen({ user }) {
  const [notifications, setNotifications] = useState([]);

  const loadNotifications = async () => {
    try {
      const data = await apiRequest(`/notifications/${user.id}`);
      setNotifications(data.notifications || []);
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'No se pudieron cargar notificaciones');
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadNotifications();
    }, [user.id])
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Notificaciones</Text>
      <FlatList
        data={notifications}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{item.title}</Text>
            <Text style={styles.cardText}>{item.message}</Text>
            <Text style={styles.cardMeta}>
              Programada: {new Date(item.scheduled_for).toLocaleString()}
            </Text>
            <Text style={styles.cardMeta}>
              Entregada: {item.delivered_at ? new Date(item.delivered_at).toLocaleString() : 'Pendiente'}
            </Text>
          </View>
        )}
        ListEmptyComponent={<Text style={styles.empty}>No tienes notificaciones.</Text>}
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
  cardTitle: { color: '#2E8B57', fontWeight: '800' },
  cardText: { color: '#333', marginTop: 4 },
  cardMeta: { color: '#666', marginTop: 6, fontSize: 12 },
  empty: { color: '#777', textAlign: 'center', marginTop: 20 },
});
