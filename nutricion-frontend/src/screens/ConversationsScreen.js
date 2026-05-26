import { useCallback, useState } from 'react';
import { FlatList, Platform, Pressable, SafeAreaView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { apiRequest } from '../services/api';
import { colors, getThemeColors, radius } from '../theme';
import { showToast } from '../services/feedback';
import { getHttpErrorState } from '../services/httpErrors';
import AppCard from '../components/ui/AppCard';
import EmptyState from '../components/ui/EmptyState';
import ScreenErrorState from '../components/ui/ScreenErrorState';
import { useAppTheme } from '../components/theme/AppThemeProvider';

const AVATAR_COLORS = [
  ['#A855F7', '#7C3AED'],
  ['#00C896', '#059669'],
  ['#3B82F6', '#1D4ED8'],
  ['#F97316', '#EA580C'],
  ['#EC4899', '#BE185D'],
];

function getAvatarColors(name) {
  const index = (name?.charCodeAt(0) || 0) % AVATAR_COLORS.length;
  return AVATAR_COLORS[index];
}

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

export default function ConversationsScreen({ user }) {
  const { resolvedTheme, isDark } = useAppTheme();
  const themeColors = getThemeColors(resolvedTheme);
  const focusBorderColor = isDark ? themeColors.darkMid : '#111827';
  const navigation = useNavigation();
  const { width } = useWindowDimensions();
  const contentMaxWidth = width >= 1200 ? 1040 : width >= 992 ? 920 : '100%';
  const [conversations, setConversations] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const emptyCtaLabel = user?.userType === 'patient' ? 'Buscar nutricionista' : 'Ver pacientes';
  const handleEmptyCta = () =>
    user?.userType === 'patient'
      ? navigation.navigate('Discover')
      : navigation.navigate('NutritionistPatients');

  const loadConversations = async () => {
    setIsLoading(true);
    try {
      setLoadError(null);
      const data = await apiRequest(`/conversations/${user.id}`);
      setConversations(data.conversations || []);
    } catch (error) {
      setLoadError(getHttpErrorState(error, 'No se pudieron cargar conversaciones'));
      showToast({
        type: 'error',
        title: 'No se pudieron cargar conversaciones',
        message: error instanceof Error ? error.message : 'Intentá nuevamente.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadConversations();
    setRefreshing(false);
  };

  useFocusEffect(useCallback(() => { loadConversations(); }, [user.id]));

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: themeColors.background }]}>
      <FlatList
        data={conversations}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshing={refreshing}
        onRefresh={onRefresh}
        ListHeaderComponent={
          <LinearGradient
            colors={isDark ? ['#5B21B6', '#312E81'] : ['#7C3AED', '#5B21B6']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.header}
          >
            <View style={styles.hCircle1} />
            <View style={styles.hCircle2} />
            <View style={styles.headerInner}>
              <View>
                <Text style={styles.headerTitle}>Conversaciones</Text>
                <Text style={styles.headerSub}>
                  {isLoading
                    ? 'Cargando...'
                    : `${conversations.length} conversación${conversations.length !== 1 ? 'es' : ''}`}
                </Text>
              </View>
              <View style={styles.headerIcon}>
                <Ionicons name="chatbubbles-outline" size={28} color="rgba(255,255,255,0.9)" />
              </View>
            </View>
          </LinearGradient>
        }
        ListHeaderComponentStyle={[styles.contentWrap, { maxWidth: contentMaxWidth }]}
        renderItem={({ item }) => {
          const peerName = item.peer?.name || 'Contacto';
          const initials = peerName.charAt(0).toUpperCase();
          const avatarColors = getAvatarColors(peerName);
          const dateStr = new Date(item.created_at).toLocaleDateString('es-AR', {
            day: 'numeric', month: 'short',
          });

          return (
            <View style={[styles.contentWrap, { maxWidth: contentMaxWidth }]}>
              <ActionPressable
                style={styles.cardPressable}
                focusBorderColor={focusBorderColor}
                onPress={() => navigation.navigate('Chat', { conversationId: item.id, peerName })}
                accessibilityRole="button"
                accessibilityLabel={`Abrir conversación con ${peerName}`}
              >
                <AppCard
                  style={[
                    styles.card,
                    {
                      backgroundColor: themeColors.white,
                      borderColor: themeColors.border,
                      borderWidth: isDark ? 1 : 0,
                    },
                  ]}
                >
                  <LinearGradient
                    colors={avatarColors}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.avatar}
                  >
                    <Text style={styles.avatarText}>{initials}</Text>
                  </LinearGradient>

                  <View style={styles.info}>
                    <Text style={[styles.name, { color: themeColors.dark }]}>{peerName}</Text>
                    <View style={styles.dateRow}>
                      <Ionicons name="time-outline" size={12} color={themeColors.grayMid} />
                      <Text style={[styles.dateText, { color: themeColors.gray }]}>Iniciada el {dateStr}</Text>
                    </View>
                  </View>

                  <View style={styles.cardRight}>
                    <View style={[styles.chevronWrap, { backgroundColor: themeColors.background }]}>
                      <Ionicons name="chevron-forward" size={16} color={avatarColors[1]} />
                    </View>
                  </View>
                </AppCard>
              </ActionPressable>
            </View>
          );
        }}
        ListEmptyComponent={
          !isLoading && loadError ? (
            <View style={[styles.empty, styles.contentWrap, { maxWidth: contentMaxWidth }]}>
              <ScreenErrorState
                title={loadError.title}
                description={loadError.description}
                icon={loadError.icon}
                retryLabel={loadError.retryLabel}
                onRetry={loadConversations}
                secondaryLabel={emptyCtaLabel}
                onSecondary={handleEmptyCta}
              />
            </View>
          ) : !isLoading ? (
            <View style={[styles.empty, styles.contentWrap, { maxWidth: contentMaxWidth }]}>
              <EmptyState
                icon="chatbubbles-outline"
                title="Todavía no tenés conversaciones"
                description="Cuando tengas un vínculo activo, los mensajes van a aparecer acá."
                ctaLabel={emptyCtaLabel}
                onCta={handleEmptyCta}
                secondaryLabel="Volver al inicio"
                onSecondary={() => navigation.navigate('Dashboard')}
              />
            </View>
          ) : (
            <View style={styles.empty}>
              <Text style={[styles.emptyText, { color: themeColors.gray }]}>Cargando conversaciones...</Text>
            </View>
          )
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  list: { paddingBottom: 32 },
  contentWrap: { width: '100%', alignSelf: 'center' },

  // Header
  header: { paddingTop: 28, paddingBottom: 32, paddingHorizontal: 24, overflow: 'hidden' },
  hCircle1: { position: 'absolute', width: 180, height: 180, borderRadius: 90, backgroundColor: 'rgba(255,255,255,0.07)', top: -50, right: -40 },
  hCircle2: { position: 'absolute', width: 120, height: 120, borderRadius: 60, backgroundColor: 'rgba(255,255,255,0.05)', bottom: -20, left: -20 },
  headerInner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerTitle: { fontSize: 28, fontWeight: '900', color: '#fff', marginBottom: 6 },
  headerSub: { fontSize: 14, color: 'rgba(255,255,255,0.8)' },
  headerIcon: { width: 56, height: 56, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },

  // Cards
  cardPressable: { marginHorizontal: 16, marginTop: 10 },
  card: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    backgroundColor: colors.white, borderRadius: radius.xl,
    padding: 16,
  },
  avatar: { width: 50, height: 50, borderRadius: 17, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  avatarText: { fontSize: 22, fontWeight: '900', color: '#fff' },
  info: { flex: 1 },
  name: { fontSize: 17, fontWeight: '800', color: colors.dark, marginBottom: 4 },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  dateText: { fontSize: 12, color: colors.gray },
  cardRight: { flexShrink: 0 },
  chevronWrap: { width: 28, height: 28, borderRadius: 10, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' },

  // Empty
  empty: { alignItems: 'center', paddingTop: 56, paddingHorizontal: 32, gap: 12 },
  emptyIconWrap: { width: 80, height: 80, borderRadius: 24, backgroundColor: '#F3E8FF', alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { fontSize: 18, fontWeight: '800', color: colors.dark },
  emptyText: { color: colors.gray, fontSize: 14, textAlign: 'center', lineHeight: 20 },
});
