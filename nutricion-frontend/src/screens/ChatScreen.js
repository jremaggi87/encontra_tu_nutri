import { useEffect, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { apiRequest } from '../services/api';
import { showToast } from '../services/feedback';
import { getHttpErrorState } from '../services/httpErrors';
import { colors, getThemeColors, radius, shadows } from '../theme';
import EmptyState from '../components/ui/EmptyState';
import Badge from '../components/ui/Badge';
import ScreenErrorState from '../components/ui/ScreenErrorState';
import { useAppTheme } from '../components/theme/AppThemeProvider';

function ActionPressable({ style, children, accessibilityRole = 'button', focusBorderColor = '#111827', ...props }) {
  return (
    <Pressable
      {...props}
      accessibilityRole={accessibilityRole}
      style={({ hovered, focused, pressed }) => [
        style,
        Platform.OS === 'web' ? { cursor: 'pointer' } : null,
        hovered ? { opacity: 0.96 } : null,
        focused ? { borderWidth: 2, borderColor: focusBorderColor } : null,
        pressed ? { opacity: 0.9, transform: [{ scale: 0.985 }] } : null,
      ]}
    >
      {children}
    </Pressable>
  );
}

const MESSAGE_TEMPLATES = [
  { label: 'Recordatorio turno', text: '¡Hola! Te recuerdo que tenés turno próximamente. Confirmame si vas a poder asistir.' },
  { label: 'Pedido de registro', text: 'Por favor, recordá completar tu registro alimentario de hoy. Es importante para hacer un seguimiento preciso.' },
  { label: 'Resultado análisis', text: 'Ya revisé tus análisis. ¿Podemos hablar un momento sobre los resultados?' },
  { label: 'Felicitación progreso', text: '¡Excelente progreso esta semana! Seguí así, vas muy bien con tus objetivos.' },
  { label: 'Ajuste plan', text: 'Voy a ajustar tu plan nutricional según los últimos registros. Te mando los cambios en breve.' },
  { label: 'Hidratación', text: 'Recordá tomar suficiente agua durante el día. Lo ideal son entre 2 y 2.5 litros.' },
];

export default function ChatScreen({ route, user }) {
  const navigation = useNavigation();
  const { resolvedTheme, isDark } = useAppTheme();
  const themeColors = getThemeColors(resolvedTheme);
  const focusBorderColor = isDark ? themeColors.darkMid : '#111827';
  const { conversationId, peerName } = route.params;
  const [messages, setMessages] = useState([]);
  const [content, setContent] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [showTemplates, setShowTemplates] = useState(false);
  const isNutritionist = user?.userType === 'nutritionist';

  const loadMessages = async () => {
    setIsLoading(true);
    try {
      setLoadError(null);
      const data = await apiRequest(`/conversations/${conversationId}/messages?requesterId=${encodeURIComponent(user.id)}`);
      setMessages(data.messages || []);
    } catch (error) {
      setLoadError(getHttpErrorState(error, 'No se pudieron cargar los mensajes'));
      showToast({
        type: 'error',
        title: 'No se pudieron cargar los mensajes',
        message: error instanceof Error ? error.message : 'Intentá nuevamente.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { loadMessages(); }, [conversationId]);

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
      showToast({
        type: 'error',
        title: 'No se pudo enviar el mensaje',
        message: error instanceof Error ? error.message : 'Intentá nuevamente.',
      });
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.root, { backgroundColor: themeColors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={90}
    >
      {/* Peer name banner */}
      <LinearGradient colors={themeColors.gradients.purple} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.chatHeader}>
        <View style={styles.peerAvatar}>
          <Text style={styles.peerAvatarText}>{(peerName || 'C').charAt(0).toUpperCase()}</Text>
        </View>
        <View>
          <Text style={styles.peerName}>{peerName}</Text>
          <Badge
            label={isLoading ? 'Cargando...' : 'Mensajes'}
            backgroundColor="rgba(255,255,255,0.15)"
            color="rgba(255,255,255,0.85)"
            style={styles.headerBadge}
          />
        </View>
      </LinearGradient>

      <FlatList
        data={messages}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => {
          const isMine = item.sender_id === user.id;
          return (
            <View style={[styles.bubbleRow, isMine ? styles.bubbleRowRight : styles.bubbleRowLeft]}>
              <View
                style={[
                  styles.bubble,
                  isMine
                    ? [styles.mine, { backgroundColor: themeColors.primary }]
                    : [styles.theirs, { backgroundColor: themeColors.white, borderColor: themeColors.border, borderWidth: isDark ? 1 : 0 }],
                ]}
              >
                <Text style={[styles.messageText, { color: themeColors.dark }, isMine && styles.messageTextMine]}>{item.content}</Text>
                <Text style={[styles.messageTime, { color: themeColors.gray }, isMine && styles.messageTimeMine]}>
                  {new Date(item.created_at).toLocaleTimeString()}
                </Text>
              </View>
            </View>
          );
        }}
        ListEmptyComponent={
          !isLoading && loadError ? (
            <ScreenErrorState
              title={loadError.title}
              description={loadError.description}
              icon={loadError.icon}
              retryLabel={loadError.retryLabel}
              onRetry={loadMessages}
              secondaryLabel="Volver a conversaciones"
              onSecondary={() => navigation.navigate('Conversations')}
            />
          ) : !isLoading ? (
            <EmptyState
              icon="chatbubble-ellipses-outline"
              title="Todavía no hay mensajes"
              description="Escribí el primer mensaje para iniciar la conversación."
              ctaLabel="Recargar"
              onCta={loadMessages}
              secondaryLabel="Volver a conversaciones"
              onSecondary={() => navigation.navigate('Conversations')}
            />
          ) : null
        }
      />

      {isNutritionist && showTemplates && (
        <View style={[styles.templatesBar, { backgroundColor: themeColors.white, borderTopColor: themeColors.border }]}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.templatesScroll}>
            {MESSAGE_TEMPLATES.map((tpl) => (
              <Pressable
                key={tpl.label}
                style={[styles.templateChip, { backgroundColor: isDark ? '#1e1e1e' : '#F3F4F6', borderColor: themeColors.border }]}
                onPress={() => { setContent(tpl.text); setShowTemplates(false); }}
              >
                <Text style={[styles.templateChipLabel, { color: themeColors.primary }]}>{tpl.label}</Text>
                <Text style={[styles.templateChipText, { color: themeColors.dark }]} numberOfLines={1}>{tpl.text}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}

      <View
        style={[
          styles.inputRow,
          {
            backgroundColor: themeColors.white,
            borderTopColor: themeColors.border,
          },
        ]}
      >
        {isNutritionist && (
          <Pressable
            style={[styles.templateToggleBtn, { backgroundColor: showTemplates ? themeColors.primaryLight : themeColors.background, borderColor: themeColors.border }]}
            onPress={() => setShowTemplates((v) => !v)}
          >
            <Ionicons name="albums-outline" size={18} color={themeColors.primary} />
          </Pressable>
        )}
        <TextInput
          style={[
            styles.input,
            {
              borderColor: themeColors.border,
              color: themeColors.dark,
              backgroundColor: isDark ? '#111827' : '#FFFFFF',
            },
          ]}
          value={content}
          onChangeText={setContent}
          placeholder="Escribe un mensaje..."
          placeholderTextColor={themeColors.grayMid}
          multiline
          accessibilityLabel="Escribir mensaje"
        />
        <ActionPressable
          style={styles.sendBtnWrap}
          focusBorderColor={focusBorderColor}
          onPress={sendMessage}
          accessibilityRole="button"
          accessibilityLabel={`Enviar mensaje a ${peerName || 'contacto'}`}
        >
          <LinearGradient colors={themeColors.gradients.purple} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.sendBtn}>
            <Ionicons name="send-outline" size={18} color="#fff" />
          </LinearGradient>
        </ActionPressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  chatHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 14 },
  peerAvatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.25)', alignItems: 'center', justifyContent: 'center' },
  peerAvatarText: { fontSize: 18, fontWeight: '900', color: '#fff' },
  peerName: { fontSize: 16, fontWeight: '800', color: '#fff' },
  headerBadge: { marginTop: 4, alignSelf: 'flex-start' },
  list: { padding: 12, paddingBottom: 16 },
  bubbleRow: { marginBottom: 8 },
  bubbleRowRight: { alignItems: 'flex-end' },
  bubbleRowLeft: { alignItems: 'flex-start' },
  bubble: { maxWidth: '80%', borderRadius: radius.xl, padding: 12 },
  mine: { backgroundColor: colors.primary, borderBottomRightRadius: 4 },
  theirs: { backgroundColor: colors.white, borderBottomLeftRadius: 4, ...shadows.sm },
  messageText: { color: colors.dark, fontSize: 14, lineHeight: 20 },
  messageTextMine: { color: '#fff' },
  messageTime: { color: colors.gray, fontSize: 11, marginTop: 4 },
  messageTimeMine: { color: 'rgba(255,255,255,0.7)' },
  inputRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-end', padding: 12, backgroundColor: colors.white, borderTopWidth: 1, borderTopColor: colors.border },
  input: { flex: 1, borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.xl, paddingHorizontal: 14, paddingVertical: 10, fontSize: 14, color: colors.dark, maxHeight: 100 },
  sendBtnWrap: { borderRadius: 22, overflow: 'hidden', ...shadows.button },
  sendBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 22 },
  templateToggleBtn: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5 },
  templatesBar: { borderTopWidth: 1, paddingVertical: 8 },
  templatesScroll: { paddingHorizontal: 12, gap: 8 },
  templateChip: { maxWidth: 180, borderWidth: 1, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 7 },
  templateChipLabel: { fontSize: 10, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.3, marginBottom: 2 },
  templateChipText: { fontSize: 12, lineHeight: 15 },
});
