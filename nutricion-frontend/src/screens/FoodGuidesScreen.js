import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { Image, Linking, Platform, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { colors, getThemeColors, radius, shadows } from '../theme';
import { useAppTheme } from '../components/theme/AppThemeProvider';
import AppCard from '../components/ui/AppCard';
import Badge from '../components/ui/Badge';
import EmptyState from '../components/ui/EmptyState';
import PrimaryButton from '../components/ui/PrimaryButton';
import SectionHeader from '../components/ui/SectionHeader';

const mascotSource = require('../../assets/mascot-nutria.png');
const guiasBannerSource = require('../../assets/guias-alimentarias-banner.png');

const OFFICIAL_URL = 'https://www.argentina.gob.ar/salud/guias-alimentarias';
const BOOKMARKS_KEY = 'foodguides_bookmarks';

const GUIAS = [
  {
    num: 1,
    title: 'Variedad y actividad física',
    summary: 'Incorporar diariamente alimentos de todos los grupos y realizar actividad física.',
    detail: 'Una alimentación variada garantiza el aporte de todos los nutrientes esenciales. Los grupos alimentarios son: verduras y frutas, legumbres y cereales, leche/yogur/queso, carnes y huevo, aceites y grasas. Combinalos en cada comida del día.',
    icon: 'grid-outline',
    color: '#22C55E',
    gradient: ['#22C55E', '#15803D'],
    tips: ['Comé al menos un alimento de cada grupo por día', 'Realizá 30 min de actividad física moderada', 'Evitá el sedentarismo prolongado'],
    image: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=600&h=200&fit=crop&auto=format',
  },
  {
    num: 2,
    title: 'Hidratación con agua segura',
    summary: 'Tomar a diario 8 vasos de agua segura.',
    detail: 'El agua es esencial para todas las funciones vitales del organismo. Debe ser la bebida principal de cada día. El agua potable, de red o embotellada, es la opción más saludable y económica para hidratarse.',
    icon: 'water-outline',
    color: '#3B82F6',
    gradient: ['#3B82F6', '#1D4ED8'],
    tips: ['8 vasos (2 litros) de agua por día', 'Tomá agua antes de sentir sed', 'Llevá una botella a todos lados', 'Evitá reemplazar el agua con gaseosas o jugos'],
    image: 'https://images.unsplash.com/photo-1548839140-29a749e1cf4d?w=600&h=200&fit=crop&auto=format',
  },
  {
    num: 3,
    title: '5 porciones de frutas y verduras',
    summary: 'Consumir a diario 5 porciones de frutas y verduras en variedad de tipos y colores.',
    detail: 'Las frutas y verduras aportan vitaminas, minerales, fibra y agua. La variedad de colores garantiza distintos fitoquímicos y antioxidantes. Incluí frutas y verduras en cada comida, preferentemente crudas o cocidas al vapor.',
    icon: 'nutrition-outline',
    color: '#F59E0B',
    gradient: ['#F59E0B', '#D97706'],
    tips: ['Sumá verdura en el almuerzo y la cena', 'Elegí fruta de estación como postre o colación', 'Variá los colores: verde, rojo, amarillo, naranja, violeta', 'La mitad del plato debe ser verduras'],
    image: 'https://images.unsplash.com/photo-1610832958506-aa56368176cf?w=600&h=200&fit=crop&auto=format',
  },
  {
    num: 4,
    title: 'Reducir el consumo de sal',
    summary: 'Reducir el uso de sal y el consumo de alimentos con alto contenido de sodio.',
    detail: 'El exceso de sodio aumenta el riesgo de hipertensión arterial y enfermedades cardiovasculares. El consumo recomendado no supera los 5 g de sal por día (una cucharadita de té). Gran parte del sodio que consumimos viene de los alimentos procesados.',
    icon: 'warning-outline',
    color: '#EF4444',
    gradient: ['#EF4444', '#B91C1C'],
    tips: ['Quitá el salero de la mesa', 'No agregues sal extra a las comidas', 'Leé etiquetas: elegí productos con menos sodio', 'Usá hierbas y especias para saborizar'],
    image: 'https://images.unsplash.com/photo-1518611012118-696072aa579a?w=600&h=200&fit=crop&auto=format',
  },
  {
    num: 5,
    title: 'Limitar ultraprocesados',
    summary: 'Limitar el consumo de bebidas azucaradas y alimentos con elevado contenido de grasas, azúcar y sal.',
    detail: 'Los alimentos ultraprocesados (golosinas, snacks, gaseosas, comidas rápidas) aportan calorías vacías y favorecen el sobrepeso, la obesidad y las enfermedades crónicas. Reservalos para ocasiones especiales.',
    icon: 'close-circle-outline',
    color: '#F97316',
    gradient: ['#F97316', '#EA580C'],
    tips: ['Limitá gaseosas y jugos artificiales', 'Evitá snacks y golosinas a diario', 'Preferí preparaciones caseras', 'Leé la lista de ingredientes: menos ingredientes = más natural'],
    image: 'https://images.unsplash.com/photo-1559181567-c3190ca9be46?w=600&h=200&fit=crop&auto=format',
  },
  {
    num: 6,
    title: 'Legumbres, cereales y tubérculos',
    summary: 'Consumir legumbres, cereales preferentemente integrales, papa, batata, choclo o mandioca.',
    detail: 'Las legumbres (lentejas, porotos, garbanzos, soja) son excelente fuente de proteínas vegetales, fibra y hierro. Los cereales integrales aportan más fibra, vitaminas del complejo B y minerales que los refinados.',
    icon: 'leaf-outline',
    color: '#84CC16',
    gradient: ['#84CC16', '#4D7C0F'],
    tips: ['Comé legumbres al menos 3 veces por semana', 'Elegí pan y arroz integrales', 'Incluí papa o batata como acompañamiento', 'Las legumbres reemplazan a la carne en proteínas'],
    image: 'https://images.unsplash.com/photo-1515543904379-3d757abe528b?w=600&h=200&fit=crop&auto=format',
  },
  {
    num: 7,
    title: 'Lácteos descremados',
    summary: 'Consumir leche, yogur o queso preferentemente descremados.',
    detail: 'Los lácteos son la principal fuente de calcio para la formación y mantenimiento de huesos y dientes. Se recomiendan 3 porciones diarias. La versión descremada tiene menos grasas saturadas manteniendo el mismo calcio.',
    icon: 'cube-outline',
    color: '#A78BFA',
    gradient: ['#A78BFA', '#7C3AED'],
    tips: ['3 porciones de lácteos por día', 'Elegí yogur natural sin azúcar añadida', 'El queso untable descremado es buena opción', 'La leche en polvo descremada tiene el mismo calcio'],
    image: 'https://images.unsplash.com/photo-1550583724-b2692b85b150?w=600&h=200&fit=crop&auto=format',
  },
  {
    num: 8,
    title: 'Carnes magras y huevo',
    summary: 'Al consumir carnes quitarles la grasa visible, aumentar el consumo de pescado e incluir huevo.',
    detail: 'Las carnes aportan proteínas de alto valor biológico, hierro de alta biodisponibilidad y zinc. El pescado, además, aporta ácidos grasos omega-3 beneficiosos para el corazón. El huevo es alimento nutritivo y económico.',
    icon: 'restaurant-outline',
    color: '#FB923C',
    gradient: ['#FB923C', '#C2410C'],
    tips: ['Retirá la grasa visible y la piel del pollo', 'Comé pescado al menos 2 veces por semana', 'El huevo puede consumirse a diario', 'Preferí métodos de cocción sin grasa: horno, vapor, plancha'],
    image: 'https://images.unsplash.com/photo-1607623814075-e51df1bdc82f?w=600&h=200&fit=crop&auto=format',
  },
  {
    num: 9,
    title: 'Grasas saludables',
    summary: 'Consumir aceites vegetales como condimento, frutas secas o semillas.',
    detail: 'Los aceites vegetales crudos (girasol, oliva, canola) aportan ácidos grasos esenciales y vitamina E. Las frutas secas (nueces, almendras) y semillas son fuente de grasas insaturadas, proteínas y fibra.',
    icon: 'sunny-outline',
    color: '#FBBF24',
    gradient: ['#FBBF24', '#B45309'],
    tips: ['Usá aceite de oliva o girasol en crudo para condimentar', 'Un puñado de nueces o almendras como colación', 'Agregá semillas de chía o lino a yogures o ensaladas', 'Evitá el aceite recalentado'],
    image: 'https://images.unsplash.com/photo-1471943311424-646960669fbc?w=600&h=200&fit=crop&auto=format',
  },
  {
    num: 10,
    title: 'Alcohol con responsabilidad',
    summary: 'El consumo de bebidas alcohólicas debe ser responsable. Niños, adolescentes y embarazadas no deben consumirlas.',
    detail: 'El alcohol no forma parte de una alimentación saludable. Su consumo excesivo aumenta el riesgo de enfermedades del hígado, ciertos tipos de cáncer, accidentes y violencia. Niños, adolescentes, embarazadas y madres lactantes deben evitarlo completamente.',
    icon: 'ban-outline',
    color: '#6B7280',
    gradient: ['#6B7280', '#374151'],
    tips: ['Si consumís alcohol, hacelo con moderación', 'No manejes luego de consumir alcohol', 'Los niños y adolescentes no deben consumir alcohol', 'Las embarazadas deben evitarlo completamente'],
    image: 'https://images.unsplash.com/photo-1570831739435-6601aa3fa4fb?w=600&h=200&fit=crop&auto=format',
  },
];

const normalizeSearchText = (value) =>
  (value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const STOP_WORDS = new Set(['y', 'de', 'la', 'el', 'los', 'las', 'del', 'para', 'con']);

function ActionPressable({ style, activeOpacity, children, accessibilityRole = 'button', focusBorderColor = '#111827', ...props }) {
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

function GuiaCard({ item, expanded, onToggle, bookmarked, onBookmark, themeColors, isDark, focusBorderColor }) {
  return (
    <ActionPressable
      style={styles.cardPressable}
      onPress={onToggle}
      activeOpacity={0.88}
      focusBorderColor={focusBorderColor}
      accessibilityRole="button"
      accessibilityLabel={`${expanded ? 'Contraer' : 'Expandir'} guía ${item.num}: ${item.title}`}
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
          colors={item.gradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.cardNumBg}
        >
          <Text style={styles.cardNum}>{item.num}</Text>
        </LinearGradient>

        <View style={styles.cardMain}>
          <View style={styles.cardHeader}>
            <View style={styles.cardTitleWrap}>
              <Text style={[styles.cardTitle, { color: themeColors.dark }]}>{item.title}</Text>
              <Text style={[styles.cardSummary, { color: themeColors.gray }]}>{item.summary}</Text>
            </View>
            <ActionPressable
              onPress={onBookmark}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              focusBorderColor={focusBorderColor}
              accessibilityRole="button"
              accessibilityLabel={`${bookmarked ? 'Quitar' : 'Guardar'} guía ${item.num} en favoritos`}
            >
              <Ionicons
                name={bookmarked ? 'bookmark' : 'bookmark-outline'}
                size={20}
                color={bookmarked ? themeColors.primary : themeColors.grayMid}
              />
            </ActionPressable>
            <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={18} color={themeColors.gray} />
          </View>

          {expanded ? (
            <View style={styles.cardExpanded}>
              <Text style={[styles.cardDetail, { color: themeColors.darkMid }]}>{item.detail}</Text>
              <View style={styles.tipsList}>
                {item.tips.map((tip, i) => (
                  <View key={i} style={styles.tipItem}>
                    <View style={[styles.tipDot, { backgroundColor: item.color }]} />
                    <Text style={[styles.tipItemText, { color: themeColors.dark }]}>{tip}</Text>
                  </View>
                ))}
              </View>
            </View>
          ) : null}
        </View>
      </AppCard>
    </ActionPressable>
  );
}

export default function FoodGuidesScreen({ route }) {
  const navigation = useNavigation();
  const { resolvedTheme, isDark } = useAppTheme();
  const themeColors = getThemeColors(resolvedTheme);
  const focusBorderColor = isDark ? themeColors.darkMid : '#111827';
  const { width } = useWindowDimensions();
  const contentMaxWidth = width >= 1200 ? 1040 : width >= 992 ? 920 : '100%';
  const bannerHeight = width >= 1200 ? 320 : width >= 992 ? 280 : width >= 768 ? 240 : 200;
  const [expandedIndex, setExpandedIndex] = useState(null);
  const [search, setSearch] = useState('');
  const [bookmarks, setBookmarks] = useState([]);
  const [showBookmarked, setShowBookmarked] = useState(false);
  const [pendingAutoExpand, setPendingAutoExpand] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(BOOKMARKS_KEY).then((val) => {
      if (val) setBookmarks(JSON.parse(val));
    });
  }, []);

  useEffect(() => {
    const initialQuery =
      typeof route?.params?.initialQuery === 'string' ? route.params.initialQuery.trim() : '';
    if (initialQuery) {
      setSearch(initialQuery);
      setShowBookmarked(false);
      setExpandedIndex(null);
      setPendingAutoExpand(true);
    }
  }, [route?.params?.initialQuery]);

  const toggleBookmark = async (num) => {
    const next = bookmarks.includes(num)
      ? bookmarks.filter((n) => n !== num)
      : [...bookmarks, num];
    setBookmarks(next);
    await AsyncStorage.setItem(BOOKMARKS_KEY, JSON.stringify(next));
  };

  const toggle = (i) => setExpandedIndex(expandedIndex === i ? null : i);

  const query = normalizeSearchText(search);
  const queryTokens = query
    .split(' ')
    .map((token) => token.trim())
    .filter((token) => token && !STOP_WORDS.has(token));

  const filtered = GUIAS.filter((g) => {
    const searchableText = normalizeSearchText(`${g.title} ${g.summary} ${g.detail}`);
    const matchesSearch =
      queryTokens.length === 0 || queryTokens.every((token) => searchableText.includes(token));
    const matchesBookmark = !showBookmarked || bookmarks.includes(g.num);
    return matchesSearch && matchesBookmark;
  });
  const hasActiveFilters = query || showBookmarked;

  useEffect(() => {
    if (!pendingAutoExpand) return;
    if (!filtered.length) {
      setPendingAutoExpand(false);
      return;
    }
    const firstMatchIndex = GUIAS.indexOf(filtered[0]);
    setExpandedIndex(firstMatchIndex >= 0 ? firstMatchIndex : null);
    setPendingAutoExpand(false);
  }, [filtered, pendingAutoExpand]);

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: themeColors.background }]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

        {/* Header */}
        <LinearGradient
          colors={themeColors.gradients.green}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.header}
        >
          <View style={styles.hCircle1} />
          <View style={styles.hCircle2} />
          <View style={styles.headerInner}>
            <View style={styles.headerText}>
              <Text style={styles.headerTitle}>Guías Alimentarias</Text>
              <Text style={styles.headerSub}>Para la Población Argentina</Text>
              <Text style={styles.headerYear}>Ministerio de Salud · Edición 2016</Text>
            </View>
            <View style={styles.headerMediaGrid}>
              <Image source={guiasBannerSource} style={styles.headerMediaMain} resizeMode="cover" />
              <View style={styles.headerMediaCol}>
                <Image source={mascotSource} style={styles.headerMediaSmall} resizeMode="cover" />
                <Image source={guiasBannerSource} style={styles.headerMediaSmall} resizeMode="cover" />
              </View>
            </View>
          </View>
        </LinearGradient>

        <View style={[styles.contentWrap, { maxWidth: contentMaxWidth }]}>
          {/* Banner */}
          <View style={[styles.bannerWrap, { height: bannerHeight }]}>
            <Image source={guiasBannerSource} style={[styles.bannerImg, { height: bannerHeight }]} resizeMode="contain" />
            <LinearGradient
              colors={['transparent', 'rgba(0,0,0,0.6)']}
              style={styles.bannerOverlay}
            >
              <Text style={styles.bannerText}>Basado en evidencia científica y adaptado a los hábitos de la población argentina</Text>
            </LinearGradient>
          </View>

          {/* Search + filter */}
          <View style={styles.searchRow}>
            <View
              style={[
                styles.searchWrap,
                { backgroundColor: themeColors.white, borderColor: themeColors.border },
              ]}
            >
              <Ionicons name="search-outline" size={16} color={themeColors.grayMid} style={styles.searchIcon} />
              <TextInput
                style={[styles.searchInput, { color: themeColors.dark }]}
                placeholder="Buscar guía..."
                placeholderTextColor={themeColors.grayMid}
                value={search}
                onChangeText={setSearch}
                returnKeyType="search"
              />
              {search.length > 0 ? (
                <ActionPressable
                  onPress={() => setSearch('')}
                  focusBorderColor={focusBorderColor}
                  accessibilityRole="button"
                  accessibilityLabel="Limpiar búsqueda"
                >
                  <Ionicons name="close-circle-outline" size={16} color={themeColors.grayMid} />
                </ActionPressable>
              ) : null}
            </View>
            <ActionPressable
              style={[
                styles.bookmarkFilter,
                { backgroundColor: themeColors.white, borderColor: themeColors.primary },
                showBookmarked && styles.bookmarkFilterActive,
              ]}
              onPress={() => setShowBookmarked(!showBookmarked)}
              focusBorderColor={focusBorderColor}
              accessibilityRole="button"
              accessibilityLabel={showBookmarked ? 'Mostrar todas las guías' : 'Mostrar solo guías guardadas'}
            >
              <Ionicons
                name={showBookmarked ? 'bookmark' : 'bookmark-outline'}
                size={18}
                color={showBookmarked ? '#fff' : themeColors.primary}
              />
            </ActionPressable>
          </View>

          {/* Intro */}
          <AppCard style={[styles.introCard, { backgroundColor: themeColors.primaryLight }]}>
            <View style={styles.introIcon}>
              <Ionicons name="information-circle-outline" size={22} color={themeColors.primary} />
            </View>
            <Text style={[styles.introText, { color: themeColors.darkMid }]}>
              Las Guías Alimentarias para la Población Argentina son 10 mensajes clave basados en evidencia científica que orientan hacia una alimentación saludable y la prevención de enfermedades crónicas.
            </Text>
          </AppCard>

        {/* 10 messages */}
        <SectionHeader
          title="Los 10 mensajes clave"
          subtitle={showBookmarked ? 'Mostrando solo guardadas' : 'Tocá cada mensaje para ver más información'}
          right={
            <Badge
              label={`${filtered.length} guía${filtered.length !== 1 ? 's' : ''}`}
              backgroundColor={isDark ? '#1F2937' : '#ECFDF5'}
              color={isDark ? '#86EFAC' : '#166534'}
            />
          }
          style={styles.sectionHeader}
        />

        {filtered.length === 0 ? (
          <EmptyState
            icon="search-outline"
            title="Sin guías para este filtro"
            description={query ? `No encontramos guías para "${search}".` : 'Probá con otra búsqueda o quitá guardados.'}
            ctaLabel={hasActiveFilters ? 'Limpiar filtros' : 'Ver educación nutricional'}
            onCta={hasActiveFilters ? () => {
              setSearch('');
              setShowBookmarked(false);
            } : () => navigation.navigate('NutritionalEducation')}
            secondaryLabel="Ver tips"
            onSecondary={() => navigation.navigate('NutritionTips')}
          />
        ) : (
          filtered.map((item) => {
            const i = GUIAS.indexOf(item);
            return (
              <GuiaCard
                key={item.num}
                item={item}
                expanded={expandedIndex === i}
                onToggle={() => toggle(i)}
                bookmarked={bookmarks.includes(item.num)}
                onBookmark={() => toggleBookmark(item.num)}
                themeColors={themeColors}
                isDark={isDark}
                focusBorderColor={focusBorderColor}
              />
            );
          })
        )}

          {/* Official link */}
          <PrimaryButton
            label="Ver guías oficiales en argentina.gob.ar"
            onPress={() => Linking.openURL(OFFICIAL_URL)}
            icon={<Ionicons name="globe-outline" size={18} color="#fff" />}
            gradient={themeColors.gradients.green}
            style={styles.officialBtn}
          />
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { paddingBottom: 40 },
  contentWrap: { width: '100%', alignSelf: 'center' },

  // Header
  header: { paddingTop: 28, paddingBottom: 28, paddingHorizontal: 24, overflow: 'hidden' },
  hCircle1: { position: 'absolute', width: 200, height: 200, borderRadius: 100, backgroundColor: 'rgba(255,255,255,0.07)', top: -60, right: -40 },
  hCircle2: { position: 'absolute', width: 130, height: 130, borderRadius: 65, backgroundColor: 'rgba(255,255,255,0.05)', bottom: -20, left: -20 },
  headerInner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerText: { flex: 1 },
  headerTitle: { fontSize: 26, fontWeight: '900', color: '#fff', marginBottom: 4 },
  headerSub: { fontSize: 15, color: 'rgba(255,255,255,0.9)', fontWeight: '600', marginBottom: 2 },
  headerYear: { fontSize: 12, color: 'rgba(255,255,255,0.7)' },
  headerMediaGrid: {
    width: 126,
    height: 90,
    borderRadius: radius.lg,
    overflow: 'hidden',
    flexDirection: 'row',
    gap: 4,
  },
  headerMediaMain: { flex: 1, height: '100%' },
  headerMediaCol: { width: 44, gap: 4 },
  headerMediaSmall: { width: '100%', flex: 1, borderRadius: 10 },

  // Banner
  bannerWrap: { overflow: 'hidden', position: 'relative', backgroundColor: '#0f172a' },
  bannerImg: { width: '100%' },
  bannerOverlay: { ...StyleSheet.absoluteFillObject, justifyContent: 'flex-end', padding: 14 },
  bannerText: { fontSize: 12, color: '#fff', lineHeight: 17, fontStyle: 'italic' },

  // Search
  searchRow: { flexDirection: 'row', gap: 10, marginHorizontal: 16, marginTop: 14, marginBottom: 4 },
  searchWrap: {
    flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: colors.white, borderRadius: radius.lg,
    borderWidth: 1.5, borderColor: colors.border, paddingHorizontal: 12, paddingVertical: 9,
    ...shadows.sm,
  },
  searchIcon: { flexShrink: 0 },
  searchInput: { flex: 1, fontSize: 14, color: colors.dark, padding: 0 },
  bookmarkFilter: {
    width: 44, height: 44, borderRadius: radius.lg,
    backgroundColor: colors.white, borderWidth: 1.5, borderColor: colors.primary,
    alignItems: 'center', justifyContent: 'center', ...shadows.sm,
  },
  bookmarkFilterActive: { backgroundColor: colors.primary },

  // Intro
  introCard: {
    flexDirection: 'row', gap: 12, alignItems: 'flex-start',
    marginHorizontal: 16, marginTop: 16, marginBottom: 8,
    backgroundColor: colors.primaryLight, borderRadius: radius.xl, padding: 14,
  },
  introIcon: { flexShrink: 0, marginTop: 1 },
  introText: { flex: 1, fontSize: 13, color: colors.dark, lineHeight: 20 },

  // Section
  sectionHeader: { marginHorizontal: 16, marginTop: 20, marginBottom: 14 },

  // Guia card
  cardPressable: { marginHorizontal: 16, marginBottom: 10 },
  card: {
    flexDirection: 'row', gap: 12,
    backgroundColor: colors.white, borderRadius: radius.xl,
    padding: 14,
  },
  cardNumBg: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  cardNum: { fontSize: 16, fontWeight: '900', color: '#fff' },
  cardMain: { flex: 1 },
  cardHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  cardTitleWrap: { flex: 1 },
  cardTitle: { fontSize: 15, fontWeight: '800', marginBottom: 3 },
  cardSummary: { fontSize: 12, lineHeight: 17 },
  cardExpanded: { marginTop: 12 },
  cardDetail: { fontSize: 13, color: colors.darkMid, lineHeight: 20, marginBottom: 12 },
  tipsList: { gap: 6 },
  tipItem: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  tipDot: { width: 8, height: 8, borderRadius: 4, marginTop: 5, flexShrink: 0 },
  tipItemText: { fontSize: 13, lineHeight: 19, flex: 1 },

  // Official button
  officialBtn: { marginHorizontal: 16, marginTop: 20 },
});
