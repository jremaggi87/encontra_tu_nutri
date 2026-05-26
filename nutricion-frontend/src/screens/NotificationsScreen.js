import { useCallback, useState } from 'react';
import { FlatList, Pressable, SafeAreaView, StyleSheet, Text, View, useWindowDimensions, Platform } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { apiRequest } from '../services/api';
import { colors, getThemeColors, radius } from '../theme';
import { showToast } from '../services/feedback';
import EmptyState from '../components/ui/EmptyState';
import AppCard from '../components/ui/AppCard';
import Badge from '../components/ui/Badge';
import SectionHeader from '../components/ui/SectionHeader';
import { SkeletonCard } from '../components/ui/Skeleton';
import ScreenErrorState from '../components/ui/ScreenErrorState';
import { getHttpErrorState } from '../services/httpErrors';
import { useAppTheme } from '../components/theme/AppThemeProvider';

export default function NotificationsScreen({ user }) {
  const navigation = useNavigation();
  const { resolvedTheme, isDark } = useAppTheme();
  const themeColors = getThemeColors(resolvedTheme);
  const focusBorderColor = isDark ? themeColors.darkMid : '#111827';
  const { width } = useWindowDimensions();
  const contentMaxWidth = width >= 1200 ? 1040 : width >= 992 ? 920 : '100%';
  const [notifications, setNotifications] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState('all');
  const [loadError, setLoadError] = useState(null);

  const loadNotifications = async () => {
    setIsLoading(true);
    try {
      setLoadError(null);
      const data = await apiRequest(`/notifications/${user.id}`);
      setNotifications(data.notifications || []);
    } catch (error) {
      setLoadError(getHttpErrorState(error, 'No se pudieron cargar notificaciones'));
      showToast({
        type: 'error',
        title: 'No se pudieron cargar notificaciones',
        message: error instanceof Error ? error.message : 'Intentá nuevamente.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadNotifications();
    setRefreshing(false);
  };

  useFocusEffect(useCallback(() => { loadNotifications(); }, [user.id]));

  const filteredNotifications = notifications.filter((item) => {
    if (filter === 'all') return true;
    if (filter === 'urgent') return item.type === 'inventory_expiry';
    if (filter === 'reminder') return String(item.type || '').includes('reminder');
    return !String(item.type || '').includes('reminder') && item.type !== 'inventory_expiry';
  });

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: themeColors.background }]}>
      <FlatList
        data={isLoading ? [] : filteredNotifications}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshing={refreshing}
        onRefresh={onRefresh}
        ListHeaderComponent={
          <View>
            <LinearGradient colors={themeColors.gradients.orange} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.header}>
              <Ionicons name="notifications-outline" size={28} color="#fff" />
              <Text style={styles.headerTitle}>Notificaciones</Text>
              <Text style={styles.headerSub}>{notifications.length} alerta{notifications.length !== 1 ? 's' : ''}</Text>
            </LinearGradient>
            <SectionHeader
              title="Filtrar"
              subtitle={`${filteredNotifications.length} resultado${filteredNotifications.length !== 1 ? 's' : ''}`}
              style={styles.filterHeader}
            />
            <View style={styles.filterRow}>
              <Pressable
                style={({ hovered, focused, pressed }) => [
                  styles.filterChip,
                  { borderColor: themeColors.borderMid, backgroundColor: themeColors.white },
                  styles.webCursor,
                  filter === 'all' && [styles.filterChipActive, { backgroundColor: themeColors.primaryLight, borderColor: themeColors.primary }],
                  hovered && styles.interactiveHover,
                  focused && [styles.interactiveFocus, { borderColor: focusBorderColor }],
                  pressed && styles.interactivePressed,
                ]}
                onPress={() => setFilter('all')}
                accessibilityRole="button"
                accessibilityLabel="Filtrar notificaciones: todas"
              >
                <Text style={[styles.filterChipText, { color: themeColors.gray }, filter === 'all' && [styles.filterChipTextActive, { color: themeColors.primary }]]}>Todas</Text>
              </Pressable>
              <Pressable
                style={({ hovered, focused, pressed }) => [
                  styles.filterChip,
                  { borderColor: themeColors.borderMid, backgroundColor: themeColors.white },
                  styles.webCursor,
                  filter === 'urgent' && [styles.filterChipActive, { backgroundColor: themeColors.primaryLight, borderColor: themeColors.primary }],
                  hovered && styles.interactiveHover,
                  focused && [styles.interactiveFocus, { borderColor: focusBorderColor }],
                  pressed && styles.interactivePressed,
                ]}
                onPress={() => setFilter('urgent')}
                accessibilityRole="button"
                accessibilityLabel="Filtrar notificaciones: urgentes"
              >
                <Text style={[styles.filterChipText, { color: themeColors.gray }, filter === 'urgent' && [styles.filterChipTextActive, { color: themeColors.primary }]]}>Urgentes</Text>
              </Pressable>
              <Pressable
                style={({ hovered, focused, pressed }) => [
                  styles.filterChip,
                  { borderColor: themeColors.borderMid, backgroundColor: themeColors.white },
                  styles.webCursor,
                  filter === 'reminder' && [styles.filterChipActive, { backgroundColor: themeColors.primaryLight, borderColor: themeColors.primary }],
                  hovered && styles.interactiveHover,
                  focused && [styles.interactiveFocus, { borderColor: focusBorderColor }],
                  pressed && styles.interactivePressed,
                ]}
                onPress={() => setFilter('reminder')}
                accessibilityRole="button"
                accessibilityLabel="Filtrar notificaciones: recordatorios"
              >
                <Text style={[styles.filterChipText, { color: themeColors.gray }, filter === 'reminder' && [styles.filterChipTextActive, { color: themeColors.primary }]]}>Recordatorios</Text>
              </Pressable>
              <Pressable
                style={({ hovered, focused, pressed }) => [
                  styles.filterChip,
                  { borderColor: themeColors.borderMid, backgroundColor: themeColors.white },
                  styles.webCursor,
                  filter === 'info' && [styles.filterChipActive, { backgroundColor: themeColors.primaryLight, borderColor: themeColors.primary }],
                  hovered && styles.interactiveHover,
                  focused && [styles.interactiveFocus, { borderColor: focusBorderColor }],
                  pressed && styles.interactivePressed,
                ]}
                onPress={() => setFilter('info')}
                accessibilityRole="button"
                accessibilityLabel="Filtrar notificaciones: información"
              >
                <Text style={[styles.filterChipText, { color: themeColors.gray }, filter === 'info' && [styles.filterChipTextActive, { color: themeColors.primary }]]}>Info</Text>
              </Pressable>
            </View>
            {isLoading ? (
              <View style={styles.skeletonWrap}>
                <SkeletonCard lines={2} />
                <SkeletonCard lines={3} />
                <SkeletonCard lines={2} />
              </View>
            ) : null}
          </View>
        }
        renderItem={({ item }) => {
          const isDelivered = Boolean(item.delivered_at);
          const isUrgent = item.type === 'inventory_expiry';
          const isMatch = item.type === 'match_invitation';
          const badgeLabel = isUrgent ? 'Urgente' : isMatch ? 'Match' : String(item.type || '').includes('reminder') ? 'Recordatorio' : 'Info';
          const cardIcon = isMatch ? 'heart' : isDelivered ? 'checkmark-circle' : 'time-outline';
          const cardIconColor = isMatch ? '#EC4899' : isDelivered ? colors.success : '#F59E0B';
          const cardIconBg = isMatch ? '#FDF2F8' : isDelivered ? '#ECFDF5' : '#FFFBEB';
          const handlePress = isMatch ? () => navigation.navigate('Invitations') : undefined;
          return (
            <View style={[styles.contentWrap, { maxWidth: contentMaxWidth }]}>
              <AppCard style={[styles.card, isMatch && styles.cardMatch]} onPress={handlePress}>
              <View style={styles.cardRow}>
                <View style={[styles.iconWrap, { backgroundColor: cardIconBg }]}>
                  <Ionicons name={cardIcon} size={20} color={cardIconColor} />
                </View>
                <View style={styles.content}>
                  <Text style={[styles.cardTitle, { color: themeColors.dark }]}>{item.title}</Text>
                  <Text style={[styles.cardText, { color: themeColors.darkMid }]}>{item.message}</Text>
                </View>
                <Badge
                  label={isDelivered ? 'Entregada' : 'Pendiente'}
                  backgroundColor={isDelivered ? '#ECFDF5' : '#FFFBEB'}
                  color={isDelivered ? colors.success : '#B45309'}
                />
              </View>
              <View style={styles.typeRow}>
                <Badge
                  label={badgeLabel}
                  backgroundColor={isUrgent ? '#FEE2E2' : isMatch ? '#FDF2F8' : badgeLabel === 'Recordatorio' ? '#DBEAFE' : '#F3F4F6'}
                  color={isUrgent ? '#991B1B' : isMatch ? '#BE185D' : badgeLabel === 'Recordatorio' ? '#1E40AF' : themeColors.gray}
                />
                {isMatch && (
                  <Text style={styles.matchCta}>Ver solicitudes →</Text>
                )}
              </View>
              <View style={[styles.metaRow, { borderTopColor: themeColors.border }]}>
                <Ionicons name="calendar-outline" size={12} color={themeColors.gray} />
                <Text style={[styles.cardMeta, { color: themeColors.gray }]}>{new Date(item.scheduled_for).toLocaleString()}</Text>
                {isDelivered ? (
                  <>
                    <Ionicons name="checkmark-outline" size={12} color={themeColors.gray} style={styles.metaSep} />
                    <Text style={[styles.cardMeta, { color: themeColors.gray }]}>{new Date(item.delivered_at).toLocaleString()}</Text>
                  </>
                ) : null}
              </View>
              </AppCard>
            </View>
          );
        }}
        ListEmptyComponent={
          isLoading ? null : loadError ? (
            <View style={[styles.contentWrap, { maxWidth: contentMaxWidth }]}>
              <ScreenErrorState
                title={loadError.title}
                description={loadError.description}
                icon={loadError.icon}
                retryLabel={loadError.retryLabel}
                onRetry={loadNotifications}
                secondaryLabel="Volver al inicio"
                onSecondary={() => navigation.navigate('Dashboard')}
              />
            </View>
          ) : (
            <View style={[styles.contentWrap, { maxWidth: contentMaxWidth }]}>
              <EmptyState
                icon="notifications-off-outline"
                title="Sin notificaciones por ahora"
                description="Cuando tengas recordatorios o alertas van a aparecer acá."
                ctaLabel="Ver turnos"
                onCta={() => navigation.navigate('Appointments')}
                secondaryLabel="Buscar nutricionista"
                onSecondary={() => navigation.navigate('Discover')}
              />
            </View>
          )
        }
        ListHeaderComponentStyle={[styles.contentWrap, { maxWidth: contentMaxWidth }]}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  webCursor: Platform.OS === 'web' ? { cursor: 'pointer' } : {},
  interactiveHover: { opacity: 0.96 },
  interactiveFocus: { borderWidth: 2, borderColor: '#111827' },
  interactivePressed: { opacity: 0.9, transform: [{ scale: 0.985 }] },
  root: { flex: 1, backgroundColor: colors.background },
  list: { paddingBottom: 24 },
  contentWrap: { width: '100%', alignSelf: 'center' },
  header: { paddingTop: 24, paddingBottom: 36, paddingHorizontal: 24, alignItems: 'center', gap: 6 },
  headerTitle: { fontSize: 22, fontWeight: '900', color: '#fff' },
  headerSub: { fontSize: 14, color: 'rgba(255,255,255,0.85)' },
  filterHeader: { marginHorizontal: 16, marginTop: 14, marginBottom: -2 },
  filterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 16, marginTop: 10, marginBottom: 2 },
  filterChip: { borderWidth: 1, borderColor: colors.borderMid, borderRadius: radius.full, paddingHorizontal: 10, minHeight: 40, justifyContent: 'center', backgroundColor: colors.white },
  filterChipActive: { backgroundColor: colors.primaryLight, borderColor: colors.primary },
  filterChipText: { color: colors.gray, fontSize: 12, fontWeight: '700' },
  filterChipTextActive: { color: colors.primary },
  skeletonWrap: { paddingHorizontal: 16, marginTop: 10 },
  card: { marginHorizontal: 16, marginBottom: 10, padding: 14 },
  cardRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  iconWrap: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  content: { flex: 1 },
  cardTitle: { fontSize: 14, fontWeight: '800', color: colors.dark },
  cardText: { color: colors.darkMid, fontSize: 13, marginTop: 3, lineHeight: 18 },
  typeRow: { marginTop: 8, paddingLeft: 50, flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardMatch: { borderLeftWidth: 3, borderLeftColor: '#EC4899' },
  matchCta: { fontSize: 12, fontWeight: '700', color: '#BE185D' },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.border },
  cardMeta: { color: colors.gray, fontSize: 11 },
  metaSep: { marginLeft: 6 },
});
