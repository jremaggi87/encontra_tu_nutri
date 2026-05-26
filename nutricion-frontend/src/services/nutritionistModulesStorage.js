import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'nutritionist_modules_v1';

export const DEFAULT_NUTRITIONIST_MODULES = {
  appointments: true,
  inventory: true,
  plans: true,
  recipes: true,
  anamnesis: true,
  availability: true,
  invitations: true,
  patients: true,
  education_materials: true,
  content_library: true,
  product_feedback: true,
  finance: true,
  tools: true,
  subscriptions: true,
  reminders: true,
};

export const NUTRITIONIST_MODULE_OPTIONS = [
  {
    key: 'appointments',
    title: 'Mis turnos',
    description: 'Agenda y gestión de turnos',
    icon: 'calendar-outline',
  },
  {
    key: 'inventory',
    title: 'Insumos',
    description: 'Stock y control de insumos',
    icon: 'cube-outline',
  },
  {
    key: 'plans',
    title: 'Planes',
    description: 'Crear y asignar planes',
    icon: 'document-text-outline',
  },
  {
    key: 'recipes',
    title: 'Recetas',
    description: 'Crear y asignar recetas',
    icon: 'restaurant-outline',
  },
  {
    key: 'anamnesis',
    title: 'Anamnesis',
    description: 'Solicitud y vista de anamnesis',
    icon: 'clipboard-outline',
  },
  {
    key: 'availability',
    title: 'Disponibilidad',
    description: 'Horarios y bloques de atención',
    icon: 'time-outline',
  },
  {
    key: 'invitations',
    title: 'Invitaciones',
    description: 'Solicitudes de pacientes',
    icon: 'heart-outline',
  },
  {
    key: 'patients',
    title: 'Mis pacientes',
    description: 'Listado de pacientes vinculados',
    icon: 'people-outline',
  },
  {
    key: 'education_materials',
    title: 'Material educativo',
    description: 'Creación y asignación de recursos',
    icon: 'library-outline',
  },
  {
    key: 'content_library',
    title: 'Biblioteca de planes y recetas',
    description: 'Plantillas para asignar luego',
    icon: 'bookmarks-outline',
  },
  {
    key: 'product_feedback',
    title: 'Sugerencias de app',
    description: 'Reportes de errores, mejoras y funciones',
    icon: 'chatbox-ellipses-outline',
  },
  {
    key: 'finance',
    title: 'Finanzas',
    description: 'Pagos, gastos e ingresos netos',
    icon: 'wallet-outline',
  },
  {
    key: 'tools',
    title: 'Herramientas',
    description: 'Calculadoras de TMB y gasto energético',
    icon: 'construct-outline',
  },
  {
    key: 'subscriptions',
    title: 'Suscripciones',
    description: 'Plan actual, límites y cambios de plan',
    icon: 'card-outline',
  },
  {
    key: 'reminders',
    title: 'Recordatorios de turnos',
    description: 'Canales, diseño y mensaje de recordatorio',
    icon: 'mail-outline',
  },
];

const safeParse = (raw) => {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
};

const sanitizeModules = (value) => {
  const source = value && typeof value === 'object' ? value : {};
  return Object.keys(DEFAULT_NUTRITIONIST_MODULES).reduce((acc, key) => {
    const raw = source[key];
    acc[key] = typeof raw === 'boolean' ? raw : DEFAULT_NUTRITIONIST_MODULES[key];
    return acc;
  }, {});
};

export const getNutritionistModules = async (nutritionistId) => {
  if (!nutritionistId) return { ...DEFAULT_NUTRITIONIST_MODULES };
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  const allSettings = safeParse(raw);
  const stored = sanitizeModules(allSettings[nutritionistId]);
  return { ...DEFAULT_NUTRITIONIST_MODULES, ...stored };
};

export const saveNutritionistModules = async (nutritionistId, modules) => {
  if (!nutritionistId) return { ...DEFAULT_NUTRITIONIST_MODULES };
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  const allSettings = safeParse(raw);
  const next = sanitizeModules(modules);
  allSettings[nutritionistId] = next;
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(allSettings));
  return next;
};

export const resetNutritionistModules = async (nutritionistId) => {
  return saveNutritionistModules(nutritionistId, DEFAULT_NUTRITIONIST_MODULES);
};
