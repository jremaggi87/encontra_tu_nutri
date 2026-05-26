import { useCallback, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Image,
  ImageBackground,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { apiRequest } from '../services/api';
import { getHttpErrorState } from '../services/httpErrors';
import {
  DEFAULT_NUTRITIONIST_MODULES,
  getNutritionistModules,
} from '../services/nutritionistModulesStorage';
import { colors, getThemeColors, radius, shadows } from '../theme';
import TestifyTechFooter from '../components/TestifyTechFooter';
import AppCard from '../components/ui/AppCard';
import Badge from '../components/ui/Badge';
import ScreenErrorState from '../components/ui/ScreenErrorState';
import SectionHeader from '../components/ui/SectionHeader';
import { useAppTheme } from '../components/theme/AppThemeProvider';
import MatchCelebrationModal from '../components/ui/MatchCelebrationModal';
import AsyncStorage from '@react-native-async-storage/async-storage';

const mascotSource = require('../../assets/mascot-nutria.png');
const guiasBannerSource = require('../../assets/guias-alimentarias-banner.png');

const PATIENT_ACTIONS = [
  {
    key: 'records',
    title: 'Mis Registros',
    subtitle: 'Peso, comidas y actividad',
    icon: 'journal-outline',
    route: 'FoodLog',
    gradient: colors.gradients.teal,
    image: 'https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=400&h=300&fit=crop&auto=format',
  },
  {
    key: 'find',
    title: 'Encontrar mi nutri',
    subtitle: 'Búsqueda, mapa y match',
    icon: 'search-outline',
    route: 'FindMyNutri',
    gradient: colors.gradients.green,
    image: 'https://images.unsplash.com/photo-1559589689-577aabd1db4f?w=400&h=300&fit=crop&auto=format',
  },
  {
    key: 'my-nutris',
    title: 'Mis nutricionistas',
    subtitle: 'Agenda y conversaciones',
    icon: 'people-outline',
    route: 'MyNutritionists',
    gradient: colors.gradients.blue,
    image: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=400&h=300&fit=crop&auto=format',
  },
  {
    key: 'lab',
    title: 'Análisis clínicos',
    subtitle: 'Registrar mis estudios',
    icon: 'flask-outline',
    route: 'LabResults',
    gradient: colors.gradients.indigo,
    image: 'https://images.unsplash.com/photo-1576671081837-49000212a370?w=400&h=300&fit=crop&auto=format',
  },
  {
    key: 'reminders',
    title: 'Recordatorios',
    subtitle: 'Agua, comidas y peso',
    icon: 'alarm-outline',
    route: 'Reminders',
    gradient: colors.gradients.coral,
    image: 'https://images.unsplash.com/photo-1506784983877-45594efa4cbe?w=400&h=300&fit=crop&auto=format',
  },
  {
    key: 'plans',
    title: 'Planes y recetas',
    subtitle: 'Contenido recibido',
    icon: 'document-text-outline',
    route: 'PatientPlansRecipes',
    gradient: colors.gradients.purple,
    image: 'https://images.unsplash.com/photo-1466637574441-749b8f19452f?w=400&h=300&fit=crop&auto=format',
  },
  {
    key: 'patient-education',
    title: 'Material educativo',
    subtitle: 'Recursos de tu nutricionista',
    icon: 'book-outline',
    route: 'PatientEducationMaterials',
    gradient: colors.gradients.green,
    image: 'https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=400&h=300&fit=crop&auto=format',
  },
];

const SHARED_ACTIONS = [
  {
    key: 'appointments',
    title: 'Mis turnos',
    subtitle: 'Gestionar agenda',
    icon: 'calendar-outline',
    route: 'Appointments',
    gradient: colors.gradients.purple,
    image: 'https://images.unsplash.com/photo-1506784983877-45594efa4cbe?w=400&h=300&fit=crop&auto=format',
  },
  {
    key: 'profile',
    title: 'Mi perfil',
    subtitle: 'Datos personales',
    icon: 'person-circle-outline',
    route: 'Profile',
    gradient: colors.gradients.indigo,
    image: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&h=300&fit=crop&auto=format',
  },
];

const NUTRITIONIST_ACTIONS = [
  {
    key: 'invitations',
    moduleKey: 'invitations',
    title: 'Invitaciones',
    subtitle: 'Matches pendientes',
    icon: 'heart-outline',
    route: 'Invitations',
    gradient: colors.gradients.coral,
    image: 'https://images.unsplash.com/photo-1532938911079-1b06ac7ceec7?w=400&h=300&fit=crop&auto=format',
  },
  {
    key: 'patients',
    moduleKey: 'patients',
    title: 'Mis pacientes',
    subtitle: 'Historia y planes',
    icon: 'clipboard-outline',
    route: 'NutritionistPatients',
    gradient: colors.gradients.green,
    image: 'https://images.unsplash.com/photo-1554734867-bf3c00a49371?w=400&h=300&fit=crop&auto=format',
  },
  {
    key: 'materials',
    moduleKey: 'education_materials',
    title: 'Material educativo',
    subtitle: 'Crear y asignar recursos',
    icon: 'library-outline',
    route: 'NutritionistEducationMaterials',
    gradient: colors.gradients.teal,
    image: 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?w=400&h=300&fit=crop&auto=format',
  },
  {
    key: 'library',
    moduleKey: 'content_library',
    title: 'Planes y recetas',
    subtitle: 'Biblioteca para asignar',
    icon: 'bookmarks-outline',
    route: 'NutritionistContentLibrary',
    gradient: colors.gradients.indigo,
    image: 'https://images.unsplash.com/photo-1498837167922-ddd27525d352?w=400&h=300&fit=crop&auto=format',
  },
  {
    key: 'tools',
    moduleKey: 'tools',
    title: 'Herramientas',
    subtitle: 'TMB y gasto energético',
    icon: 'construct-outline',
    route: 'NutritionistTools',
    gradient: colors.gradients.purple,
    image: 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?w=400&h=300&fit=crop&auto=format',
  },
  {
    key: 'inventory',
    moduleKey: 'inventory',
    title: 'Insumos',
    subtitle: 'Stock y mínimos',
    icon: 'cube-outline',
    route: 'Inventory',
    gradient: colors.gradients.gold,
    image: 'https://images.unsplash.com/photo-1518611012118-696072aa579a?w=400&h=300&fit=crop&auto=format',
  },
  {
    key: 'finance',
    moduleKey: 'finance',
    title: 'Finanzas',
    subtitle: 'Ingresos, pagos y gastos',
    icon: 'wallet-outline',
    route: 'NutritionistFinance',
    gradient: colors.gradients.green,
    image: 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=400&h=300&fit=crop&auto=format',
  },
  {
    key: 'subscriptions',
    moduleKey: 'subscriptions',
    title: 'Suscripciones',
    subtitle: 'Plan y límites de uso',
    icon: 'card-outline',
    route: 'NutritionistSubscription',
    gradient: colors.gradients.indigo,
    image: 'https://images.unsplash.com/photo-1556740714-a8395b3bf30f?w=400&h=300&fit=crop&auto=format',
  },
  {
    key: 'consultorio',
    moduleKey: 'consultorio_marketplace',
    title: 'Consultorios',
    subtitle: 'Alquilar y publicar espacios',
    icon: 'business-outline',
    route: 'ConsultorioMarketplace',
    gradient: colors.gradients.coral,
    image: 'https://images.unsplash.com/photo-1497366216548-37526070297c?w=400&h=300&fit=crop&auto=format',
  },
  {
    key: 'my-listings',
    moduleKey: 'consultorio_marketplace',
    title: 'Mis Consultorios',
    subtitle: 'Publicar y gestionar reservas',
    icon: 'storefront-outline',
    route: 'ConsultorioMyListings',
    gradient: colors.gradients.blue,
    image: 'https://images.unsplash.com/photo-1497366811353-6870744d04b2?w=400&h=300&fit=crop&auto=format',
  },
];

const NUTRITIONIST_SETTINGS_ACTIONS = [
  {
    key: 'modules',
    title: 'Módulos de la app',
    icon: 'options-outline',
    route: 'NutritionistModules',
  },
  {
    key: 'feedback',
    title: 'Sugerencias',
    icon: 'chatbox-ellipses-outline',
    route: 'NutritionistProductFeedback',
  },
];

const NUTRITIONIST_FEATURE_TIPS = [
  {
    key: 'library',
    icon: 'bookmarks-outline',
    gradient: colors.gradients.indigo,
    message: 'Creá planes nutricionales y recetas para asignar a tus pacientes',
    cta: 'Crear plan',
    route: 'NutritionistContentLibrary',
    moduleKey: 'content_library',
    condition: ({ patientsCount }) => patientsCount > 0,
  },
  {
    key: 'inventory',
    icon: 'cube-outline',
    gradient: colors.gradients.gold,
    message: 'Podés gestionar tus insumos y controlar el stock directamente desde la app',
    cta: 'Ver insumos',
    route: 'Inventory',
    moduleKey: 'inventory',
    condition: () => true,
  },
  {
    key: 'finance',
    icon: 'wallet-outline',
    gradient: colors.gradients.green,
    message: 'Llevá el control de ingresos, pagos y gastos de tu consulta',
    cta: 'Ver finanzas',
    route: 'NutritionistFinance',
    moduleKey: 'finance',
    condition: () => true,
  },
  {
    key: 'tools',
    icon: 'construct-outline',
    gradient: colors.gradients.blue,
    message: 'Calculá el gasto energético y TMB de tus pacientes con las herramientas clínicas',
    cta: 'Abrir herramientas',
    route: 'NutritionistTools',
    moduleKey: 'tools',
    condition: ({ patientsCount }) => patientsCount > 0,
  },
  {
    key: 'reminders',
    icon: 'notifications-outline',
    gradient: colors.gradients.purple,
    message: 'Personalizá el diseño y canal de los recordatorios automáticos que reciben tus pacientes',
    cta: 'Configurar',
    route: 'NutritionistReminderSettings',
    moduleKey: null,
    condition: () => true,
  },
  {
    key: 'materials',
    icon: 'library-outline',
    gradient: colors.gradients.teal,
    message: 'Creá y asigná material educativo personalizado para cada paciente',
    cta: 'Ver materiales',
    route: 'NutritionistEducationMaterials',
    moduleKey: 'education_materials',
    condition: ({ patientsCount }) => patientsCount > 0,
  },
  {
    key: 'consultorio',
    icon: 'business-outline',
    gradient: colors.gradients.coral,
    message: 'Publicá tu consultorio para que otros nutricionistas puedan alquilarlo por módulo, día o semana',
    cta: 'Publicar espacio',
    route: 'ConsultorioMyListings',
    moduleKey: 'consultorio_marketplace',
    condition: () => true,
  },
];

const PATIENT_FEATURE_TIPS = [
  {
    key: 'plans',
    icon: 'document-text-outline',
    gradient: colors.gradients.teal,
    message: 'Tu nutricionista puede compartirte planes de alimentación y recetas desde la app',
    cta: 'Ver mis planes',
    route: 'PatientPlansRecipes',
    condition: ({ linkedNutritionistsCount }) => linkedNutritionistsCount > 0,
  },
  {
    key: 'education-patient',
    icon: 'book-outline',
    gradient: colors.gradients.indigo,
    message: 'Accedé al material educativo que tu nutricionista preparó especialmente para vos',
    cta: 'Ver material',
    route: 'PatientEducationMaterials',
    condition: ({ linkedNutritionistsCount }) => linkedNutritionistsCount > 0,
  },
  {
    key: 'food-guides',
    icon: 'nutrition-outline',
    gradient: colors.gradients.green,
    message: 'Consultá las Guías Alimentarias Argentinas y el Plato del Buen Comer',
    cta: 'Explorar guías',
    route: 'NutritionalEducation',
    condition: () => true,
  },
  {
    key: 'discover',
    icon: 'search-outline',
    gradient: colors.gradients.blue,
    message: 'Encontrá el nutricionista ideal usando el mapa y el sistema de match personalizado',
    cta: 'Buscar nutri',
    route: 'FindMyNutri',
    condition: ({ linkedNutritionistsCount }) => linkedNutritionistsCount === 0,
  },
];

const DAILY_TIPS = [
  {
    text: 'Incluí 5 porciones de frutas y verduras cada día para una nutrición óptima.',
    icon: 'nutrition-outline',
    label: 'Frutas y verduras',
    color: '#22C55E',
    image: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=600&h=300&fit=crop&auto=format',
  },
  {
    text: 'Hidratate con al menos 2 litros de agua diarios para mantener tu energía.',
    icon: 'water-outline',
    label: 'Hidratación',
    color: '#3B82F6',
    image: 'https://images.unsplash.com/photo-1548839140-29a749e1cf4d?w=600&h=300&fit=crop&auto=format',
  },
  {
    text: 'Elegí cereales integrales sobre refinados para mayor fibra y saciedad.',
    icon: 'leaf-outline',
    label: 'Cereales integrales',
    color: '#F59E0B',
    image: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=600&h=300&fit=crop&auto=format',
  },
  {
    text: 'Reducí el consumo de azúcar añadida. Tu cuerpo te lo agradecerá.',
    icon: 'heart-outline',
    label: 'Menos azúcar',
    color: '#F43F5E',
    image: 'https://images.unsplash.com/photo-1559181567-c3190ca9be46?w=600&h=300&fit=crop&auto=format',
  },
  {
    text: 'Realizá al menos 30 minutos de actividad física moderada por día.',
    icon: 'fitness-outline',
    label: 'Actividad física',
    color: '#8B5CF6',
    image: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=600&h=300&fit=crop&auto=format',
  },
  {
    text: 'Comé despacio y con atención plena para mejorar tu digestión.',
    icon: 'time-outline',
    label: 'Comer con calma',
    color: '#10B981',
    image: 'https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=600&h=300&fit=crop&auto=format',
  },
  {
    text: 'Incluí proteínas magras en cada comida para mantener masa muscular.',
    icon: 'barbell-outline',
    label: 'Proteínas magras',
    color: '#F97316',
    image: 'https://images.unsplash.com/photo-1532550907401-a500c9a57435?w=600&h=300&fit=crop&auto=format',
  },
];

// Argentine dietary guidelines - Plato del Buen Comer
const GUIAS_ITEMS = [
  { label: 'Verduras y frutas', color: '#22C55E', icon: 'nutrition-outline', image: 'https://images.unsplash.com/photo-1610832958506-aa56368176cf?w=300&h=200&fit=crop' },
  { label: 'Legumbres y cereales', color: '#F59E0B', icon: 'leaf-outline', image: 'https://images.unsplash.com/photo-1478145046317-39f10e56b5e9?w=300&h=200&fit=crop&auto=format' },
  { label: 'Lácteos', color: '#3B82F6', icon: 'water-outline', image: 'https://images.unsplash.com/photo-1550583724-b2692b85b150?w=300&h=200&fit=crop' },
  { label: 'Carnes y huevo', color: '#F97316', icon: 'restaurant-outline', image: 'https://images.unsplash.com/photo-1607623814075-e51df1bdc82f?w=300&h=200&fit=crop' },
];

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Buenos días,';
  if (h < 18) return 'Buenas tardes,';
  return 'Buenas noches,';
}

function formatApptDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return d.toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' });
}

function formatApptTime(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
}

function formatArsPrice(price) {
  if (!Number.isFinite(Number(price)) || Number(price) <= 0) return 'Gratis';
  return `$${Number(price).toLocaleString('es-AR')}/mes`;
}

export default function AuthenticatedHomeScreen({ navigation, user }) {
  const { resolvedTheme, isDark } = useAppTheme();
  const themeColors = getThemeColors(resolvedTheme);
  const focusBorderColor = isDark ? themeColors.darkMid : '#111827';
  const { width } = useWindowDimensions();
  const isWideLayout = width >= 900;
  const isPatient = user?.userType === 'patient';
  const isNutri   = user?.userType === 'nutritionist';
  const firstName  = user?.name?.split(' ')[0] || 'usuario';
  const [nextAppt, setNextAppt] = useState(null);
  const [hasAnyAppointment, setHasAnyAppointment] = useState(false);
  const [linkedNutritionistsCount, setLinkedNutritionistsCount] = useState(0);
  const [pendingInvitationsCount, setPendingInvitationsCount] = useState(0);
  const [availabilityCount, setAvailabilityCount] = useState(0);
  const [patientsCount, setPatientsCount] = useState(0);
  const [loadError, setLoadError] = useState(null);
  const [hasFoodLog, setHasFoodLog] = useState(false);
  const [hasWeightLog, setHasWeightLog] = useState(false);
  const [hasActivityLog, setHasActivityLog] = useState(false);
  const [nutriModules, setNutriModules] = useState(DEFAULT_NUTRITIONIST_MODULES);
  const [subscriptionSnapshot, setSubscriptionSnapshot] = useState(null);
  const [matchCelebration, setMatchCelebration] = useState(null); // { name, initials }
  const [patientStreak, setPatientStreak] = useState(null); // { current, best, level, levelName, levelColor, totalXp }
  const shownCelebrationIds = useRef(null); // loaded from AsyncStorage
  const guiasBannerHeight = width >= 1024 ? 300 : width >= 768 ? 250 : 200;
  const contentMaxWidth = width >= 1200 ? 1040 : width >= 992 ? 920 : '100%';

  const loadDashboardData = useCallback(async () => {
    if (!user?.id) return;
    try {
      setLoadError(null);
      const today = new Date().toISOString().slice(0, 10);
      const [appointmentsRes, patientNutrisRes, invitationsRes, availabilityRes, patientsRes, subscriptionRes, achievementsRes, foodLogRes, activityLogRes, weightLogRes] = await Promise.all([
        apiRequest(`/appointments?userId=${encodeURIComponent(user.id)}`),
        isPatient ? apiRequest(`/patients/${user.id}/nutritionists`) : Promise.resolve(null),
        isNutri ? apiRequest(`/matches/received/${user.id}`) : Promise.resolve(null),
        isNutri ? apiRequest(`/nutritionists/${user.id}/availability`) : Promise.resolve(null),
        isNutri ? apiRequest(`/nutritionists/${user.id}/patients`).catch(() => null) : Promise.resolve(null),
        isNutri ? apiRequest(`/nutritionists/${user.id}/subscription`).catch(() => null) : Promise.resolve(null),
        isPatient ? apiRequest(`/patients/${user.id}/achievements`).catch(() => null) : Promise.resolve(null),
        isPatient ? apiRequest(`/patients/${user.id}/log?date=${today}&type=food`).catch(() => null) : Promise.resolve(null),
        isPatient ? apiRequest(`/patients/${user.id}/log?date=${today}&type=activity`).catch(() => null) : Promise.resolve(null),
        isPatient ? apiRequest(`/patients/${user.id}/weight`).catch(() => null) : Promise.resolve(null),
      ]);
      const all = appointmentsRes.appointments || [];
      const now = Date.now();
      const upcoming = all
        .filter((a) => (a.status === 'scheduled' || a.status === 'confirmed') && new Date(a.start_time).getTime() > now)
        .sort((a, b) => new Date(a.start_time) - new Date(b.start_time));
      setNextAppt(upcoming[0] || null);
      setHasAnyAppointment(all.length > 0);

      if (isPatient) {
        setLinkedNutritionistsCount(patientNutrisRes?.nutritionists?.length || 0);
        setHasFoodLog((foodLogRes?.entries?.length || 0) > 0);
        setHasActivityLog((activityLogRes?.entries?.length || 0) > 0);
        setHasWeightLog((weightLogRes?.entries?.length || 0) > 0);
        if (achievementsRes) {
          const levelNum = achievementsRes.level?.level || 1;
          const HOME_LEVEL_COLORS = { 1: '#6B7280', 2: '#10B981', 3: '#3B82F6', 4: '#8B5CF6', 5: '#F59E0B', 6: '#EF4444' };
          setPatientStreak({
            current: achievementsRes.streak?.current || 0,
            best: achievementsRes.streak?.best || 0,
            level: levelNum,
            levelName: achievementsRes.level?.name || '',
            levelColor: HOME_LEVEL_COLORS[levelNum] || '#6366F1',
            totalXp: achievementsRes.totalXp || 0,
          });
        }
      }
      if (isNutri) {
        setPendingInvitationsCount(invitationsRes?.invitations?.length || 0);
        setAvailabilityCount(availabilityRes?.slots?.length || 0);
        setPatientsCount(patientsRes?.patients?.length || 0);
        setSubscriptionSnapshot(subscriptionRes?.subscription || null);
      }
    } catch (error) {
      setLoadError(getHttpErrorState(error, 'No se pudo cargar el inicio'));
    }
  }, [isNutri, isPatient, user?.id]);

  useFocusEffect(
    useCallback(() => {
      loadDashboardData();
    }, [loadDashboardData])
  );

  useFocusEffect(
    useCallback(() => {
      if (!isPatient || !user?.id) return;
      let isMounted = true;
      const checkMatchCelebration = async () => {
        try {
          const storedRaw = await AsyncStorage.getItem('shown_match_celebrations');
          const shown = storedRaw ? JSON.parse(storedRaw) : [];
          if (!isMounted) return;
          shownCelebrationIds.current = shown;

          const data = await apiRequest(`/notifications/${user.id}`);
          if (!isMounted) return;
          const pending = (data.notifications || []).filter(
            (n) => n.type === 'match_accepted' && !n.is_read && !shown.includes(n.id)
          );
          if (pending.length === 0) return;

          const first = pending[0];
          // title holds nutritionist name (set in backend)
          const name = first.title || 'Tu nutricionista';
          const initials = name.split(' ').slice(0, 2).map((w) => w[0]?.toUpperCase() || '').join('');
          setMatchCelebration({ id: first.id, name, initials });
        } catch {
          // silent fail — not critical
        }
      };
      checkMatchCelebration();
      return () => { isMounted = false; };
    }, [isPatient, user?.id])
  );

  useFocusEffect(
    useCallback(() => {
      let isMounted = true;
      const loadModules = async () => {
        if (!isNutri || !user?.id) return;
        try {
          const current = await getNutritionistModules(user.id);
          if (isMounted) {
            setNutriModules(current);
          }
        } catch {
          if (isMounted) {
            setNutriModules(DEFAULT_NUTRITIONIST_MODULES);
          }
        }
      };
      loadModules();
      return () => {
        isMounted = false;
      };
    }, [isNutri, user?.id])
  );

  const selectedSubscriptionPlan = subscriptionSnapshot?.plan || null;
  const selectedSubscriptionUsage = subscriptionSnapshot?.usage || null;
  const usagePct = selectedSubscriptionUsage?.usage_pct;
  const isOverPatientLimit = Boolean(selectedSubscriptionUsage?.over_limit);
  const subscriptionLimitLabel = selectedSubscriptionUsage
    ? selectedSubscriptionUsage.patient_limit === null
      ? 'Límite ilimitado'
      : `${selectedSubscriptionUsage.patients_remaining ?? 0} disponibles de ${selectedSubscriptionUsage.patient_limit ?? 0}`
    : 'Sin datos de límite';

  const handleNextApptCancel = () => {
    if (!nextAppt) return;
    const hoursUntil = (new Date(nextAppt.start_time) - Date.now()) / 3_600_000;
    if (hoursUntil < 24) {
      Alert.alert('No se puede cancelar', 'Los turnos solo pueden cancelarse o reprogramarse con al menos 24 horas de anticipación.');
      return;
    }
    Alert.alert('Cancelar turno', '¿Estás seguro de que querés cancelar este turno?', [
      { text: 'No, volver', style: 'cancel' },
      {
        text: 'Sí, cancelar',
        style: 'destructive',
        onPress: async () => {
          try {
            await apiRequest(`/appointments/${nextAppt.id}/cancel`, {
              method: 'POST',
              body: JSON.stringify({ userId: user.id }),
            });
            setNextAppt(null);
          } catch {
            Alert.alert('Error', 'No se pudo cancelar el turno. Intentá nuevamente.');
          }
        },
      },
    ]);
  };

  const handleNextApptConfirm = async () => {
    if (!nextAppt) return;
    try {
      await apiRequest(`/appointments/${nextAppt.id}/confirm`, {
        method: 'POST',
        body: JSON.stringify({ userId: user.id }),
      });
      setNextAppt((prev) => prev ? { ...prev, status: 'confirmed' } : prev);
    } catch {
      Alert.alert('Error', 'No se pudo confirmar el turno. Intentá nuevamente.');
    }
  };

  const actions = [
    ...(isPatient ? PATIENT_ACTIONS : []),
    ...SHARED_ACTIONS.filter((item) =>
      isNutri && item.key === 'appointments' ? nutriModules.appointments !== false : true
    ),
    ...(isNutri
      ? NUTRITIONIST_ACTIONS.filter((item) =>
          item.moduleKey ? nutriModules[item.moduleKey] !== false : true
        )
      : []),
  ];

  const featureTips = useMemo(() => {
    const rawTips = isNutri ? NUTRITIONIST_FEATURE_TIPS : PATIENT_FEATURE_TIPS;
    const context = { patientsCount, linkedNutritionistsCount };
    return rawTips
      .filter((tip) => {
        if (tip.moduleKey && nutriModules[tip.moduleKey] === false) return false;
        return tip.condition(context);
      })
      .slice(0, 4);
  }, [isNutri, linkedNutritionistsCount, nutriModules, patientsCount]);

  const tip = DAILY_TIPS[new Date().getDay() % DAILY_TIPS.length];
  const onboardingChecklist = useMemo(() => {
    if (isPatient) {
      return [
        {
          key: 'profile',
          label: 'Completar perfil',
          done: Boolean(user?.address && user?.phone),
          actionLabel: 'Ir a perfil',
          action: () => navigation.navigate('Profile'),
        },
        {
          key: 'find',
          label: 'Encontrar un nutricionista',
          done: linkedNutritionistsCount > 0,
          actionLabel: 'Buscar nutri',
          action: () => navigation.navigate('Discover'),
        },
        {
          key: 'appointment',
          label: 'Agendar primer turno',
          done: hasAnyAppointment,
          actionLabel: 'Mis turnos',
          action: () => navigation.navigate('Appointments'),
        },
        ...(hasAnyAppointment ? [
          {
            key: 'food-log',
            label: 'Registrar mi alimentación',
            done: hasFoodLog,
            actionLabel: 'Mis Registros',
            action: () => navigation.navigate('FoodLog'),
          },
          {
            key: 'weight-log',
            label: 'Registrar mi peso',
            done: hasWeightLog,
            actionLabel: 'Mis Registros',
            action: () => navigation.navigate('FoodLog'),
          },
          {
            key: 'activity-log',
            label: 'Registrar mi actividad física',
            done: hasActivityLog,
            actionLabel: 'Mis Registros',
            action: () => navigation.navigate('FoodLog'),
          },
        ] : []),
      ];
    }

    return [
      {
        key: 'profile-prof',
        label: 'Completar perfil profesional',
        done: Boolean(user?.degree && user?.specialty && user?.consultationPrice),
        actionLabel: 'Ir a perfil',
        action: () => navigation.navigate('Profile'),
      },
      ...(nutriModules.availability !== false
        ? [{
        key: 'availability',
        label: 'Configurar disponibilidad',
        done: availabilityCount > 0,
        actionLabel: 'Disponibilidad',
        action: () => navigation.navigate('NutritionistAvailability'),
      }]
        : []),
      ...(nutriModules.invitations !== false
        ? [{
        key: 'invites',
        label: 'Responder invitaciones',
        done: pendingInvitationsCount === 0,
        actionLabel: 'Ver invitaciones',
        action: () => navigation.navigate('Invitations'),
      }]
        : []),
      ...(nutriModules.patients !== false
        ? [{
        key: 'first-patient',
        label: 'Recibir primer paciente',
        done: patientsCount > 0,
        actionLabel: 'Ver invitaciones',
        action: () => navigation.navigate('Invitations'),
      }]
        : []),
    ];
  }, [
    availabilityCount,
    hasAnyAppointment,
    hasFoodLog,
    hasWeightLog,
    hasActivityLog,
    isPatient,
    linkedNutritionistsCount,
    navigation,
    nextAppt,
    pendingInvitationsCount,
    nutriModules.availability,
    nutriModules.invitations,
    nutriModules.patients,
    patientsCount,
    user?.address,
    user?.consultationPrice,
    user?.degree,
    user?.phone,
    user?.specialty,
  ]);
  const completedChecklistCount = onboardingChecklist.filter((item) => item.done).length;

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: themeColors.background }]}>
      <LinearGradient
        colors={themeColors.gradients.green}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.header}
      >
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.greeting}>{getGreeting()}</Text>
            <Text style={styles.userName}>{firstName} 👋</Text>
            <Badge
              label={isPatient ? 'Paciente' : 'Nutricionista'}
              icon={<Ionicons name={isPatient ? 'person-outline' : 'medkit-outline'} size={13} color={themeColors.primary} />}
              backgroundColor={isDark ? '#111827' : '#FFFFFF'}
              color={themeColors.primary}
              style={[
                styles.roleBadge,
                {
                  borderColor: isDark ? themeColors.border : 'transparent',
                  borderWidth: isDark ? 1 : 0,
                },
              ]}
            />
          </View>
          <View style={styles.headerRight}>
            {isNutri ? (
              <View style={styles.settingsRow}>
                {NUTRITIONIST_SETTINGS_ACTIONS.map((item) => (
                  <Pressable
                    key={item.key}
                    style={({ hovered, pressed }) => [
                      styles.settingsBtn,
                      styles.webCursor,
                      hovered && styles.interactiveHover,
                      pressed && styles.interactivePressed,
                    ]}
                    onPress={() => navigation.navigate(item.route)}
                    accessibilityRole="button"
                    accessibilityLabel={item.title}
                  >
                    <Ionicons name={item.icon} size={20} color="rgba(255,255,255,0.9)" />
                  </Pressable>
                ))}
              </View>
            ) : null}
            {mascotSource ? (
              <Image source={mascotSource} style={styles.mascotHeader} resizeMode="contain" />
            ) : (
              <View style={styles.logoMark}>
                <Ionicons name="leaf-outline" size={30} color={themeColors.primary} />
              </View>
            )}
          </View>
        </View>
      </LinearGradient>

      <ScrollView contentContainerStyle={styles.grid} showsVerticalScrollIndicator={false}>
        <View style={[styles.contentWrap, { maxWidth: contentMaxWidth }]}>
        {loadError ? (
          <ScreenErrorState
            title={loadError.title}
            description={loadError.description}
            icon={loadError.icon}
            retryLabel={loadError.retryLabel}
            onRetry={loadDashboardData}
            secondaryLabel="Ir al menú"
            onSecondary={() => navigation.navigate('Menu')}
            style={styles.homeErrorState}
          />
        ) : (
          <>

        {/* Next appointment widget */}
        {nextAppt ? (
          <Pressable
            style={({ hovered, focused, pressed }) => [
              styles.apptWidget,
              styles.webCursor,
              hovered && styles.interactiveHover,
              focused && [styles.interactiveFocus, { borderColor: focusBorderColor }],
              pressed && styles.interactivePressed,
            ]}
            onPress={() => navigation.navigate('Appointments')}
            accessibilityRole="button"
            accessibilityLabel="Ver próximo turno"
          >
            <LinearGradient
              colors={colors.gradients.purple}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.apptWidgetInner}
            >
              <View style={styles.apptWidgetIcon}>
                <Ionicons name="calendar-outline" size={22} color="#fff" />
              </View>
              <View style={styles.apptWidgetInfo}>
                <Text style={styles.apptWidgetLabel}>Próximo turno</Text>
                <Text style={styles.apptWidgetDate}>{formatApptDate(nextAppt.start_time)}</Text>
                <Text style={styles.apptWidgetTime}>
                  {formatApptTime(nextAppt.start_time)}
                  {nextAppt.nutritionist?.name ? `  ·  ${nextAppt.nutritionist.name}` : ''}
                  {nextAppt.patient?.name ? `  ·  ${nextAppt.patient.name}` : ''}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="rgba(255,255,255,0.7)" />
            </LinearGradient>
          </Pressable>
        ) : null}

        {/* Onboarding checklist */}
        <AppCard style={[styles.checklistCard, { backgroundColor: themeColors.white, borderColor: themeColors.border, borderWidth: isDark ? 1 : 0 }]}>
          <SectionHeader
            title="Checklist inicial"
            subtitle="Completá estos pasos para aprovechar mejor la app"
            style={styles.checklistHeader}
            right={
              <Badge
                label={`${completedChecklistCount}/${onboardingChecklist.length}`}
                backgroundColor={themeColors.primaryLight}
                color={themeColors.primary}
              />
            }
          />
          {onboardingChecklist.map((item) => (
            <View key={item.key} style={styles.checkItemRow}>
              <Ionicons
                name={item.done ? 'checkmark-circle' : 'ellipse-outline'}
                size={16}
                color={item.done ? themeColors.success : themeColors.grayMid}
              />
              <Text
                style={[
                  styles.checkItemLabel,
                  { color: themeColors.darkMid },
                  item.done && [styles.checkItemLabelDone, { color: themeColors.gray }],
                ]}
              >
                {item.label}
              </Text>
              {!item.done ? (
                <Pressable
                  style={({ hovered, focused, pressed }) => [
                    styles.checkAction,
                    { borderColor: themeColors.primary },
                    styles.webCursor,
                    hovered && styles.interactiveHover,
                    focused && [styles.interactiveFocus, { borderColor: focusBorderColor }],
                    pressed && styles.interactivePressed,
                  ]}
                  onPress={item.action}
                  accessibilityRole="button"
                  accessibilityLabel={item.actionLabel}
                >
                  <Text style={[styles.checkActionText, { color: themeColors.primary }]}>{item.actionLabel}</Text>
                </Pressable>
              ) : null}
            </View>
          ))}
        </AppCard>

        {/* Next appointment widget — patients only */}
        {isPatient && nextAppt ? (
          <View
            style={[
              styles.nextApptCard,
              {
                backgroundColor: themeColors.white,
                borderColor: themeColors.border,
                borderWidth: isDark ? 1 : 0,
              },
            ]}
          >
            {/* Tappable header → Appointments screen */}
            <Pressable
              onPress={() => navigation.navigate('Appointments')}
              style={({ hovered, pressed }) => [
                hovered && { opacity: 0.96 },
                pressed && { opacity: 0.9 },
                Platform.OS === 'web' && { cursor: 'pointer' },
              ]}
              accessibilityRole="button"
              accessibilityLabel="Ver próximo turno"
            >
              <LinearGradient
                colors={themeColors.gradients.blue}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.nextApptBand}
              >
                <Ionicons name="calendar-outline" size={14} color="#fff" />
                <Text style={styles.nextApptBandText}>Próximo turno</Text>
                {nextAppt.status === 'confirmed' ? (
                  <View style={styles.nextApptConfirmedBadge}>
                    <Text style={styles.nextApptConfirmedText}>Confirmado</Text>
                  </View>
                ) : null}
              </LinearGradient>
              <View style={styles.nextApptBody}>
                <View style={styles.nextApptInfo}>
                  <Text style={[styles.nextApptDate, { color: themeColors.dark }]}>
                    {new Date(nextAppt.start_time).toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' })}
                  </Text>
                  <View style={styles.nextApptRow}>
                    <Ionicons name="time-outline" size={13} color={themeColors.primary} />
                    <Text style={[styles.nextApptTime, { color: themeColors.primary }]}>
                      {new Date(nextAppt.start_time).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })}
                    </Text>
                    {nextAppt.nutritionist?.name ? (
                      <>
                        <Text style={[styles.nextApptDot, { color: themeColors.grayMid }]}>·</Text>
                        <Text style={[styles.nextApptNutri, { color: themeColors.gray }]} numberOfLines={1}>{nextAppt.nutritionist.name}</Text>
                      </>
                    ) : null}
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={18} color={themeColors.grayMid} />
              </View>
            </Pressable>

            {/* Quick actions */}
            <View style={[styles.nextApptActions, { borderTopColor: themeColors.border }]}>
              {nextAppt.status !== 'confirmed' ? (
                <Pressable
                  onPress={handleNextApptConfirm}
                  style={({ hovered, pressed }) => [
                    styles.nextApptActionBtn,
                    { borderColor: themeColors.success, backgroundColor: isDark ? '#052E26' : '#ECFDF5' },
                    hovered && { opacity: 0.85 },
                    pressed && { opacity: 0.75 },
                    Platform.OS === 'web' && { cursor: 'pointer' },
                  ]}
                  accessibilityRole="button"
                >
                  <Ionicons name="checkmark-circle-outline" size={14} color={themeColors.success} />
                  <Text style={[styles.nextApptActionText, { color: themeColors.success }]}>Confirmar</Text>
                </Pressable>
              ) : null}
              <Pressable
                onPress={() => navigation.navigate('RescheduleAppointment', { appointment: nextAppt })}
                style={({ hovered, pressed }) => [
                  styles.nextApptActionBtn,
                  { borderColor: themeColors.primary, backgroundColor: themeColors.primaryLight },
                  hovered && { opacity: 0.85 },
                  pressed && { opacity: 0.75 },
                  Platform.OS === 'web' && { cursor: 'pointer' },
                ]}
                accessibilityRole="button"
              >
                <Ionicons name="refresh-outline" size={14} color={themeColors.primary} />
                <Text style={[styles.nextApptActionText, { color: themeColors.primary }]}>Reprogramar</Text>
              </Pressable>
              <Pressable
                onPress={handleNextApptCancel}
                style={({ hovered, pressed }) => [
                  styles.nextApptActionBtn,
                  { borderColor: themeColors.error, backgroundColor: isDark ? '#3F1D1D' : '#FEF2F2' },
                  hovered && { opacity: 0.85 },
                  pressed && { opacity: 0.75 },
                  Platform.OS === 'web' && { cursor: 'pointer' },
                ]}
                accessibilityRole="button"
              >
                <Ionicons name="close-circle-outline" size={14} color={themeColors.error} />
                <Text style={[styles.nextApptActionText, { color: themeColors.error }]}>Cancelar</Text>
              </Pressable>
            </View>
          </View>
        ) : null}

        {isNutri ? (
          <AppCard
            style={[
              styles.planCard,
              {
                backgroundColor: themeColors.white,
                borderColor: themeColors.border,
                borderWidth: isDark ? 1 : 0,
              },
            ]}
          >
            <SectionHeader
              title="Plan de suscripción"
              subtitle="Estado actual y uso del plan"
              style={styles.planHeader}
              right={
                <Badge
                  label={selectedSubscriptionPlan?.name || 'Sin plan'}
                  backgroundColor={themeColors.primaryLight}
                  color={themeColors.primary}
                />
              }
            />

            <View
              style={[
                styles.planUsageBox,
                {
                  borderColor: isOverPatientLimit ? '#FCA5A5' : themeColors.border,
                  backgroundColor: themeColors.background,
                },
              ]}
            >
              <View style={styles.planUsageHead}>
                <Text style={[styles.planUsageTitle, { color: themeColors.dark }]}>
                  Pacientes activos: {selectedSubscriptionUsage?.patients_active ?? patientsCount}
                </Text>
                <Text style={[styles.planUsageMeta, { color: themeColors.gray }]}>
                  {subscriptionLimitLabel}
                </Text>
              </View>
              {Number.isFinite(Number(usagePct)) ? (
                <View style={[styles.planUsageTrack, { backgroundColor: themeColors.border }]}>
                  <View
                    style={[
                      styles.planUsageFill,
                      {
                        width: `${Math.max(0, Math.min(Number(usagePct), 100))}%`,
                        backgroundColor: isOverPatientLimit ? '#EF4444' : themeColors.primary,
                      },
                    ]}
                  />
                </View>
              ) : null}
              <Text style={[styles.planUsageCaption, { color: themeColors.darkMid }]}>
                Plan actual: {selectedSubscriptionPlan?.name || '-'} · {formatArsPrice(selectedSubscriptionPlan?.monthly_price_ars)}
              </Text>
            </View>

            <Pressable
              style={({ hovered, focused, pressed }) => [
                styles.planManageButton,
                { borderColor: themeColors.primary },
                styles.webCursor,
                hovered && styles.interactiveHover,
                focused && [styles.interactiveFocus, { borderColor: focusBorderColor }],
                pressed && styles.interactivePressed,
              ]}
              onPress={() => navigation.navigate('NutritionistSubscription')}
              accessibilityRole="button"
              accessibilityLabel="Gestionar suscripción"
            >
              <Text style={[styles.planManageButtonText, { color: themeColors.primary }]}>
                Gestionar suscripción
              </Text>
              <Ionicons name="chevron-forward" size={16} color={themeColors.primary} />
            </Pressable>
          </AppCard>
        ) : null}

        {isPatient && patientStreak ? (
          <Pressable
            onPress={() => navigation.navigate('Achievements')}
            style={({ hovered, pressed }) => [
              styles.streakWidget,
              { backgroundColor: patientStreak.levelColor + '18', borderColor: patientStreak.levelColor + '44', borderWidth: 1.5 },
              hovered && { opacity: 0.92 },
              pressed && { opacity: 0.82 },
              Platform.OS === 'web' && { cursor: 'pointer' },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Ver logros"
          >
            <View style={styles.streakWidgetLeft}>
              <Text style={styles.streakFlame}>🔥</Text>
              <View>
                <Text style={[styles.streakNumber, { color: patientStreak.levelColor }]}>{patientStreak.current}</Text>
                <Text style={[styles.streakLabel, { color: themeColors.gray }]}>días seguidos</Text>
              </View>
            </View>
            <View style={[styles.streakDivider, { backgroundColor: patientStreak.levelColor + '44' }]} />
            <View style={styles.streakWidgetRight}>
              <View style={[styles.levelPill, { backgroundColor: patientStreak.levelColor }]}>
                <Text style={styles.levelPillText}>Nv.{patientStreak.level}</Text>
              </View>
              <Text style={[styles.levelName, { color: themeColors.dark }]}>{patientStreak.levelName}</Text>
              <Text style={[styles.xpText, { color: themeColors.gray }]}>{patientStreak.totalXp} XP</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={patientStreak.levelColor} style={{ marginLeft: 'auto' }} />
          </Pressable>
        ) : null}

        {isPatient ? (
          <>
            {/* Daily tip — full-width card with background image */}
            <Pressable
              style={({ hovered, focused, pressed }) => [
                styles.webCursor,
                hovered && styles.interactiveHover,
                focused && [styles.interactiveFocus, { borderColor: focusBorderColor }],
                pressed && styles.interactivePressed,
              ]}
              onPress={() => navigation.navigate('NutritionTips')}
              accessibilityRole="button"
              accessibilityLabel="Ir a tips de nutrición"
            >
              <ImageBackground
                source={{ uri: tip.image }}
                style={styles.tipCard}
                imageStyle={styles.tipCardImage}
              >
                <LinearGradient
                  colors={['rgba(0,0,0,0.10)', 'rgba(0,0,0,0.72)']}
                  style={StyleSheet.absoluteFillObject}
                />
                <View style={styles.tipTopRow}>
                  <Badge
                    label={tip.label}
                    icon={<Ionicons name={tip.icon} size={13} color="#fff" />}
                    backgroundColor={tip.color}
                    color="#fff"
                    style={styles.tipBadge}
                  />
                  <View style={styles.tipDayBadge}>
                    <Ionicons name="bulb-outline" size={12} color="#F59E0B" />
                    <Text style={styles.tipDayText}>Tip del día</Text>
                    <Ionicons name="chevron-forward" size={12} color="#FDE68A" />
                  </View>
                </View>
                <Text style={styles.tipText}>{tip.text}</Text>
              </ImageBackground>
            </Pressable>

            {/* Guías Alimentarias Argentinas */}
            <SectionHeader
              title="Guías Alimentarias Argentinas"
              subtitle="Plato del Buen Comer para hábitos saludables"
              style={styles.sectionHeader}
            />

            {/* Banner con la mascota y el cartel de guías */}
            {guiasBannerSource ? (
              <Pressable
                style={({ hovered, focused, pressed }) => [
                  styles.guiasBannerWrapper,
                  { backgroundColor: isDark ? '#111827' : '#ECFDF5' },
                  { height: guiasBannerHeight },
                  styles.webCursor,
                  hovered && styles.interactiveHover,
                  focused && [styles.interactiveFocus, { borderColor: focusBorderColor }],
                  pressed && styles.interactivePressed,
                ]}
                onPress={() => navigation.navigate('NutritionalEducation')}
                accessibilityRole="button"
                accessibilityLabel="Ir a educación nutricional"
              >
                <Image
                  source={guiasBannerSource}
                  style={[styles.guiasBannerImage, { height: guiasBannerHeight }]}
                  resizeMode="contain"
                />
                <LinearGradient
                  colors={['transparent', 'rgba(0,0,0,0.55)']}
                  style={styles.guiasBannerOverlay}
                >
                  <View style={styles.guiasBannerTopRow}>
                    <Text style={styles.guiasBannerTitle}>Nutri te guía</Text>
                    <Ionicons name="chevron-forward-circle-outline" size={20} color="rgba(255,255,255,0.9)" />
                  </View>
                  <Text style={styles.guiasBannerSub}>
                    Basado en las guías oficiales para la población argentina
                  </Text>
                </LinearGradient>
              </Pressable>
            ) : null}

            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.guiasScroll} contentContainerStyle={styles.guiasContent}>
              {GUIAS_ITEMS.map((item) => (
                <Pressable
                  key={item.label}
                  style={({ hovered, focused, pressed }) => [
                    styles.guiaCard,
                    styles.webCursor,
                    hovered && styles.interactiveHover,
                    focused && [styles.interactiveFocus, { borderColor: focusBorderColor }],
                    pressed && styles.interactivePressed,
                  ]}
                  onPress={() =>
                    navigation.navigate('FoodGuides', {
                      initialQuery: item.label,
                    })
                  }
                  accessibilityRole="button"
                  accessibilityLabel={`Ver guía de ${item.label}`}
                >
                  <ImageBackground source={{ uri: item.image }} style={styles.guiaImage} imageStyle={{ borderRadius: radius.lg }}>
                    <LinearGradient
                      colors={['transparent', 'rgba(0,0,0,0.65)']}
                      style={styles.guiaOverlay}
                    >
                      <View style={[styles.guiaIconBg, { backgroundColor: item.color }]}>
                        <Ionicons name={item.icon} size={14} color="#fff" />
                      </View>
                      <Text style={styles.guiaLabel}>{item.label}</Text>
                    </LinearGradient>
                  </ImageBackground>
                </Pressable>
              ))}
            </ScrollView>
          </>
        ) : null}

        {/* Feature discovery tips */}
        {featureTips.length > 0 ? (
          <>
            <SectionHeader
              title="¿Sabías que...?"
              subtitle="Funciones que quizás no exploraste todavía"
              style={styles.sectionHeader}
            />
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.featureTipsScroll}
              contentContainerStyle={styles.featureTipsContent}
            >
              {featureTips.map((featureTip) => (
                <Pressable
                  key={featureTip.key}
                  style={({ hovered, focused, pressed }) => [
                    styles.featureTipCard,
                    styles.webCursor,
                    hovered && styles.interactiveHover,
                    focused && [styles.interactiveFocus, { borderColor: focusBorderColor }],
                    pressed && styles.interactivePressed,
                  ]}
                  onPress={() => navigation.navigate(featureTip.route)}
                  accessibilityRole="button"
                  accessibilityLabel={featureTip.cta}
                >
                  <LinearGradient
                    colors={featureTip.gradient}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.featureTipInner}
                  >
                    <View style={styles.featureTipIconBg}>
                      <Ionicons name={featureTip.icon} size={22} color="#fff" />
                    </View>
                    <Text style={styles.featureTipBadgeText}>¿Sabías que...?</Text>
                    <Text style={styles.featureTipMessage}>{featureTip.message}</Text>
                    <View style={styles.featureTipCta}>
                      <Text style={styles.featureTipCtaText}>{featureTip.cta}</Text>
                      <Ionicons name="arrow-forward" size={13} color="#fff" />
                    </View>
                  </LinearGradient>
                </Pressable>
              ))}
            </ScrollView>
          </>
        ) : null}

        {/* Quick actions grid */}
        <SectionHeader
          title="Acceso rápido"
          subtitle={`${actions.length} accesos directos según tu rol`}
          style={styles.sectionHeader}
        />
        <View style={styles.tilesContainer}>
          {actions.map((action) => (
            <Pressable
              key={action.key}
              style={({ hovered, focused, pressed }) => [
                styles.tileWrapper,
                isWideLayout && styles.tileWrapperWide,
                styles.webCursor,
                hovered && styles.interactiveHover,
                focused && [styles.interactiveFocus, { borderColor: focusBorderColor }],
                pressed && styles.interactivePressed,
              ]}
              onPress={() => navigation.navigate(action.route)}
              accessibilityRole="button"
              accessibilityLabel={action.title}
            >
              <ImageBackground
                source={{ uri: action.image }}
                style={styles.tile}
                imageStyle={styles.tileImage}
              >
                <LinearGradient
                  colors={[`${action.gradient[0]}CC`, `${action.gradient[1]}F0`]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={StyleSheet.absoluteFillObject}
                />
                <View style={styles.tileIconBg}>
                  <Ionicons name={action.icon} size={26} color="#fff" />
                </View>
                <Text style={styles.tileTitle}>{action.title}</Text>
                <Text style={styles.tileSub}>{action.subtitle}</Text>
                <Ionicons name="arrow-forward-circle-outline" size={20} color="rgba(255,255,255,0.7)" style={styles.tileArrow} />
              </ImageBackground>
            </Pressable>
          ))}
        </View>

        <TestifyTechFooter style={styles.footerSpacing} />
          </>
        )}
        </View>
      </ScrollView>

      {isPatient && matchCelebration ? (
        <MatchCelebrationModal
          visible={!!matchCelebration}
          patientName={matchCelebration.name}
          patientInitials={matchCelebration.initials}
          gradient={['#EC4899', '#BE185D']}
          onGoToChat={() => {
            const id = matchCelebration.id;
            setMatchCelebration(null);
            apiRequest(`/notifications/${id}/read`, { method: 'POST' }).catch(() => null);
            AsyncStorage.getItem('shown_match_celebrations').then((raw) => {
              const prev = raw ? JSON.parse(raw) : [];
              AsyncStorage.setItem('shown_match_celebrations', JSON.stringify([...prev, id]));
            });
            navigation.navigate('MyNutritionists');
          }}
          onClose={() => {
            const id = matchCelebration.id;
            setMatchCelebration(null);
            apiRequest(`/notifications/${id}/read`, { method: 'POST' }).catch(() => null);
            AsyncStorage.getItem('shown_match_celebrations').then((raw) => {
              const prev = raw ? JSON.parse(raw) : [];
              AsyncStorage.setItem('shown_match_celebrations', JSON.stringify([...prev, id]));
            });
          }}
        />
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  webCursor: Platform.OS === 'web' ? { cursor: 'pointer' } : {},
  interactiveHover: { opacity: 0.96 },
  interactiveFocus: { borderWidth: 2, borderColor: '#111827' },
  interactivePressed: { opacity: 0.9, transform: [{ scale: 0.985 }] },
  root: { flex: 1, backgroundColor: colors.background },
  header: { paddingTop: 16, paddingBottom: 36, paddingHorizontal: 20 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  greeting: { fontSize: 15, color: 'rgba(255,255,255,0.85)', fontWeight: '500' },
  userName: { fontSize: 28, fontWeight: '900', color: '#fff', marginTop: 2, letterSpacing: -0.3 },
  roleBadge: { marginTop: 8, alignSelf: 'flex-start' },
  logoMark: {
    width: 56, height: 56, borderRadius: 18,
    backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center',
    ...shadows.card,
  },
  mascotHeader: { width: 70, height: 70 },
  headerRight: { alignItems: 'flex-end', gap: 8 },
  settingsRow: { flexDirection: 'row', gap: 6 },
  settingsBtn: { width: 36, height: 36, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
  grid: { paddingHorizontal: 16, paddingTop: 20, paddingBottom: 8, marginTop: -16 },
  contentWrap: { width: '100%', alignSelf: 'center' },
  homeErrorState: { marginBottom: 24 },

  checklistCard: { backgroundColor: colors.white, borderRadius: radius.xl, padding: 14, marginBottom: 14, ...shadows.card },

  streakWidget: { flexDirection: 'row', alignItems: 'center', borderRadius: radius.xl, paddingHorizontal: 16, paddingVertical: 12, marginBottom: 14, gap: 12 },
  streakWidgetLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  streakFlame: { fontSize: 28 },
  streakNumber: { fontSize: 26, fontWeight: '900' },
  streakLabel: { fontSize: 11, marginTop: -2 },
  streakDivider: { width: 1, height: 36, marginHorizontal: 4 },
  streakWidgetRight: { gap: 2 },
  levelPill: { borderRadius: 20, paddingHorizontal: 8, paddingVertical: 2, alignSelf: 'flex-start' },
  levelPillText: { color: '#fff', fontSize: 11, fontWeight: '800' },
  levelName: { fontSize: 13, fontWeight: '700' },
  xpText: { fontSize: 11 },

  nextApptCard: { borderRadius: radius.xl, marginBottom: 14, overflow: 'hidden', ...shadows.card },
  nextApptBand: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 9 },
  nextApptBandText: { flex: 1, color: '#fff', fontSize: 12, fontWeight: '800' },
  nextApptConfirmedBadge: { backgroundColor: 'rgba(255,255,255,0.25)', borderRadius: radius.full, paddingHorizontal: 8, paddingVertical: 2 },
  nextApptConfirmedText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  nextApptBody: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 12, gap: 8 },
  nextApptInfo: { flex: 1 },
  nextApptDate: { fontSize: 14, fontWeight: '800', marginBottom: 4, textTransform: 'capitalize' },
  nextApptRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  nextApptTime: { fontSize: 13, fontWeight: '700' },
  nextApptDot: { fontSize: 13 },
  nextApptNutri: { fontSize: 13, flex: 1 },
  nextApptActions: { flexDirection: 'row', gap: 8, paddingHorizontal: 12, paddingVertical: 10, borderTopWidth: 1 },
  nextApptActionBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingVertical: 7, borderRadius: radius.full, borderWidth: 1 },
  nextApptActionText: { fontSize: 12, fontWeight: '700' },
  checklistHeader: { marginBottom: 8 },
  checkItemRow: { flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 44, marginTop: 4 },
  checkItemLabel: { flex: 1, fontSize: 13, color: colors.darkMid, fontWeight: '600' },
  checkItemLabelDone: { color: colors.gray, textDecorationLine: 'line-through' },
  checkAction: { borderWidth: 1, borderColor: colors.primary, borderRadius: radius.full, paddingHorizontal: 10, minHeight: 36, justifyContent: 'center' },
  checkActionText: { fontSize: 11, color: colors.primary, fontWeight: '700' },

  planCard: {
    borderRadius: radius.xl,
    padding: 14,
    marginBottom: 14,
    ...shadows.card,
  },
  planHeader: { marginBottom: 10 },
  planUsageBox: {
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: 10,
    marginBottom: 10,
  },
  planUsageHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  planUsageTitle: { fontSize: 13, fontWeight: '800' },
  planUsageMeta: { fontSize: 12, fontWeight: '600' },
  planUsageTrack: {
    height: 7,
    borderRadius: radius.full,
    overflow: 'hidden',
    marginTop: 8,
    marginBottom: 8,
  },
  planUsageFill: { height: '100%' },
  planUsageCaption: { fontSize: 12, fontWeight: '600' },
  planManageButton: {
    marginTop: 10,
    borderWidth: 1,
    borderRadius: radius.full,
    minHeight: 40,
    paddingHorizontal: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  planManageButtonText: { fontSize: 13, fontWeight: '800' },

  // Tip card
  tipCard: {
    borderRadius: radius.xl, overflow: 'hidden',
    marginBottom: 20, minHeight: 160,
    justifyContent: 'flex-end', padding: 16,
    ...shadows.card,
  },
  tipCardImage: { borderRadius: radius.xl },
  tipTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  tipBadge: { paddingHorizontal: 10, paddingVertical: 4 },
  tipDayBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: 'rgba(255,255,255,0.15)', paddingHorizontal: 10, paddingVertical: 4,
    borderRadius: radius.full,
  },
  tipDayText: { fontSize: 12, fontWeight: '700', color: '#FDE68A' },
  tipText: { fontSize: 15, color: '#fff', lineHeight: 22, fontWeight: '500' },

  // Guías Alimentarias banner
  guiasBannerWrapper: {
    borderRadius: radius.xl, overflow: 'hidden',
    marginBottom: 12, ...shadows.card,
    backgroundColor: '#ECFDF5',
  },
  guiasBannerImage: { width: '100%', borderRadius: radius.xl },
  guiasBannerOverlay: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: radius.xl,
    justifyContent: 'flex-end', padding: 14,
  },
  guiasBannerTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  guiasBannerTitle: { fontSize: 17, fontWeight: '800', color: '#fff', marginBottom: 3 },
  guiasBannerSub: { fontSize: 12, color: 'rgba(255,255,255,0.85)', lineHeight: 17 },

  // Guías Alimentarias scroll
  guiasScroll: { marginBottom: 4 },
  guiasContent: { gap: 10, paddingBottom: 16, paddingRight: 16 },
  guiaCard: { width: 140, borderRadius: radius.lg, overflow: 'hidden', ...shadows.card },
  guiaImage: { width: 140, height: 100, justifyContent: 'flex-end' },
  guiaOverlay: {
    borderRadius: radius.lg, padding: 8,
    flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1, justifyContent: 'flex-end',
    flexDirection: 'column', alignItems: 'flex-start', justifyContent: 'flex-end',
  },
  guiaIconBg: {
    width: 24, height: 24, borderRadius: 7,
    alignItems: 'center', justifyContent: 'center', marginBottom: 4,
  },
  guiaLabel: { fontSize: 12, fontWeight: '700', color: '#fff', lineHeight: 16 },

  // Section header
  sectionHeader: { marginBottom: 14, marginLeft: 2 },

  // Feature discovery tips
  featureTipsScroll: { marginBottom: 20 },
  featureTipsContent: { gap: 10, paddingBottom: 4, paddingRight: 16 },
  featureTipCard: { width: 210, borderRadius: radius.xl, overflow: 'hidden', ...shadows.card },
  featureTipInner: { padding: 16, minHeight: 178, justifyContent: 'space-between' },
  featureTipIconBg: {
    width: 44, height: 44, borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center', justifyContent: 'center', marginBottom: 10,
  },
  featureTipBadgeText: {
    fontSize: 11, fontWeight: '700', color: 'rgba(255,255,255,0.75)',
    textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: 6,
  },
  featureTipMessage: { fontSize: 13, color: '#fff', lineHeight: 19, fontWeight: '600', flex: 1 },
  featureTipCta: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: 'rgba(255,255,255,0.22)',
    borderRadius: radius.full,
    paddingHorizontal: 12, paddingVertical: 7,
    marginTop: 12, alignSelf: 'flex-start',
  },
  featureTipCtaText: { fontSize: 12, fontWeight: '800', color: '#fff' },

  // Action tiles
  tilesContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tileWrapper: { width: '47.5%', borderRadius: radius.xl, overflow: 'hidden', ...shadows.cardGreen },
  tileWrapperWide: { width: '31.7%' },
  tile: { minHeight: 170, padding: 16, justifyContent: 'space-between', overflow: 'hidden' },
  tileImage: { borderRadius: radius.xl },
  tileIconBg: {
    width: 48, height: 48, borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center', justifyContent: 'center', marginBottom: 8,
  },
  tileTitle: { fontSize: 15, fontWeight: '800', color: '#fff', lineHeight: 20 },
  tileSub: { fontSize: 12, color: 'rgba(255,255,255,0.8)', marginTop: 3, lineHeight: 16 },
  tileArrow: { alignSelf: 'flex-end', marginTop: 6 },
  footerSpacing: { marginTop: 16 },

  // Next appointment widget
  apptWidget: { marginBottom: 16, borderRadius: radius.xl, overflow: 'hidden', ...shadows.card },
  apptWidgetInner: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16 },
  apptWidgetIcon: { width: 44, height: 44, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  apptWidgetInfo: { flex: 1 },
  apptWidgetLabel: { fontSize: 11, fontWeight: '700', color: 'rgba(255,255,255,0.75)', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 3 },
  apptWidgetDate: { fontSize: 15, fontWeight: '800', color: '#fff', textTransform: 'capitalize' },
  apptWidgetTime: { fontSize: 12, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
});
