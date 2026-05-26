// AchievementsScreen.js — Logros y gamificación del paciente
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiRequest } from '../services/api';
import { getThemeColors, radius, shadows } from '../theme';
import { useAppTheme } from '../components/theme/AppThemeProvider';
import ScreenErrorState from '../components/ui/ScreenErrorState';

const KNOWN_IDS_KEY = (patientId) => `achievements_known_${patientId}`;
const PREV_LEVEL_KEY = (patientId) => `achievements_prev_level_${patientId}`;

// ─── XP progress bar (hero) ──────────────────────────────────────────────────
function XpBar({ current, max, color }) {
  const pct = max ? Math.min(current / max, 1) : 1;
  return (
    <View style={xpStyles.track}>
      <View style={[xpStyles.fill, { width: `${Math.round(pct * 100)}%`, backgroundColor: color }]} />
    </View>
  );
}

// ─── Achievement progress bar (inside locked tile) ───────────────────────────
function AchievementProgress({ current, max, color, trackColor }) {
  const pct = max > 0 ? Math.min(current / max, 1) : 0;
  return (
    <View style={[progStyles.track, trackColor ? { backgroundColor: trackColor } : null]}>
      <View style={[progStyles.fill, { width: `${Math.round(pct * 100)}%`, backgroundColor: color }]} />
    </View>
  );
}

// ─── Level badge ─────────────────────────────────────────────────────────────
function LevelBadge({ level, name, color }) {
  return (
    <LinearGradient colors={[color, color + 'BB']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={badgeStyles.wrap}>
      <Text style={badgeStyles.number}>Nv.{level}</Text>
      <Text style={badgeStyles.name}>{name}</Text>
    </LinearGradient>
  );
}

// ─── Streak card with best-streak comparison ─────────────────────────────────
function StreakCard({ current, best, themeColors }) {
  const motivational = current > 0 && best > 0 && current < best
    ? `Tu mejor racha fue ${best} días — ¡podés superarla!`
    : current >= best && best >= 3
    ? `¡Estás en tu mejor racha de todos los tiempos!`
    : null;

  return (
    <View style={[streakStyles.card, { backgroundColor: themeColors.white, ...shadows.sm }]}>
      <View style={streakStyles.row}>
        <View style={streakStyles.stat}>
          <Ionicons name="flame" size={28} color="#F59E0B" />
          <Text style={[streakStyles.num, { color: themeColors.text }]}>{current}</Text>
          <Text style={[streakStyles.label, { color: themeColors.gray }]}>días seguidos</Text>
        </View>
        <View style={[streakStyles.divider, { backgroundColor: themeColors.border }]} />
        <View style={streakStyles.stat}>
          <Ionicons name="trophy" size={28} color="#7C3AED" />
          <Text style={[streakStyles.num, { color: themeColors.text }]}>{best}</Text>
          <Text style={[streakStyles.label, { color: themeColors.gray }]}>mejor racha</Text>
        </View>
      </View>
      {motivational ? (
        <View style={[streakStyles.motivBox, { backgroundColor: '#F59E0B18' }]}>
          <Ionicons name="flash" size={13} color="#F59E0B" />
          <Text style={[streakStyles.motivText, { color: '#B45309' }]}>{motivational}</Text>
        </View>
      ) : null}
    </View>
  );
}

// ─── Stats row ───────────────────────────────────────────────────────────────
function StatPill({ icon, value, label, color, themeColors }) {
  return (
    <View style={[pillStyles.pill, { backgroundColor: themeColors.white, ...shadows.sm }]}>
      <Ionicons name={icon} size={20} color={color} />
      <Text style={[pillStyles.value, { color: themeColors.text }]}>{value}</Text>
      <Text style={[pillStyles.label, { color: themeColors.gray }]}>{label}</Text>
    </View>
  );
}

// ─── Achievement tile ────────────────────────────────────────────────────────
function AchievementTile({ item, themeColors }) {
  const { unlocked, hidden, icon, title, description, xp, color, progress } = item;

  if (hidden && !unlocked) {
    return (
      <View style={[tileStyles.tile, { backgroundColor: themeColors.white, ...shadows.sm, opacity: 0.55 }]}>
        <View style={[tileStyles.iconWrap, { backgroundColor: themeColors.borderLight }]}>
          <Ionicons name="help-outline" size={26} color={themeColors.grayMid} />
        </View>
        <Text style={[tileStyles.title, { color: themeColors.grayMid }]}>???</Text>
        <Text style={[tileStyles.desc, { color: themeColors.grayMid }]}>Logro oculto</Text>
        <Text style={[tileStyles.xp, { color: themeColors.grayMid }]}>? XP</Text>
      </View>
    );
  }

  return (
    <View style={[tileStyles.tile, { backgroundColor: themeColors.white, ...shadows.sm }, !unlocked && { opacity: 0.6 }]}>
      <View style={[tileStyles.iconWrap, { backgroundColor: color + '22' }, unlocked && { borderColor: color, borderWidth: 2 }]}>
        <Ionicons name={icon} size={26} color={unlocked ? color : themeColors.grayMid} />
      </View>
      {unlocked && (
        <View style={[tileStyles.checkBadge, { backgroundColor: color }]}>
          <Ionicons name="checkmark" size={10} color="#fff" />
        </View>
      )}
      <Text style={[tileStyles.title, { color: themeColors.text }]} numberOfLines={2}>{title}</Text>
      <Text style={[tileStyles.desc, { color: themeColors.gray }]} numberOfLines={2}>{description}</Text>
      {!unlocked && progress && progress.max > 0 ? (
        <View style={tileStyles.progressWrap}>
          <AchievementProgress current={progress.current} max={progress.max} color={color} trackColor={themeColors.borderLight} />
          <Text style={[tileStyles.progressLabel, { color: themeColors.grayMid }]}>
            {progress.current}/{progress.max}
          </Text>
        </View>
      ) : null}
      <Text style={[tileStyles.xp, { color: unlocked ? color : themeColors.grayMid }]}>+{xp} XP</Text>
    </View>
  );
}

// ─── Level-up celebration modal ──────────────────────────────────────────────
function LevelUpModal({ visible, levelName, levelColor, themeColors, onClose }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={modalStyles.overlay}>
        <View style={[modalStyles.sheet, { borderColor: levelColor, borderWidth: 2, backgroundColor: themeColors.white }]}>
          <LinearGradient colors={[levelColor + '33', levelColor + '11']} style={modalStyles.bg} />
          <Ionicons name="star" size={52} color={levelColor} style={{ marginBottom: 10 }} />
          <Text style={[modalStyles.heading, { color: levelColor }]}>¡Subiste de nivel!</Text>
          <Text style={[modalStyles.sub, { color: themeColors.text }]}>Ahora sos</Text>
          <Text style={[modalStyles.levelName, { color: levelColor }]}>{levelName}</Text>
          <Pressable style={[modalStyles.btn, { backgroundColor: levelColor }]} onPress={onClose}>
            <Text style={modalStyles.btnText}>¡Genial!</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

// ─── New achievement celebration modal ───────────────────────────────────────
function NewAchievementsModal({ items, themeColors, onClose }) {
  if (!items || items.length === 0) return null;
  const first = items[0];
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <View style={modalStyles.overlay}>
        <View style={[modalStyles.sheet, { borderColor: first.color, borderWidth: 2, backgroundColor: themeColors.white }]}>
          <LinearGradient colors={[first.color + '33', first.color + '11']} style={modalStyles.bg} />
          <View style={[tileStyles.iconWrap, { backgroundColor: first.color + '33', borderColor: first.color, borderWidth: 2, width: 64, height: 64, borderRadius: 32 }]}>
            <Ionicons name={first.icon} size={34} color={first.color} />
          </View>
          <Text style={[modalStyles.heading, { color: first.color, marginTop: 12 }]}>🏆 ¡Logro desbloqueado!</Text>
          <Text style={[modalStyles.levelName, { color: themeColors.text, fontSize: 17 }]}>{first.title}</Text>
          <Text style={[modalStyles.sub, { color: themeColors.gray }]}>{first.description}</Text>
          <Text style={[modalStyles.xpBadge, { color: first.color, borderColor: first.color }]}>+{first.xp} XP</Text>
          {items.length > 1 && (
            <Text style={[modalStyles.sub, { color: themeColors.gray, marginTop: 4 }]}>y {items.length - 1} logro{items.length > 2 ? 's' : ''} más</Text>
          )}
          <Pressable style={[modalStyles.btn, { backgroundColor: first.color }]} onPress={onClose}>
            <Text style={modalStyles.btnText}>Ver mis logros</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

// ─── Main screen ─────────────────────────────────────────────────────────────
export default function AchievementsScreen({ route, user: userProp }) {
  const user = userProp ?? route?.params?.user;
  const patientId = user?.id;

  const { resolvedTheme } = useAppTheme();
  const themeColors = getThemeColors(resolvedTheme);

  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showLevelUp, setShowLevelUp] = useState(false);
  const [levelUpName, setLevelUpName] = useState('');
  const [levelUpColor, setLevelUpColor] = useState('#6366F1');
  const [newAchievements, setNewAchievements] = useState([]);
  const loadedRef = useRef(false);

  const loadData = useCallback(async () => {
    if (!patientId) return;
    setIsLoading(true);
    setError(null);
    try {
      // Load previously known achievement IDs from AsyncStorage
      const knownRaw = await AsyncStorage.getItem(KNOWN_IDS_KEY(patientId)).catch(() => null);
      const knownIds = knownRaw ? knownRaw : '';

      const result = await apiRequest(`/patients/${patientId}/achievements?knownIds=${encodeURIComponent(knownIds)}`);
      setData(result);

      const unlockedIds = (result.achievements || []).filter((a) => a.unlocked).map((a) => a.id);
      const knownSet = new Set(knownIds.split(',').filter(Boolean));

      // Detect new achievements (not previously known)
      if (loadedRef.current && knownRaw !== null) {
        const newlyUnlocked = (result.achievements || []).filter((a) => a.unlocked && !knownSet.has(a.id));
        if (newlyUnlocked.length > 0) setNewAchievements(newlyUnlocked);
      }

      // Save current unlocked IDs
      await AsyncStorage.setItem(KNOWN_IDS_KEY(patientId), unlockedIds.join(',')).catch(() => {});

      // Level-up detection
      const prevLevelRaw = await AsyncStorage.getItem(PREV_LEVEL_KEY(patientId)).catch(() => null);
      const prevLevel = prevLevelRaw ? parseInt(prevLevelRaw, 10) : null;
      if (prevLevel !== null && result.level.level > prevLevel) {
        const color = LEVEL_COLORS[result.level.level] || '#6366F1';
        setLevelUpName(result.level.name);
        setLevelUpColor(color);
        setShowLevelUp(true);
      }
      await AsyncStorage.setItem(PREV_LEVEL_KEY(patientId), String(result.level.level)).catch(() => {});
      loadedRef.current = true;
    } catch (e) {
      setError(e.message || 'No se pudieron cargar los logros');
    } finally {
      setIsLoading(false);
    }
  }, [patientId]);

  useFocusEffect(useCallback(() => { loadData(); }, [loadData]));

  const heroGradient = resolvedTheme === 'dark' ? ['#1E1B4B', '#312E81'] : ['#6366F1', '#7C3AED'];

  if (isLoading) {
    return (
      <View style={[styles.centered, { backgroundColor: themeColors.bg }]}>
        <ActivityIndicator size="large" color={themeColors.primary} />
      </View>
    );
  }

  if (error || !data) {
    return <ScreenErrorState message={error || 'Sin datos'} onRetry={loadData} themeColors={themeColors} />;
  }

  const { streak, totalXp, level, achievements, stats } = data;
  const xpToNext = level.nextLevelXp ? level.nextLevelXp - level.minXp : null;
  const xpSoFar = level.nextLevelXp ? totalXp - level.minXp : 0;
  const levelColor = LEVEL_COLORS[level.level] || '#6366F1';

  const unlocked = achievements.filter((a) => a.unlocked);
  const locked = achievements.filter((a) => !a.unlocked);

  return (
    <>
      <LevelUpModal
        visible={showLevelUp}
        levelName={levelUpName}
        levelColor={levelUpColor}
        themeColors={themeColors}
        onClose={() => setShowLevelUp(false)}
      />
      <NewAchievementsModal
        items={newAchievements}
        themeColors={themeColors}
        onClose={() => setNewAchievements([])}
      />

      <ScrollView style={{ backgroundColor: themeColors.bg }} contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        {/* Hero */}
        <LinearGradient colors={heroGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
          <LevelBadge level={level.level} name={level.name} color={levelColor} />
          <View style={styles.xpBlock}>
            <Text style={styles.xpTotal}>{totalXp} XP</Text>
            {level.nextLevelXp ? (
              <>
                <XpBar current={xpSoFar} max={xpToNext} color="#FDE68A" />
                <Text style={styles.xpSubtext}>{level.nextLevelXp - totalXp} XP para {level.nextLevelName}</Text>
              </>
            ) : (
              <Text style={styles.xpSubtext}>Nivel máximo alcanzado 🏆</Text>
            )}
          </View>
        </LinearGradient>

        {/* Streaks */}
        <Text style={[styles.sectionTitle, { color: themeColors.text }]}>Racha de registro</Text>
        <StreakCard current={streak.current} best={streak.best} themeColors={themeColors} />

        {/* Stats pills */}
        <Text style={[styles.sectionTitle, { color: themeColors.text }]}>Estadísticas</Text>
        <View style={styles.pillsRow}>
          <StatPill icon="restaurant-outline" value={stats.totalFoodLogs} label="comidas" color="#10B981" themeColors={themeColors} />
          <StatPill icon="calendar-outline" value={stats.daysLogged} label="días" color="#3B82F6" themeColors={themeColors} />
          <StatPill icon="medical-outline" value={stats.completedAppts} label="consultas" color="#6366F1" themeColors={themeColors} />
          <StatPill icon="scale-outline" value={stats.weightLogs} label="pesajes" color="#06B6D4" themeColors={themeColors} />
          <StatPill icon="flask-outline" value={stats.labResults} label="análisis" color="#8B5CF6" themeColors={themeColors} />
          {stats.goalStreak > 0 && (
            <StatPill icon="checkmark-circle-outline" value={stats.goalStreak} label="días con meta" color="#10B981" themeColors={themeColors} />
          )}
        </View>

        {/* Unlocked achievements */}
        {unlocked.length > 0 && (
          <>
            <Text style={[styles.sectionTitle, { color: themeColors.text }]}>Logros obtenidos ({unlocked.length})</Text>
            <View style={styles.tilesGrid}>
              {unlocked.map((item) => <AchievementTile key={item.id} item={item} themeColors={themeColors} />)}
            </View>
          </>
        )}

        {/* Locked achievements */}
        {locked.length > 0 && (
          <>
            <Text style={[styles.sectionTitle, { color: themeColors.text }]}>Por desbloquear ({locked.length})</Text>
            <View style={styles.tilesGrid}>
              {locked.map((item) => <AchievementTile key={item.id} item={item} themeColors={themeColors} />)}
            </View>
          </>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </>
  );
}

// ─── Level colors ─────────────────────────────────────────────────────────────
const LEVEL_COLORS = { 1: '#6B7280', 2: '#10B981', 3: '#3B82F6', 4: '#8B5CF6', 5: '#F59E0B', 6: '#EF4444' };

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  container: { paddingBottom: 40 },
  hero: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: 20, paddingVertical: 24 },
  xpBlock: { flex: 1 },
  xpTotal: { color: '#fff', fontSize: 22, fontWeight: '800', marginBottom: 6 },
  xpSubtext: { color: '#E0E7FF', fontSize: 12, marginTop: 4 },
  sectionTitle: { fontSize: 13, fontWeight: '700', letterSpacing: 0.5, textTransform: 'uppercase', marginTop: 24, marginBottom: 10, marginHorizontal: 16 },
  pillsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginHorizontal: 16 },
  tilesGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginHorizontal: 16 },
});

const xpStyles = StyleSheet.create({
  track: { height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.25)', overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4 },
});

const progStyles = StyleSheet.create({
  track: { height: 5, borderRadius: 3, backgroundColor: '#E5E7EB', overflow: 'hidden', width: '100%' },
  fill: { height: 5, borderRadius: 3 },
});

const badgeStyles = StyleSheet.create({
  wrap: { borderRadius: radius.lg, paddingHorizontal: 14, paddingVertical: 12, alignItems: 'center', minWidth: 72 },
  number: { color: '#fff', fontSize: 18, fontWeight: '900' },
  name: { color: 'rgba(255,255,255,0.85)', fontSize: 11, fontWeight: '600', marginTop: 2 },
});

const streakStyles = StyleSheet.create({
  card: { marginHorizontal: 16, borderRadius: radius.lg, padding: 16, gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center' },
  stat: { flex: 1, alignItems: 'center', gap: 4 },
  num: { fontSize: 28, fontWeight: '900' },
  label: { fontSize: 12 },
  divider: { width: 1, height: 48, marginHorizontal: 12 },
  motivBox: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: radius.md, paddingHorizontal: 10, paddingVertical: 7 },
  motivText: { fontSize: 12, fontWeight: '600', flex: 1 },
});

const pillStyles = StyleSheet.create({
  pill: { borderRadius: radius.md, paddingVertical: 10, paddingHorizontal: 12, alignItems: 'center', gap: 4, minWidth: 72 },
  value: { fontSize: 18, fontWeight: '800' },
  label: { fontSize: 11 },
});

const TILE_WIDTH = '46%';
const tileStyles = StyleSheet.create({
  tile: { width: TILE_WIDTH, borderRadius: radius.lg, padding: 14, alignItems: 'center', gap: 6, position: 'relative' },
  iconWrap: { width: 52, height: 52, borderRadius: 26, justifyContent: 'center', alignItems: 'center' },
  checkBadge: { position: 'absolute', top: 10, right: 10, width: 18, height: 18, borderRadius: 9, justifyContent: 'center', alignItems: 'center' },
  title: { fontSize: 13, fontWeight: '700', textAlign: 'center' },
  desc: { fontSize: 11, textAlign: 'center', lineHeight: 15 },
  progressWrap: { width: '100%', gap: 3, alignItems: 'stretch' },
  progressLabel: { fontSize: 10, textAlign: 'right' },
  xp: { fontSize: 12, fontWeight: '700' },
});

const modalStyles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  sheet: { backgroundColor: '#fff', borderRadius: 24, padding: 28, alignItems: 'center', width: '100%', maxWidth: 340, overflow: 'hidden' },
  bg: { ...StyleSheet.absoluteFillObject },
  heading: { fontSize: 20, fontWeight: '900', marginBottom: 4, textAlign: 'center' },
  sub: { fontSize: 14, textAlign: 'center', marginTop: 4 },
  levelName: { fontSize: 22, fontWeight: '900', textAlign: 'center', marginTop: 4 },
  xpBadge: { fontSize: 14, fontWeight: '800', borderWidth: 1.5, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 4, marginTop: 8 },
  btn: { marginTop: 20, borderRadius: radius.full, paddingHorizontal: 28, paddingVertical: 12 },
  btnText: { color: '#fff', fontWeight: '800', fontSize: 15 },
});
