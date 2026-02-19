import React, { useCallback, useState } from 'react';
import { Alert, FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { apiRequest } from '../services/api';

export default function ConversationsScreen({ user }) {
  const navigation = useNavigation();
  const [conversations, setConversations] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  const loadConversations = async () => {
    setIsLoading(true);
    try {
      const data = await apiRequest(`/conversations/${user.id}`);
      setConversations(data.conversations || []);
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'No se pudo cargar conversaciones');
    } finally {
      setIsLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadConversations();
    }, [user.id])
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Conversaciones</Text>
      {isLoading ? <Text style={styles.loading}>Cargando...</Text> : null}

      <FlatList
        data={conversations}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.card}
            onPress={() =>
              navigation.navigate('Chat', {
                conversationId: item.id,
                peerName: item.peer?.name || 'Contacto',
              })
            }
          >
            <Text style={styles.name}>{item.peer?.name || 'Contacto'}</Text>
            <Text style={styles.text}>Creada: {new Date(item.created_at).toLocaleString()}</Text>
          </TouchableOpacity>
        )}
        ListEmptyComponent={<Text style={styles.empty}>Aún no tienes conversaciones.</Text>}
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
  text: { marginTop: 4, color: '#555' },
  empty: { color: '#777', textAlign: 'center', marginTop: 20 },
});
