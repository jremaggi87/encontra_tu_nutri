import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { ImageBackground, Platform, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { colors, getThemeColors, radius, shadows } from '../theme';
import { useAppTheme } from '../components/theme/AppThemeProvider';
import AppCard from '../components/ui/AppCard';
import Badge from '../components/ui/Badge';
import EmptyState from '../components/ui/EmptyState';
import SectionHeader from '../components/ui/SectionHeader';

const CATEGORIES = [
  { key: 'all', label: 'Todos', icon: 'apps-outline' },
  { key: 'hidratacion', label: 'Hidratación', icon: 'water-outline' },
  { key: 'alimentacion', label: 'Alimentación', icon: 'nutrition-outline' },
  { key: 'habitos', label: 'Hábitos', icon: 'time-outline' },
  { key: 'actividad', label: 'Actividad', icon: 'fitness-outline' },
  { key: 'digestivo', label: 'Digestivo', icon: 'leaf-outline' },
];

const HERO_SLIDES = [
  {
    id: 'hero-balance',
    title: 'Elegí platos balanceados',
    subtitle: 'Mitad verduras, cuarto proteína, cuarto cereal integral.',
    image: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=1400&h=800&fit=crop&auto=format',
  },
  {
    id: 'hero-hydration',
    title: 'Hidratación durante el día',
    subtitle: 'Tomá agua de forma constante y priorizá bebidas sin azúcar.',
    image: 'https://images.unsplash.com/photo-1548839140-29a749e1cf4d?w=1400&h=800&fit=crop&auto=format',
  },
  {
    id: 'hero-nutria',
    title: 'Tu Nutria te acompaña',
    subtitle: 'Tips simples y prácticos para hábitos sostenibles.',
    image: 'https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=1400&h=800&fit=crop&auto=format',
  },
];

const TIPS = [
  // Hidratación
  {
    id: 1, category: 'hidratacion',
    title: 'Empezá el día con agua',
    body: 'Tomá un vaso de agua al levantarte antes de cualquier bebida. Esto reactiva tu metabolismo y repone la deshidratación nocturna. Tu cuerpo lleva horas sin líquidos — el agua es lo primero.',
    icon: 'water-outline', color: '#3B82F6', bg: '#EFF6FF',
    badge: '💧 Hidratación',
  },
  {
    id: 2, category: 'hidratacion',
    title: '8 vasos de agua por día',
    body: 'El Ministerio de Salud recomienda 8 vasos (2 litros) de agua diarios para adultos. Esta cifra varía según actividad física, temperatura y condición de salud. En días de calor o después de ejercicio, aumentá el consumo.',
    icon: 'water', color: '#2563EB', bg: '#DBEAFE',
    badge: '💧 Hidratación',
  },
  {
    id: 3, category: 'hidratacion',
    title: 'El color de la orina te habla',
    body: 'Una orina amarillo pálido indica buena hidratación. Si es amarillo oscuro o naranja, necesitás tomar más agua. Si es completamente incolora de forma constante, podría ser señal de hiperhidratación.',
    icon: 'color-palette-outline', color: '#0EA5E9', bg: '#E0F2FE',
    badge: '💧 Hidratación',
  },
  {
    id: 4, category: 'hidratacion',
    title: 'Infusiones saludables',
    body: 'El té verde, el jengibre y las infusiones de hierbas son buenas alternativas al agua pura. El mate, bebida típica argentina, también hidrata. Lo importante es que el líquido no tenga azúcar añadida.',
    icon: 'cafe-outline', color: '#0891B2', bg: '#CFFAFE',
    badge: '💧 Hidratación',
  },
  // Alimentación
  {
    id: 5, category: 'alimentacion',
    title: 'El plato saludable',
    body: 'Imaginá tu plato dividido: la mitad en verduras y frutas, un cuarto en cereales integrales (arroz integral, pasta, pan), y el otro cuarto en proteínas (legumbres, carnes magras, huevo, lácteos). Completá con un toque de aceite saludable.',
    icon: 'pizza-outline', color: '#22C55E', bg: '#F0FDF4',
    badge: '🥗 Alimentación',
  },
  {
    id: 6, category: 'alimentacion',
    title: 'Las legumbres son superalimento',
    body: 'Lentejas, garbanzos, porotos y arvejas son proteínas vegetales de alta calidad, económicas y versátiles. Combinadas con cereales (arroz + porotos, por ejemplo) ofrecen todos los aminoácidos esenciales. Incluílas al menos 3 veces por semana.',
    icon: 'leaf-outline', color: '#15803D', bg: '#DCFCE7',
    badge: '🥗 Alimentación',
  },
  {
    id: 7, category: 'alimentacion',
    title: 'Desayuno: el combustible del día',
    body: 'Un buen desayuno debe incluir: una fruta o jugo natural (vitaminas), un lácteo (calcio), y un cereal integral (energía sostenida). Evitá saltarlo — ayuda a mantener el peso, mejora la concentración y regula el apetito durante el día.',
    icon: 'sunny-outline', color: '#F59E0B', bg: '#FFFBEB',
    badge: '🥗 Alimentación',
  },
  {
    id: 8, category: 'alimentacion',
    title: 'Leé las etiquetas nutricionales',
    body: 'El octógono negro en los paquetes indica "exceso" de azúcares, grasas, sodio o calorías. Cuantos más octógonos tenga un producto, con mayor moderación hay que consumirlo. Los productos frescos y mínimamente procesados siempre son la mejor opción.',
    icon: 'scan-outline', color: '#DC2626', bg: '#FEF2F2',
    badge: '🥗 Alimentación',
  },
  {
    id: 9, category: 'alimentacion',
    title: 'Colaciones inteligentes',
    body: 'Entre comidas principales, elegí colaciones nutritivas: una fruta, un puñado de frutos secos, yogur natural, o hummus con vegetales. Evitá las galletitas, papas fritas y golosinas que suman calorías vacías sin saciarte realmente.',
    icon: 'nutrition-outline', color: '#7C3AED', bg: '#F5F3FF',
    badge: '🥗 Alimentación',
  },
  {
    id: 10, category: 'alimentacion',
    title: 'Omega-3: grasas buenas para el corazón',
    body: 'El pescado (sardina, atún, caballa, salmón), las nueces y las semillas de chía son ricos en omega-3, ácidos grasos esenciales que protegen el corazón y el cerebro. Intentá incluir pescado al menos 2 veces por semana.',
    icon: 'heart-outline', color: '#0891B2', bg: '#E0F2FE',
    badge: '🥗 Alimentación',
  },
  // Hábitos
  {
    id: 11, category: 'habitos',
    title: 'Comer despacio: el arte del mindful eating',
    body: 'El cerebro tarda 20 minutos en registrar la señal de saciedad del estómago. Comer rápido lleva a comer de más. Masticá bien cada bocado, apoyá los cubiertos entre mordidas y comé sin pantallas. Tu digestión y tu peso te lo agradecerán.',
    icon: 'time-outline', color: '#059669', bg: '#ECFDF5',
    badge: '⏰ Hábitos',
  },
  {
    id: 12, category: 'habitos',
    title: 'El horario de las comidas importa',
    body: 'Mantener horarios regulares de comida ayuda a regular el metabolismo y el apetito. El desayuno, almuerzo y cena (con colaciones opcionales) son el patrón recomendado. Evitá comer tarde en la noche: el cuerpo procesa peor los nutrientes mientras duerme.',
    icon: 'calendar-outline', color: '#6366F1', bg: '#EEF2FF',
    badge: '⏰ Hábitos',
  },
  {
    id: 13, category: 'habitos',
    title: 'Planificá tus comidas semanales',
    body: 'Dedicar 30 minutos por semana a planificar el menú reduce el consumo de comida ultra-procesada, ahorra dinero y tiempo. Hacé una lista de compras basada en el plan y comprá en el supermercado sin hambre para evitar compras impulsivas.',
    icon: 'clipboard-outline', color: '#D97706', bg: '#FFFBEB',
    badge: '⏰ Hábitos',
  },
  {
    id: 14, category: 'habitos',
    title: 'El sueño y la nutrición van de la mano',
    body: 'Dormir menos de 7 horas aumenta el apetito (sube la grelina, la hormona del hambre) y la preferencia por alimentos calóricos. Un sueño reparador regula mejor el metabolismo. Evitá comidas copiosas y cafeína 2 horas antes de dormir.',
    icon: 'moon-outline', color: '#4F46E5', bg: '#EEF2FF',
    badge: '⏰ Hábitos',
  },
  {
    id: 15, category: 'habitos',
    title: 'Cocinar en casa: tu mejor inversión',
    body: 'Preparar tus propias comidas te da control total sobre los ingredientes. Las comidas caseras tienen en promedio menos sodio, azúcar y grasas que las del restaurante o los productos procesados. Empezá con recetas simples y aumentá la variedad gradualmente.',
    icon: 'restaurant-outline', color: '#B45309', bg: '#FEF3C7',
    badge: '⏰ Hábitos',
  },
  // Actividad física
  {
    id: 16, category: 'actividad',
    title: '30 minutos de actividad moderada diaria',
    body: 'No necesitás ir al gimnasio para mantenerte activo. Caminar a paso rápido, andar en bicicleta, nadar o bailar durante 30 minutos al día reduce el riesgo de diabetes, enfermedades cardiovasculares y algunos tipos de cáncer. Encontrá una actividad que disfrutes.',
    icon: 'walk-outline', color: '#7C3AED', bg: '#F5F3FF',
    badge: '🏃 Actividad',
  },
  {
    id: 17, category: 'actividad',
    title: 'Combinar fuerza y cardio',
    body: 'El entrenamiento de fuerza (pesas, ejercicios con el peso corporal) preserva la masa muscular y acelera el metabolismo basal. Combinado con actividad cardiovascular ofrece los mejores resultados para la composición corporal y la salud metabólica.',
    icon: 'barbell-outline', color: '#DC2626', bg: '#FEF2F2',
    badge: '🏃 Actividad',
  },
  {
    id: 18, category: 'actividad',
    title: 'Movete en el trabajo',
    body: 'El trabajo sedentario aumenta el riesgo cardiometabólico incluso en personas que hacen ejercicio fuera del trabajo. Intentá levantarte y caminar 5 minutos cada hora. Usá las escaleras en vez del ascensor. Hablá por teléfono caminando.',
    icon: 'bicycle-outline', color: '#0891B2', bg: '#E0F2FE',
    badge: '🏃 Actividad',
  },
  // Digestivo
  {
    id: 19, category: 'digestivo',
    title: 'La fibra: el gran aliado del intestino',
    body: 'La fibra alimentaria (en verduras, frutas, legumbres y cereales integrales) alimenta la microbiota intestinal, regula el tránsito, baja el colesterol y controla el azúcar en sangre. Los adultos necesitan 25-30g diarios. La mayoría consume la mitad de lo recomendado.',
    icon: 'leaf-outline', color: '#16A34A', bg: '#F0FDF4',
    badge: '🌿 Digestivo',
  },
  {
    id: 20, category: 'digestivo',
    title: 'Probióticos: cuidá tu microbiota',
    body: 'Los alimentos fermentados (yogur natural, kéfir, chucrut, kombucha) contienen probióticos que favorecen una microbiota intestinal diversa y saludable. Una microbiota equilibrada influye en la digestión, la inmunidad y hasta el estado de ánimo.',
    icon: 'shield-checkmark-outline', color: '#059669', bg: '#ECFDF5',
    badge: '🌿 Digestivo',
  },
];

const CATEGORY_IMAGE_POOL = {
  hidratacion: [
    'https://images.unsplash.com/photo-1548839140-29a749e1cf4d?w=1200&h=700&fit=crop&auto=format',
    'https://images.unsplash.com/photo-1523362628745-0c100150b504?w=1200&h=700&fit=crop&auto=format',
    'https://images.unsplash.com/photo-1496318447583-f524534e9ce1?w=1200&h=700&fit=crop&auto=format',
  ],
  alimentacion: [
    'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=1200&h=700&fit=crop&auto=format',
    'https://images.unsplash.com/photo-1498837167922-ddd27525d352?w=1200&h=700&fit=crop&auto=format',
    'https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=1200&h=700&fit=crop&auto=format',
  ],
  habitos: [
    'https://images.unsplash.com/photo-1485988412941-77a35537dae4?w=1200&h=700&fit=crop&auto=format',
    'https://images.unsplash.com/photo-1484712401471-05c7215830eb?w=1200&h=700&fit=crop&auto=format',
    'https://images.unsplash.com/photo-1494390248081-4e521a5940db?w=1200&h=700&fit=crop&auto=format',
  ],
  actividad: [
    'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?w=1200&h=700&fit=crop&auto=format',
    'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=1200&h=700&fit=crop&auto=format',
    'https://images.unsplash.com/photo-1517344884509-a0c97ec11bcc?w=1200&h=700&fit=crop&auto=format',
  ],
  digestivo: [
    'https://images.unsplash.com/photo-1623428454614-abaf005fbe90?w=1200&h=700&fit=crop&auto=format',
    'https://images.unsplash.com/photo-1547592166-23ac45744acd?w=1200&h=700&fit=crop&auto=format',
    'https://images.unsplash.com/photo-1498837167922-ddd27525d352?w=1200&h=700&fit=crop&auto=format',
  ],
};

const DEFAULT_TIP_IMAGE =
  'https://images.unsplash.com/photo-1498837167922-ddd27525d352?w=1200&h=700&fit=crop&auto=format';

const TIPS_WITH_IMAGES = TIPS.map((tip, index) => {
  const pool = CATEGORY_IMAGE_POOL[tip.category] || [DEFAULT_TIP_IMAGE];
  return {
    ...tip,
    image: pool[index % pool.length] || DEFAULT_TIP_IMAGE,
  };
});

function ActionPressable({ style, children, accessibilityRole = 'button', focusBorderColor = '#111827', ...props }) {
  return (
    <Pressable
      {...props}
      accessibilityRole={accessibilityRole}
      style={({ hovered, focused, pressed }) => [
        style,
        styles.webCursor,
        hovered && styles.interactiveHover,
        focused && [styles.interactiveFocus, { borderColor: focusBorderColor }],
        pressed && styles.interactivePressed,
      ]}
    >
      {children}
    </Pressable>
  );
}

function TipCard({ tip, bookmarked, onBookmark, themeColors, isDark, focusBorderColor }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <ActionPressable
      style={styles.tipCardPressable}
      onPress={() => setExpanded((v) => !v)}
      focusBorderColor={focusBorderColor}
      accessibilityRole="button"
      accessibilityLabel={`${expanded ? 'Contraer' : 'Expandir'} tip: ${tip.title}`}
    >
      <AppCard
        style={[
          styles.tipCard,
          {
            borderLeftColor: tip.color,
            borderLeftWidth: 4,
            backgroundColor: themeColors.white,
            borderColor: themeColors.border,
            borderWidth: isDark ? 1 : 0,
          },
        ]}
      >
        <ImageBackground source={{ uri: tip.image }} style={styles.tipMedia} imageStyle={styles.tipMediaImage} resizeMode="cover">
          <LinearGradient colors={['rgba(0,0,0,0.06)', 'rgba(0,0,0,0.6)']} style={styles.tipMediaOverlay}>
            <Text style={styles.tipMediaLabel}>{tip.badge}</Text>
          </LinearGradient>
        </ImageBackground>

        <View style={styles.tipCardHeader}>
          <View style={[styles.tipIconWrap, { backgroundColor: tip.bg }]}>
            <Ionicons name={tip.icon} size={20} color={tip.color} />
          </View>
          <View style={styles.tipCardInfo}>
            <Text style={[styles.tipCategory, { color: tip.color }]}>{tip.badge}</Text>
            <Text style={[styles.tipTitle, { color: themeColors.dark }]}>{tip.title}</Text>
          </View>
          <ActionPressable
            onPress={(event) => {
              event?.stopPropagation?.();
              onBookmark();
            }}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            focusBorderColor={focusBorderColor}
            accessibilityRole="button"
            accessibilityLabel={`${bookmarked ? 'Quitar' : 'Guardar'} tip ${tip.title} en favoritos`}
          >
            <Ionicons
              name={bookmarked ? 'bookmark' : 'bookmark-outline'}
              size={18}
              color={bookmarked ? themeColors.primary : themeColors.grayMid}
            />
          </ActionPressable>
          <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={16} color={themeColors.gray} />
        </View>
        {expanded ? <Text style={[styles.tipBody, { color: themeColors.darkMid }]}>{tip.body}</Text> : null}
      </AppCard>
    </ActionPressable>
  );
}

const TIPS_BOOKMARKS_KEY = 'nutritiontips_bookmarks';

export default function NutritionTipsScreen() {
  const navigation = useNavigation();
  const { resolvedTheme, isDark } = useAppTheme();
  const themeColors = getThemeColors(resolvedTheme);
  const focusBorderColor = isDark ? themeColors.darkMid : '#111827';
  const { width } = useWindowDimensions();
  const maxContentWidth = width >= 1200 ? 1040 : width >= 992 ? 920 : width - 32;
  const contentMaxWidth = width >= 1200 ? 1040 : width >= 992 ? 920 : '100%';
  const heroCardWidth = Math.max(280, Math.min(width - 32, maxContentWidth));
  const heroCardHeight = width >= 992 ? 220 : width >= 768 ? 190 : 164;
  const [activeCategory, setActiveCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [bookmarks, setBookmarks] = useState([]);
  const [showBookmarked, setShowBookmarked] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(TIPS_BOOKMARKS_KEY).then((val) => {
      if (val) setBookmarks(JSON.parse(val));
    });
  }, []);

  const toggleBookmark = async (id) => {
    const next = bookmarks.includes(id)
      ? bookmarks.filter((n) => n !== id)
      : [...bookmarks, id];
    setBookmarks(next);
    await AsyncStorage.setItem(TIPS_BOOKMARKS_KEY, JSON.stringify(next));
  };

  const query = search.trim().toLowerCase();
  const filtered = TIPS_WITH_IMAGES.filter((t) => {
    const matchesCat = activeCategory === 'all' || t.category === activeCategory;
    const matchesSearch = !query || t.title.toLowerCase().includes(query) || t.body.toLowerCase().includes(query);
    const matchesBookmark = !showBookmarked || bookmarks.includes(t.id);
    return matchesCat && matchesSearch && matchesBookmark;
  });
  const hasActiveFilters = query || showBookmarked || activeCategory !== 'all';

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: themeColors.background }]}>
      <LinearGradient
        colors={themeColors.gradients.orange}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.header}
      >
        <View style={styles.hCircle1} />
        <View style={styles.hCircle2} />
        <Text style={styles.headerTitle}>Tips de Nutrición</Text>
        <Text style={styles.headerSub}>{TIPS_WITH_IMAGES.length} consejos basados en evidencia científica</Text>
      </LinearGradient>

      <View style={[styles.contentWrap, { maxWidth: contentMaxWidth }]}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={heroCardWidth + 12}
          decelerationRate="fast"
          style={styles.heroScroll}
          contentContainerStyle={styles.heroContent}
        >
          {HERO_SLIDES.map((slide) => (
            <View key={slide.id} style={[styles.heroCard, { width: heroCardWidth, height: heroCardHeight }]}>
              <ImageBackground source={{ uri: slide.image }} style={styles.heroImage} imageStyle={styles.heroImageStyle} resizeMode="cover">
                <LinearGradient colors={['rgba(0,0,0,0.12)', 'rgba(0,0,0,0.68)']} style={styles.heroOverlay}>
                  <Text style={styles.heroTitle}>{slide.title}</Text>
                  <Text style={styles.heroSub}>{slide.subtitle}</Text>
                </LinearGradient>
              </ImageBackground>
            </View>
          ))}
        </ScrollView>
      </View>

      {/* Category filter */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={[styles.filterScroll, { backgroundColor: themeColors.white, borderBottomColor: themeColors.border }]}
        contentContainerStyle={styles.filterContent}
      >
        {CATEGORIES.map((cat) => (
          <ActionPressable
            key={cat.key}
            style={[
              styles.filterChip,
              { borderColor: themeColors.border, backgroundColor: themeColors.white },
              activeCategory === cat.key && [styles.filterChipActive, { borderColor: themeColors.orange, backgroundColor: themeColors.orange }],
            ]}
            onPress={() => setActiveCategory(cat.key)}
            focusBorderColor={focusBorderColor}
            accessibilityRole="button"
            accessibilityLabel={`Filtrar tips por ${cat.label}`}
          >
            <Ionicons name={cat.icon} size={14} color={activeCategory === cat.key ? '#fff' : themeColors.gray} />
            <Text style={[styles.filterChipText, { color: themeColors.gray }, activeCategory === cat.key && styles.filterChipTextActive]}>
              {cat.label}
            </Text>
          </ActionPressable>
        ))}
      </ScrollView>

      <View style={[styles.contentWrap, { maxWidth: contentMaxWidth }]}>
        {/* Search bar */}
        <View style={[styles.searchRow, { backgroundColor: themeColors.white, borderBottomColor: themeColors.border }]}>
          <View style={[styles.searchWrap, { backgroundColor: themeColors.background, borderColor: themeColors.border }]}>
            <Ionicons name="search-outline" size={16} color={themeColors.grayMid} />
            <TextInput
              style={[styles.searchInput, { color: themeColors.dark }]}
              placeholder="Buscar tips..."
              placeholderTextColor={themeColors.grayMid}
              value={search}
              onChangeText={setSearch}
              returnKeyType="search"
              accessibilityLabel="Buscar consejos de nutricion"
            />
            {search.length > 0 ? (
              <ActionPressable
                onPress={() => setSearch('')}
                focusBorderColor={focusBorderColor}
                accessibilityRole="button"
                accessibilityLabel="Limpiar busqueda de tips"
              >
                <Ionicons name="close-circle-outline" size={16} color={themeColors.grayMid} />
              </ActionPressable>
            ) : null}
          </View>
          <ActionPressable
            style={[
              styles.bookmarkFilter,
              { backgroundColor: themeColors.white, borderColor: themeColors.orange },
              showBookmarked && [styles.bookmarkFilterActive, { backgroundColor: themeColors.orange }],
            ]}
            onPress={() => setShowBookmarked(!showBookmarked)}
            focusBorderColor={focusBorderColor}
            accessibilityRole="button"
            accessibilityLabel={showBookmarked ? 'Mostrar todos los tips' : 'Mostrar solo tips guardados'}
          >
            <Ionicons
              name={showBookmarked ? 'bookmark' : 'bookmark-outline'}
              size={18}
              color={showBookmarked ? '#fff' : themeColors.orange}
            />
          </ActionPressable>
        </View>

        <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
          <SectionHeader
            title="Consejos disponibles"
            subtitle={showBookmarked ? 'Mostrando guardados' : 'Explorá y guardá tus favoritos'}
            right={
              <Badge
                label={`${filtered.length} resultado${filtered.length !== 1 ? 's' : ''}`}
                backgroundColor={isDark ? '#1F2937' : '#FFF7ED'}
                color={isDark ? '#FDBA74' : '#9A3412'}
              />
            }
            style={styles.resultsHeader}
          />
          {filtered.length === 0 ? (
            <EmptyState
              icon="search-outline"
              title="Sin resultados"
              description={query ? `No encontramos tips para "${search}".` : 'No hay tips con este filtro.'}
              ctaLabel={hasActiveFilters ? 'Limpiar filtros' : 'Ver guías alimentarias'}
              onCta={hasActiveFilters ? () => {
                setSearch('');
                setShowBookmarked(false);
                setActiveCategory('all');
              } : () => navigation.navigate('FoodGuides')}
              secondaryLabel="Ir a educación nutricional"
              onSecondary={() => navigation.navigate('NutritionalEducation')}
            />
          ) : (
            filtered.map((tip) => (
              <TipCard
                key={tip.id}
                tip={tip}
                bookmarked={bookmarks.includes(tip.id)}
                onBookmark={() => toggleBookmark(tip.id)}
                themeColors={themeColors}
                isDark={isDark}
                focusBorderColor={focusBorderColor}
              />
            ))
          )}
          <AppCard
            style={[
              styles.footer,
              {
                backgroundColor: themeColors.white,
                borderColor: themeColors.border,
                borderWidth: isDark ? 1 : 0,
              },
            ]}
          >
            <Text style={[styles.footerText, { color: themeColors.gray }]}>
              Información basada en las recomendaciones del Ministerio de Salud Argentina y la OMS.{'\n'}
              Consultá siempre a tu nutricionista para una guía personalizada.
            </Text>
          </AppCard>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  webCursor: Platform.OS === 'web' ? { cursor: 'pointer' } : {},
  interactiveHover: { opacity: 0.96 },
  interactiveFocus: { borderWidth: 2, borderColor: '#111827' },
  interactivePressed: { opacity: 0.9, transform: [{ scale: 0.985 }] },
  root: { flex: 1, backgroundColor: colors.background },
  contentWrap: { width: '100%', alignSelf: 'center' },

  header: { paddingTop: 24, paddingBottom: 24, paddingHorizontal: 24, overflow: 'hidden' },
  hCircle1: { position: 'absolute', width: 180, height: 180, borderRadius: 90, backgroundColor: 'rgba(255,255,255,0.07)', top: -50, right: -40 },
  hCircle2: { position: 'absolute', width: 120, height: 120, borderRadius: 60, backgroundColor: 'rgba(255,255,255,0.05)', bottom: -20, left: -20 },
  headerTitle: { fontSize: 26, fontWeight: '900', color: '#fff', marginBottom: 4 },
  headerSub: { fontSize: 14, color: 'rgba(255,255,255,0.85)' },

  // Hero carousel
  heroScroll: { marginTop: 12 },
  heroContent: { gap: 12, paddingHorizontal: 16, paddingBottom: 10 },
  heroCard: { borderRadius: radius.xl, overflow: 'hidden' },
  heroImage: { flex: 1, justifyContent: 'flex-end' },
  heroImageStyle: { borderRadius: radius.xl },
  heroOverlay: { paddingHorizontal: 14, paddingVertical: 12 },
  heroTitle: { color: '#fff', fontSize: 16, fontWeight: '800', marginBottom: 2 },
  heroSub: { color: 'rgba(255,255,255,0.9)', fontSize: 12, lineHeight: 16 },

  // Filter
  filterScroll: { flexShrink: 0, backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.border },
  filterContent: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingVertical: 12 },
  filterChip: { flexDirection: 'row', alignItems: 'center', gap: 5, borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.full, paddingHorizontal: 12, paddingVertical: 7, backgroundColor: colors.white },
  filterChipActive: { borderColor: '#F97316', backgroundColor: '#F97316' },
  filterChipText: { fontSize: 13, color: colors.gray, fontWeight: '600' },
  filterChipTextActive: { color: '#fff', fontWeight: '700' },

  // Search
  searchRow: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingVertical: 10, backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.border },
  searchWrap: {
    flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: colors.background, borderRadius: radius.lg,
    borderWidth: 1.5, borderColor: colors.border, paddingHorizontal: 12, paddingVertical: 8,
  },
  searchInput: { flex: 1, fontSize: 14, color: colors.dark, padding: 0 },
  bookmarkFilter: {
    width: 42, height: 42, borderRadius: radius.lg,
    backgroundColor: colors.white, borderWidth: 1.5, borderColor: '#F97316',
    alignItems: 'center', justifyContent: 'center',
  },
  bookmarkFilterActive: { backgroundColor: '#F97316' },

  list: { padding: 16, paddingTop: 8, paddingBottom: 40 },
  resultsHeader: { marginTop: 6, marginBottom: 10 },

  // Tip card
  tipCardPressable: { marginBottom: 10 },
  tipCard: {
    backgroundColor: colors.white, borderRadius: radius.xl,
    padding: 14,
  },
  tipMedia: { height: 138, borderRadius: radius.lg, overflow: 'hidden', marginBottom: 12, justifyContent: 'flex-end' },
  tipMediaImage: { borderRadius: radius.lg },
  tipMediaOverlay: { paddingHorizontal: 10, paddingVertical: 8 },
  tipMediaLabel: { fontSize: 11, fontWeight: '700', color: '#fff' },
  tipCardHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  tipIconWrap: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  tipCardInfo: { flex: 1 },
  tipCategory: { fontSize: 11, fontWeight: '700', marginBottom: 4 },
  tipTitle: { fontSize: 15, fontWeight: '800', color: colors.dark, lineHeight: 20 },
  tipBody: { fontSize: 13, color: colors.darkMid, lineHeight: 20, marginTop: 10 },

  footer: { backgroundColor: colors.white, borderRadius: radius.xl, padding: 14, marginTop: 8 },
  footerText: { fontSize: 12, color: colors.gray, lineHeight: 18, textAlign: 'center', fontStyle: 'italic' },
});
