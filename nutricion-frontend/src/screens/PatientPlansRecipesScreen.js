import { useCallback, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { apiRequest } from '../services/api';
import { showToast } from '../services/feedback';
import { getHttpErrorState } from '../services/httpErrors';
import { exportSectionsToPdf } from '../utils/pdfExport';
import { listNutritionContentByNutritionist, markNutritionContentAssigned } from '../services/nutritionContentLibraryStorage';
import { colors, getThemeColors, radius, shadows } from '../theme';
import { useAppTheme } from '../components/theme/AppThemeProvider';
import AppCard from '../components/ui/AppCard';
import Badge from '../components/ui/Badge';
import EmptyState from '../components/ui/EmptyState';
import PrimaryButton from '../components/ui/PrimaryButton';
import ScreenErrorState from '../components/ui/ScreenErrorState';
import SectionHeader from '../components/ui/SectionHeader';

const TABS = ['Planes', 'Recetas', 'Anamnesis'];
const TAB_ICONS = ['nutrition-outline', 'restaurant-outline', 'clipboard-outline'];
const TABS_NUTRI = ['Planes', 'Recetas'];
const TAB_ICONS_NUTRI = ['nutrition-outline', 'restaurant-outline'];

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

function StatusBadge({ status, themeColors }) {
  const isActive = status === 'active';
  const label = isActive ? 'Activo' : status || 'Sin estado';
  return (
    <Badge
      label={label}
      icon={<View style={[styles.statusDot, { backgroundColor: isActive ? themeColors.primary : themeColors.grayMid }]} />}
      backgroundColor={isActive ? themeColors.primaryLight : themeColors.border}
      color={isActive ? themeColors.primary : themeColors.gray}
    />
  );
}

function PlanCard({ plan, onDownload, themeColors, isDark, focusBorderColor }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <ActionPressable
      style={[
        styles.card,
        {
          backgroundColor: themeColors.white,
          borderColor: themeColors.border,
          borderWidth: isDark ? 1 : 0,
        },
      ]}
      onPress={() => setExpanded((v) => !v)}
      activeOpacity={0.88}
      focusBorderColor={focusBorderColor}
      accessibilityRole="none"
    >
      <View style={styles.cardTop}>
        <View style={styles.cardIconWrap}>
          <LinearGradient colors={themeColors.gradients.teal} style={styles.cardIcon}>
            <Ionicons name="nutrition-outline" size={18} color="#fff" />
          </LinearGradient>
        </View>
        <View style={styles.cardInfo}>
          <Text style={[styles.cardTitle, { color: themeColors.dark }]}>{plan.title || 'Sin título'}</Text>
          {plan.nutritionist_name ? (
            <Text style={[styles.cardMeta, { color: themeColors.gray }]}>por {plan.nutritionist_name}</Text>
          ) : null}
        </View>
        <View style={styles.cardRight}>
          <StatusBadge status={plan.status} themeColors={themeColors} />
          <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={16} color={themeColors.gray} style={{ marginTop: 6 }} />
        </View>
      </View>

      {expanded ? (
        <View style={[styles.cardBody, { borderTopColor: themeColors.border }]}>
          {plan.content ? (
            <Text style={[styles.cardContent, { color: themeColors.darkMid }]}>{plan.content}</Text>
          ) : (
            <Text style={[styles.cardContentEmpty, { color: themeColors.grayMid }]}>Sin contenido disponible.</Text>
          )}
          <PrimaryButton
            label="Descargar PDF"
            onPress={() => onDownload(plan)}
            icon={<Ionicons name="download-outline" size={14} color="#fff" />}
            gradient={themeColors.gradients.teal}
            style={styles.pdfBtn}
          />
        </View>
      ) : null}
    </ActionPressable>
  );
}

function RecipeCard({ recipe, onDownload, themeColors, isDark, focusBorderColor }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <ActionPressable
      style={[
        styles.card,
        {
          backgroundColor: themeColors.white,
          borderColor: themeColors.border,
          borderWidth: isDark ? 1 : 0,
        },
      ]}
      onPress={() => setExpanded((v) => !v)}
      activeOpacity={0.88}
      focusBorderColor={focusBorderColor}
      accessibilityRole="none"
    >
      <View style={styles.cardTop}>
        <View style={styles.cardIconWrap}>
          <LinearGradient colors={themeColors.gradients.gold} style={styles.cardIcon}>
            <Ionicons name="restaurant-outline" size={18} color="#fff" />
          </LinearGradient>
        </View>
        <View style={styles.cardInfo}>
          <Text style={[styles.cardTitle, { color: themeColors.dark }]}>{recipe.title || 'Sin título'}</Text>
          {recipe.nutritionist_name ? (
            <Text style={[styles.cardMeta, { color: themeColors.gray }]}>por {recipe.nutritionist_name}</Text>
          ) : null}
        </View>
        <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={16} color={themeColors.gray} />
      </View>

      {expanded ? (
        <View style={[styles.cardBody, { borderTopColor: themeColors.border }]}>
          {recipe.ingredients ? (
            <>
              <Text style={[styles.cardSectionLabel, { color: themeColors.gray }]}>Ingredientes</Text>
              <Text style={[styles.cardContent, { color: themeColors.darkMid }]}>{recipe.ingredients}</Text>
            </>
          ) : null}
          {recipe.instructions ? (
            <>
              <Text style={[styles.cardSectionLabel, { color: themeColors.gray }]}>Instrucciones</Text>
              <Text style={[styles.cardContent, { color: themeColors.darkMid }]}>{recipe.instructions}</Text>
            </>
          ) : null}
          <PrimaryButton
            label="Descargar PDF"
            onPress={() => onDownload(recipe)}
            icon={<Ionicons name="download-outline" size={14} color="#fff" />}
            gradient={themeColors.gradients.teal}
            style={styles.pdfBtn}
          />
        </View>
      ) : null}
    </ActionPressable>
  );
}

function AnamnesisTab({ user, anamnesis, onRefresh, navigation, themeColors, isDark, focusBorderColor }) {
  if (!anamnesis) {
    return (
      <EmptyState
        icon="clipboard-outline"
        title="Sin anamnesis"
        description="Tu nutricionista puede enviarte un formulario de anamnesis para conocer tu historial nutricional."
        ctaLabel="Ver mis nutricionistas"
        onCta={() => navigation.navigate('MyNutritionists')}
        secondaryLabel="Recargar"
        onSecondary={onRefresh}
      />
    );
  }

  if (anamnesis.status === 'pending') {
    return (
      <View style={styles.pendingContainer}>
        <AppCard style={styles.pendingCard}>
          <LinearGradient colors={['#0F766E', '#0D9488']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.pendingHeader}>
            <View style={styles.pendingIconWrap}>
              <Ionicons name="clipboard-outline" size={28} color="#fff" />
            </View>
            <Text style={styles.pendingTitle}>Anamnesis pendiente</Text>
            <Text style={styles.pendingSub}>Tu nutricionista te solicita que completes tu historial nutricional</Text>
          </LinearGradient>
          <View style={[styles.pendingBody, { backgroundColor: themeColors.white }]}>
            <View style={styles.pendingInfoRow}>
              <Ionicons name="time-outline" size={16} color="#D97706" />
              <Text style={styles.pendingInfoText}>Este formulario solo lleva 5-10 minutos</Text>
            </View>
            <View style={styles.pendingInfoRow}>
              <Ionicons name="lock-closed-outline" size={16} color={themeColors.primary} />
              <Text style={[styles.pendingInfoText, { color: themeColors.darkMid }]}>Tu información es privada y solo la verá tu nutricionista</Text>
            </View>
            <PrimaryButton
              label="Completar anamnesis"
              onPress={() =>
                navigation.navigate('AnamnesisForm', {
                  anamnesisId: anamnesis.id,
                  patientId: user.id,
                  readOnly: false,
                })
              }
              icon={<Ionicons name="pencil-outline" size={16} color="#fff" />}
              gradient={themeColors.gradients.teal}
              style={styles.startBtn}
            />
          </View>
        </AppCard>
      </View>
    );
  }

  // Completed anamnesis — read only view
  const FIELDS = [
    { label: 'Motivo de consulta', key: 'motivo_consulta', icon: 'flag-outline', color: '#16A34A' },
    { label: 'Objetivo del tratamiento', key: 'objetivo_tratamiento', icon: 'trending-up-outline', color: '#0891B2' },
    { label: 'Antecedentes personales', key: 'antecedentes_personales', icon: 'medical-outline', color: '#EF4444' },
    { label: 'Medicamentos', key: 'medicamentos', icon: 'tablet-portrait-outline', color: '#7C3AED' },
    { label: 'Alergias e intolerancias', key: 'alergias_intolerancias', icon: 'warning-outline', color: '#F97316' },
    { label: 'Restricciones alimentarias', key: 'restricciones_alimentarias', icon: 'ban-outline', color: '#DC2626' },
    { label: 'Actividad física', key: 'actividad_fisica', icon: 'fitness-outline', color: '#7C3AED' },
    { label: 'Horas de sueño', key: 'horas_sueno', icon: 'moon-outline', color: '#4F46E5' },
    { label: 'Nivel de estrés', key: 'nivel_estres', icon: 'pulse-outline', color: '#EF4444' },
    { label: 'Comidas por día', key: 'comidas_por_dia', icon: 'restaurant-outline', color: '#F97316' },
    { label: 'Observaciones', key: 'observaciones_paciente', icon: 'chatbubble-outline', color: colors.gray },
  ];

  return (
    <View>
      <View style={styles.completedBanner}>
        <Ionicons name="checkmark-circle-outline" size={16} color="#16A34A" />
        <Text style={styles.completedText}>Anamnesis completada</Text>
        <ActionPressable
          style={[styles.editAnamnesisBtn, { borderColor: themeColors.primary }]}
          onPress={() =>
            navigation.navigate('AnamnesisForm', {
              anamnesisId: anamnesis.id,
              patientId: user.id,
              readOnly: false,
            })
          }
          activeOpacity={0.85}
          focusBorderColor={focusBorderColor}
        >
          <Ionicons name="pencil-outline" size={14} color={themeColors.primary} />
          <Text style={[styles.editAnamnesisBtnText, { color: themeColors.primary }]}>Editar</Text>
        </ActionPressable>
      </View>

      {FIELDS.filter((f) => anamnesis[f.key]).map((f) => (
        <AppCard
          key={f.key}
          style={[
            styles.anamnesisCard,
          ]}
        >
          <View style={[styles.anamnesisCardIcon, { backgroundColor: `${f.color}15` }]}>
            <Ionicons name={f.icon} size={16} color={f.color} />
          </View>
          <View style={styles.anamnesisCardInfo}>
            <Text style={[styles.anamnesisCardLabel, { color: themeColors.gray }]}>{f.label}</Text>
            <Text style={[styles.anamnesisCardValue, { color: themeColors.dark }]}>{anamnesis[f.key]}</Text>
          </View>
        </AppCard>
      ))}

      {anamnesis.peso_actual ? (
        <View style={styles.measRow}>
          {[
            { label: 'Peso actual', value: `${anamnesis.peso_actual} kg`, icon: 'barbell-outline' },
            { label: 'Talla', value: anamnesis.talla ? `${anamnesis.talla} cm` : '-', icon: 'resize-outline' },
            { label: 'Peso deseado', value: anamnesis.peso_deseado ? `${anamnesis.peso_deseado} kg` : '-', icon: 'trending-down-outline' },
          ].map((s) => (
            <AppCard
              key={s.label}
              style={[
                styles.measCard,
              ]}
            >
              <Ionicons name={s.icon} size={18} color={themeColors.primary} />
              <Text style={[styles.measValue, { color: themeColors.dark }]}>{s.value}</Text>
              <Text style={[styles.measLabel, { color: themeColors.gray }]}>{s.label}</Text>
            </AppCard>
          ))}
        </View>
      ) : null}
    </View>
  );
}

export default function PatientPlansRecipesScreen({ user, route }) {
  const { resolvedTheme, isDark } = useAppTheme();
  const themeColors = getThemeColors(resolvedTheme);
  const focusBorderColor = isDark ? themeColors.darkMid : '#111827';
  const navigation = useNavigation();
  const { width } = useWindowDimensions();
  const contentMaxWidth = width >= 1280 ? 1040 : width >= 1024 ? 920 : '100%';

  const patient = route?.params?.patient;
  const isNutritionistView = !!patient && user?.userType === 'nutritionist';
  const patientId = isNutritionistView ? patient.id : user?.id;

  const [plans, setPlans] = useState([]);
  const [recipes, setRecipes] = useState([]);
  const [anamnesis, setAnamnesis] = useState(null);
  const [activeTab, setActiveTab] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState(null);

  // Nutritionist assign state
  const [libraryItems, setLibraryItems] = useState([]);
  const [assignModalVisible, setAssignModalVisible] = useState(false);
  const [assignType, setAssignType] = useState('plan'); // 'plan' | 'recipe'
  const [isAssigning, setIsAssigning] = useState(false);

  const loadData = async () => {
    if (!isNutritionistView && user?.userType !== 'patient') return;
    if (!patientId) return;
    try {
      setLoadError(null);
      const [plansRes, recipesRes] = await Promise.all([
        apiRequest(`/patients/${patientId}/plans`),
        apiRequest(`/patients/${patientId}/recipes`),
      ]);
      setPlans(plansRes.plans || []);
      setRecipes(recipesRes.recipes || []);
    } catch (error) {
      setLoadError(getHttpErrorState(error, 'No se pudo cargar el seguimiento'));
      showToast({
        type: 'error',
        title: 'No se pudo cargar contenido',
        message: error instanceof Error ? error.message : 'Intentá nuevamente.',
      });
    }
    if (!isNutritionistView) {
      try {
        const aRes = await apiRequest(`/patients/${patientId}/anamnesis`);
        setAnamnesis(aRes.anamnesis || null);
      } catch {
        // silent
      }
    }
    if (isNutritionistView && user?.id) {
      try {
        const items = await listNutritionContentByNutritionist(user.id);
        setLibraryItems(items);
      } catch {
        // silent
      }
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  useFocusEffect(useCallback(() => { loadData(); }, [user?.id, user?.userType, patientId]));

  const downloadPlanPdf = async (plan) => {
    try {
      await exportSectionsToPdf({
        fileName: `plan-${plan.title || plan.id}`,
        title: `Plan nutricional: ${plan.title || 'Sin título'}`,
        sections: [
          { heading: 'Estado', body: plan.status || '-' },
          { heading: 'Contenido', body: plan.content || '-' },
        ],
      });
      showToast({ type: 'success', title: 'PDF generado', message: 'La descarga debería iniciar en breve.' });
    } catch (error) {
      showToast({
        type: 'error',
        title: 'No se pudo descargar el PDF',
        message: error instanceof Error ? error.message : 'Intentá nuevamente.',
      });
    }
  };

  const downloadRecipePdf = async (recipe) => {
    try {
      await exportSectionsToPdf({
        fileName: `receta-${recipe.title || recipe.id}`,
        title: `Receta: ${recipe.title || 'Sin título'}`,
        sections: [
          { heading: 'Ingredientes', body: recipe.ingredients || '-' },
          { heading: 'Instrucciones', body: recipe.instructions || '-' },
        ],
      });
      showToast({ type: 'success', title: 'PDF generado', message: 'La descarga debería iniciar en breve.' });
    } catch (error) {
      showToast({
        type: 'error',
        title: 'No se pudo descargar el PDF',
        message: error instanceof Error ? error.message : 'Intentá nuevamente.',
      });
    }
  };

  const openAssignModal = (type) => {
    setAssignType(type);
    setAssignModalVisible(true);
  };

  const handleAssign = async (item) => {
    setIsAssigning(true);
    try {
      const endpoint = item.type === 'recipe'
        ? `/nutritionists/${user.id}/patients/${patientId}/recipes`
        : `/nutritionists/${user.id}/patients/${patientId}/plans`;
      const body = item.type === 'recipe'
        ? { requesterId: user.id, title: item.title, ingredients: item.ingredients || item.content || '', instructions: item.instructions || '' }
        : { requesterId: user.id, title: item.title, content: item.content || '', status: 'active', source: 'library' };
      await apiRequest(endpoint, { method: 'POST', body: JSON.stringify(body) });
      await markNutritionContentAssigned({ itemId: item.id, patientIds: [patientId] });
      showToast({ type: 'success', title: `${item.type === 'recipe' ? 'Receta' : 'Plan'} asignado a ${patient?.name || 'paciente'}` });
      setAssignModalVisible(false);
      await loadData();
    } catch (err) {
      showToast({ type: 'error', title: 'No se pudo asignar', message: err?.message });
    } finally {
      setIsAssigning(false);
    }
  };

  if (!isNutritionistView && user?.userType !== 'patient') {
    return (
      <SafeAreaView style={[styles.root, { backgroundColor: themeColors.background }]}>
        <EmptyState
          icon="document-text-outline"
          title="Solo para pacientes"
          description="Esta pantalla está disponible únicamente para perfiles de paciente."
          ctaLabel="Volver al inicio"
          onCta={() => navigation.navigate('Dashboard')}
          secondaryLabel={user?.userType === 'nutritionist' ? 'Ver pacientes' : undefined}
          onSecondary={user?.userType === 'nutritionist' ? () => navigation.navigate('NutritionistPatients') : undefined}
        />
      </SafeAreaView>
    );
  }

  if (loadError) {
    return (
      <SafeAreaView style={[styles.root, { backgroundColor: themeColors.background }]}>
        <View style={styles.errorWrap}>
          <ScreenErrorState
            title={loadError.title}
            description={loadError.description}
            icon={loadError.icon}
            retryLabel={loadError.retryLabel}
            onRetry={loadData}
            secondaryLabel="Volver al inicio"
            onSecondary={() => navigation.navigate('Dashboard')}
          />
        </View>
      </SafeAreaView>
    );
  }

  const activeTabs = isNutritionistView ? TABS_NUTRI : TABS;
  const activeTabIcons = isNutritionistView ? TAB_ICONS_NUTRI : TAB_ICONS;
  const tabCounts = isNutritionistView
    ? [plans.length, recipes.length]
    : [plans.length, recipes.length, anamnesis ? 1 : 0];
  let anamnesisStatValue = '-';
  if (anamnesis?.status === 'completed') { anamnesisStatValue = '✓'; }
  else if (anamnesis) { anamnesisStatValue = '…'; }

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: themeColors.background }]}>
      {/* Header */}
      <LinearGradient colors={themeColors.gradients.gold} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.header}>
        <View style={styles.hCircle} />
        <View style={styles.headerInner}>
          <View style={styles.headerIconWrap}>
            <Ionicons name="document-text-outline" size={24} color="#fff" />
          </View>
          <View>
            <Text style={styles.headerTitle}>{isNutritionistView ? `Planes y Recetas · ${patient?.name || 'Paciente'}` : 'Mis Planes y Recetas'}</Text>
            <Text style={styles.headerSub}>{plans.length} planes · {recipes.length} recetas</Text>
          </View>
        </View>
        <View style={styles.flowHint}>
          <Ionicons name="trail-sign-outline" size={12} color="rgba(255,255,255,0.9)" />
          <Text style={styles.flowHintText}>Flujo: Seguimiento {'>'} Planes y recetas</Text>
        </View>
        <Text style={styles.backHint}>Podés volver desde Menú a tu inicio en cualquier momento.</Text>
        {/* Stats strip */}
        <View style={styles.statsRow}>
          {[
            { label: 'Planes', value: plans.length, icon: 'nutrition-outline' },
            { label: 'Recetas', value: recipes.length, icon: 'restaurant-outline' },
            { label: 'Anamnesis', value: anamnesisStatValue, icon: 'clipboard-outline' },
          ].map((s, i) => (
            <View key={s.label} style={[styles.statItem, i > 0 && styles.statItemBorder]}>
              <Text style={styles.statValue}>{s.value}</Text>
              <Text style={styles.statLabel}>{s.label}</Text>
            </View>
          ))}
        </View>
      </LinearGradient>

      {/* Tabs */}
      <View style={[styles.tabBar, { backgroundColor: themeColors.white, borderBottomColor: themeColors.border }]}>
        {activeTabs.map((tab, i) => (
          <ActionPressable
            key={tab}
            style={[styles.tab, activeTab === i && [styles.tabActive, { borderBottomColor: themeColors.primary }]]}
            onPress={() => setActiveTab(i)}
            activeOpacity={0.75}
            focusBorderColor={focusBorderColor}
          >
            <Ionicons name={activeTabIcons[i]} size={15} color={activeTab === i ? themeColors.primary : themeColors.gray} />
            <Text style={[styles.tabText, { color: themeColors.gray }, activeTab === i && [styles.tabTextActive, { color: themeColors.primary }]]}>{tab}</Text>
            {tabCounts[i] > 0 ? (
              <View style={[styles.tabBadge, { backgroundColor: themeColors.border }, activeTab === i && [styles.tabBadgeActive, { backgroundColor: themeColors.primaryLight }]]}>
                <Text style={[styles.tabBadgeText, { color: themeColors.gray }, activeTab === i && [styles.tabBadgeTextActive, { color: themeColors.primary }]]}>
                  {tabCounts[i]}
                </Text>
              </View>
            ) : null}
          </ActionPressable>
        ))}
      </View>

      {/* Content */}
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={themeColors.primary} />}
      >
        <View style={[styles.contentWrap, { maxWidth: contentMaxWidth }]}>
          <SectionHeader
            title={activeTabs[activeTab]}
            subtitle={
              activeTab === 0
                ? `${plans.length} plan${plans.length === 1 ? '' : 'es'} cargados`
                : activeTab === 1
                  ? `${recipes.length} receta${recipes.length === 1 ? '' : 's'} cargadas`
                  : anamnesis
                    ? 'Historial nutricional disponible'
                    : 'Pendiente de completar'
            }
            style={styles.contentHeader}
          />
          {activeTab === 0 && (
            <>
              {isNutritionistView && (
                <Pressable
                  style={[styles.assignBtn, { backgroundColor: themeColors.primaryLight, borderColor: themeColors.primary }]}
                  onPress={() => openAssignModal('plan')}
                >
                  <Ionicons name="add-circle-outline" size={18} color={themeColors.primary} />
                  <Text style={[styles.assignBtnText, { color: themeColors.primary }]}>Asignar plan desde biblioteca</Text>
                </Pressable>
              )}
              {plans.length > 0 ? (
                plans.map((plan) => (
                  <PlanCard key={plan.id} plan={plan} onDownload={downloadPlanPdf} themeColors={themeColors} isDark={isDark} focusBorderColor={focusBorderColor} />
                ))
              ) : (
                <EmptyState
                  icon="nutrition-outline"
                  title="Sin planes aún"
                  description={isNutritionistView ? 'Podés asignar planes desde tu biblioteca.' : 'Cuando tu nutricionista te cree un plan nutricional, aparecerá aquí.'}
                  ctaLabel={isNutritionistView ? 'Asignar plan' : 'Buscar nutricionista'}
                  onCta={isNutritionistView ? () => openAssignModal('plan') : () => navigation.navigate('Discover')}
                  secondaryLabel={isNutritionistView ? 'Ver biblioteca' : 'Ver mis nutricionistas'}
                  onSecondary={isNutritionistView ? () => navigation.navigate('NutritionistContentLibrary') : () => navigation.navigate('MyNutritionists')}
                />
              )}
            </>
          )}

          {activeTab === 1 && (
            <>
              {isNutritionistView && (
                <Pressable
                  style={[styles.assignBtn, { backgroundColor: '#FFF7ED', borderColor: '#F97316' }]}
                  onPress={() => openAssignModal('recipe')}
                >
                  <Ionicons name="add-circle-outline" size={18} color="#F97316" />
                  <Text style={[styles.assignBtnText, { color: '#F97316' }]}>Asignar receta desde biblioteca</Text>
                </Pressable>
              )}
              {recipes.length > 0 ? (
                recipes.map((recipe) => (
                  <RecipeCard key={recipe.id} recipe={recipe} onDownload={downloadRecipePdf} themeColors={themeColors} isDark={isDark} focusBorderColor={focusBorderColor} />
                ))
              ) : (
                <EmptyState
                  icon="restaurant-outline"
                  title="Sin recetas aún"
                  description={isNutritionistView ? 'Podés asignar recetas desde tu biblioteca.' : 'Tu nutricionista podrá enviarte recetas personalizadas.'}
                  ctaLabel={isNutritionistView ? 'Asignar receta' : 'Buscar nutricionista'}
                  onCta={isNutritionistView ? () => openAssignModal('recipe') : () => navigation.navigate('Discover')}
                  secondaryLabel={isNutritionistView ? 'Ver biblioteca' : 'Ver mis nutricionistas'}
                  onSecondary={isNutritionistView ? () => navigation.navigate('NutritionistContentLibrary') : () => navigation.navigate('MyNutritionists')}
                />
              )}
            </>
          )}

          {activeTab === 2 && !isNutritionistView && (
            <AnamnesisTab
              user={user}
              anamnesis={anamnesis}
              onRefresh={loadData}
              navigation={navigation}
              themeColors={themeColors}
              isDark={isDark}
              focusBorderColor={focusBorderColor}
            />
          )}
        </View>
      </ScrollView>

      {/* Assign modal */}
      {isNutritionistView && (
        <Modal visible={assignModalVisible} transparent animationType="slide" onRequestClose={() => setAssignModalVisible(false)}>
          <Pressable style={styles.modalOverlay} onPress={() => setAssignModalVisible(false)}>
            <Pressable style={[styles.modalSheet, { backgroundColor: themeColors.white }]} onPress={() => {}}>
              <View style={[styles.modalHandle, { backgroundColor: themeColors.border }]} />
              <Text style={[styles.modalTitle, { color: themeColors.dark }]}>
                {assignType === 'plan' ? '📋 Asignar plan a ' : '🍴 Asignar receta a '}{patient?.name || 'paciente'}
              </Text>
              {(() => {
                const filtered = libraryItems.filter((item) => assignType === 'recipe' ? item.type === 'recipe' : item.type !== 'recipe');
                if (filtered.length === 0) {
                  return (
                    <View style={styles.modalEmpty}>
                      <Text style={[styles.modalEmptyText, { color: themeColors.gray }]}>
                        No tenés {assignType === 'plan' ? 'planes' : 'recetas'} en tu biblioteca.
                      </Text>
                      <Pressable onPress={() => { setAssignModalVisible(false); navigation.navigate('NutritionistContentLibrary'); }}>
                        <Text style={[styles.modalEmptyLink, { color: themeColors.primary }]}>Ir a mi biblioteca →</Text>
                      </Pressable>
                    </View>
                  );
                }
                return (
                  <ScrollView style={styles.modalList} showsVerticalScrollIndicator={false}>
                    {filtered.map((item) => (
                      <Pressable
                        key={item.id}
                        style={[styles.modalItem, { borderColor: themeColors.border, backgroundColor: themeColors.background }]}
                        onPress={() => !isAssigning && handleAssign(item)}
                      >
                        <View style={styles.modalItemInfo}>
                          <Text style={[styles.modalItemTitle, { color: themeColors.dark }]} numberOfLines={1}>{item.title || 'Sin título'}</Text>
                          <Text style={[styles.modalItemSub, { color: themeColors.gray }]} numberOfLines={2}>{item.content || item.ingredients || ''}</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={16} color={themeColors.primary} />
                      </Pressable>
                    ))}
                  </ScrollView>
                );
              })()}
            </Pressable>
          </Pressable>
        </Modal>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  errorWrap: { flex: 1, paddingHorizontal: 16, justifyContent: 'center' },

  // Header
  header: { paddingTop: 20, paddingBottom: 20, paddingHorizontal: 20, overflow: 'hidden' },
  hCircle: { position: 'absolute', width: 180, height: 180, borderRadius: 90, backgroundColor: 'rgba(255,255,255,0.08)', top: -50, right: -30 },
  headerInner: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 16 },
  headerIconWrap: { width: 48, height: 48, borderRadius: 15, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 20, fontWeight: '900', color: '#fff' },
  headerSub: { fontSize: 13, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
  flowHint: { marginBottom: 8, alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: radius.full, paddingHorizontal: 10, paddingVertical: 5 },
  flowHintText: { color: 'rgba(255,255,255,0.92)', fontSize: 11, fontWeight: '700' },
  backHint: { marginBottom: 10, fontSize: 12, color: 'rgba(255,255,255,0.9)' },
  statsRow: { flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: radius.xl, paddingVertical: 12 },
  statItem: { flex: 1, alignItems: 'center' },
  statItemBorder: { borderLeftWidth: 1, borderLeftColor: 'rgba(255,255,255,0.25)' },
  statValue: { fontSize: 20, fontWeight: '900', color: '#fff' },
  statLabel: { fontSize: 11, color: 'rgba(255,255,255,0.8)', marginTop: 1 },

  // Tabs
  tabBar: { flexDirection: 'row', backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.border },
  tab: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingVertical: 13 },
  tabActive: { borderBottomWidth: 2.5, borderBottomColor: colors.primary },
  tabText: { fontSize: 13, fontWeight: '600', color: colors.gray },
  tabTextActive: { color: colors.primary, fontWeight: '800' },
  tabBadge: { paddingHorizontal: 6, paddingVertical: 1, borderRadius: radius.full, backgroundColor: colors.border },
  tabBadgeActive: { backgroundColor: colors.primaryLight },
  tabBadgeText: { fontSize: 10, fontWeight: '700', color: colors.gray },
  tabBadgeTextActive: { color: colors.primary },

  content: { padding: 16, paddingBottom: 40 },
  contentWrap: { width: '100%', alignSelf: 'center' },
  contentHeader: { marginBottom: 10 },

  // Card
  card: { backgroundColor: colors.white, borderRadius: radius.xl, marginBottom: 10, overflow: 'hidden', ...shadows.card },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  cardIconWrap: { flexShrink: 0 },
  cardIcon: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  cardInfo: { flex: 1 },
  cardTitle: { fontSize: 15, fontWeight: '800', color: colors.dark },
  cardMeta: { fontSize: 12, color: colors.gray, marginTop: 2 },
  cardRight: { alignItems: 'flex-end', gap: 2 },
  cardBody: { paddingHorizontal: 14, paddingBottom: 14, borderTopWidth: 1, borderTopColor: colors.border },
  cardSectionLabel: { fontSize: 11, fontWeight: '700', color: colors.gray, textTransform: 'uppercase', letterSpacing: 0.4, marginTop: 12, marginBottom: 4 },
  cardContent: { fontSize: 13, color: colors.darkMid, lineHeight: 20 },
  cardContentEmpty: { fontSize: 13, color: colors.grayMid, fontStyle: 'italic', marginTop: 8 },

  statusDot: { width: 5, height: 5, borderRadius: 3 },

  pdfBtn: { alignSelf: 'flex-start', marginTop: 12 },

  // Empty states
  emptyTab: { alignItems: 'center', paddingVertical: 48, gap: 10, paddingHorizontal: 24 },
  emptyTabTitle: { fontSize: 17, fontWeight: '800', color: colors.dark },
  emptyTabText: { fontSize: 13, color: colors.gray, textAlign: 'center', lineHeight: 19 },
  fullEmpty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  fullEmptyText: { color: colors.gray, fontSize: 14 },

  // Anamnesis pending
  pendingContainer: { paddingVertical: 8 },
  pendingCard: { borderRadius: radius.xl, overflow: 'hidden' },
  pendingHeader: { padding: 20, alignItems: 'center', gap: 8 },
  pendingIconWrap: { width: 56, height: 56, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  pendingTitle: { fontSize: 18, fontWeight: '900', color: '#fff' },
  pendingSub: { fontSize: 13, color: 'rgba(255,255,255,0.85)', textAlign: 'center', lineHeight: 18 },
  pendingBody: { backgroundColor: colors.white, padding: 16, gap: 12 },
  pendingInfoRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  pendingInfoText: { flex: 1, fontSize: 13, color: colors.darkMid, lineHeight: 19 },
  startBtn: { marginTop: 4 },

  // Anamnesis completed
  completedBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#DCFCE7', borderRadius: radius.lg, padding: 12, marginBottom: 12 },
  completedText: { flex: 1, fontSize: 13, color: '#16A34A', fontWeight: '700' },
  editAnamnesisBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1.5, borderColor: colors.primary, borderRadius: radius.md, paddingHorizontal: 10, paddingVertical: 5 },
  editAnamnesisBtnText: { fontSize: 12, color: colors.primary, fontWeight: '700' },
  anamnesisCard: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, borderRadius: radius.xl, padding: 14, marginBottom: 8 },
  anamnesisCardIcon: { width: 36, height: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  anamnesisCardInfo: { flex: 1 },
  anamnesisCardLabel: { fontSize: 11, fontWeight: '700', color: colors.gray, textTransform: 'uppercase', letterSpacing: 0.4, marginBottom: 3 },
  anamnesisCardValue: { fontSize: 14, color: colors.dark, lineHeight: 20 },
  measRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  measCard: { flex: 1, borderRadius: radius.xl, padding: 12, alignItems: 'center', gap: 4 },
  measValue: { fontSize: 17, fontWeight: '900', color: colors.dark },
  measLabel: { fontSize: 11, color: colors.gray, fontWeight: '600', textAlign: 'center' },

  // Nutritionist assign button
  assignBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1.5, borderRadius: radius.xl, padding: 12, marginBottom: 10 },
  assignBtnText: { fontSize: 14, fontWeight: '700', flex: 1 },

  // Assign modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modalSheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingTop: 12, paddingHorizontal: 16, paddingBottom: 32, maxHeight: '75%' },
  modalHandle: { width: 40, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: 16 },
  modalTitle: { fontSize: 17, fontWeight: '900', marginBottom: 16 },
  modalList: { flex: 1 },
  modalItem: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: radius.xl, padding: 14, marginBottom: 8 },
  modalItemInfo: { flex: 1, marginRight: 8 },
  modalItemTitle: { fontSize: 14, fontWeight: '700' },
  modalItemSub: { fontSize: 12, marginTop: 2 },
  modalEmpty: { paddingVertical: 32, alignItems: 'center', gap: 10 },
  modalEmptyText: { fontSize: 14, textAlign: 'center' },
  modalEmptyLink: { fontSize: 14, fontWeight: '700' },
});
