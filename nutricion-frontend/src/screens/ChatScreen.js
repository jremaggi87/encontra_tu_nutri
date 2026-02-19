import React, { useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { apiRequest } from '../services/api';

export default function ChatScreen({ route, user }) {
  const { conversationId, peerName } = route.params;
  const [messages, setMessages] = useState([]);
  const [content, setContent] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const loadMessages = async () => {
    setIsLoading(true);
    try {
      const data = await apiRequest(
        `/conversations/${conversationId}/messages?requesterId=${encodeURIComponent(user.id)}`
      );
      setMessages(data.messages || []);
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'No se pudieron cargar mensajes');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadMessages();
  }, [conversationId]);

  const sendMessage = async () => {
    if (!content.trim()) return;
    try {
      await apiRequest(`/conversations/${conversationId}/messages`, {
        method: 'POST',
        body: JSON.stringify({ senderId: user.id, content: content.trim() }),
      });
      setContent('');
      await loadMessages();
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'No se pudo enviar mensaje');
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={80}
    >
      <Text style={styles.header}>Chat con {peerName}</Text>
      {isLoading ? <Text style={styles.loading}>Cargando...</Text> : null}

      <FlatList
        data={messages}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => {
          const isMine = item.sender_id === user.id;
          return (
            <View style={[styles.bubble, isMine ? styles.mine : styles.theirs]}>
              <Text style={styles.messageText}>{item.content}</Text>
              <Text style={styles.messageTime}>{new Date(item.created_at).toLocaleTimeString()}</Text>
            </View>
          );
        }}
      />

      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          value={content}
          onChangeText={setContent}
          placeholder="Escribe un mensaje"
        />
        <TouchableOpacity style={styles.sendButton} onPress={sendMessage}>
          <Text style={styles.sendButtonText}>Enviar</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', padding: 12 },
  header: { fontSize: 20, fontWeight: '700', color: '#2E8B57', marginBottom: 8 },
  loading: { color: '#666', marginBottom: 8 },
  list: { paddingBottom: 12 },
  bubble: {
    maxWidth: '80%',
    borderRadius: 10,
    padding: 10,
    marginBottom: 8,
  },
  mine: {
    alignSelf: 'flex-end',
    backgroundColor: '#E8F5E9',
  },
  theirs: {
    alignSelf: 'flex-start',
    backgroundColor: '#f0f0f0',
  },
  messageText: { color: '#222' },
  messageTime: { color: '#666', fontSize: 11, marginTop: 6 },
  inputRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  sendButton: {
    backgroundColor: '#2E8B57',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  sendButtonText: { color: '#fff', fontWeight: '700' },
});
