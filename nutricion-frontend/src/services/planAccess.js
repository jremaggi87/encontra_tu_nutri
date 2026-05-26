import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'nutri_plan_key';

// Modules that are gated behind a plan
export const GATED_MODULES = {
  tools: { label: 'Herramientas', icon: 'construct-outline', requiredPlan: 'pro' },
  content_library: { label: 'Planes y Recetas', icon: 'bookmarks-outline', requiredPlan: 'pro' },
  education_materials: { label: 'Material educativo', icon: 'library-outline', requiredPlan: 'pro' },
  custom_reminders: { label: 'Recordatorios personalizados', icon: 'mail-open-outline', requiredPlan: 'pro' },
  finance: { label: 'Finanzas', icon: 'wallet-outline', requiredPlan: 'studio' },
  inventory: { label: 'Insumos', icon: 'cube-outline', requiredPlan: 'studio' },
};

export const PLAN_LABELS = {
  free: 'Free',
  pro: 'Pro',
  studio: 'Studio',
  elite: 'Elite',
};

// Access matrix: planKey → moduleKey → boolean
export const PLAN_ACCESS = {
  free: {
    tools: false,
    content_library: false,
    education_materials: false,
    custom_reminders: false,
    finance: false,
    inventory: false,
  },
  pro: {
    tools: true,
    content_library: true,
    education_materials: true,
    custom_reminders: true,
    finance: false,
    inventory: false,
  },
  studio: {
    tools: true,
    content_library: true,
    education_materials: true,
    custom_reminders: true,
    finance: true,
    inventory: true,
  },
  elite: {
    tools: true,
    content_library: true,
    education_materials: true,
    custom_reminders: true,
    finance: true,
    inventory: true,
  },
};

/**
 * Returns true if the given plan has access to the given module.
 * Modules not listed in GATED_MODULES are always accessible.
 */
export function hasModuleAccess(planKey, moduleKey) {
  if (!GATED_MODULES[moduleKey]) return true;
  const access = PLAN_ACCESS[planKey] || PLAN_ACCESS.free;
  return access[moduleKey] !== false;
}

/** Persist the current plan key to AsyncStorage so screens can read it without an API call. */
export async function savePlanKey(planKey) {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, planKey || 'free');
  } catch {
    // non-critical
  }
}

/** Read the cached plan key. Defaults to 'free'. */
export async function loadPlanKey() {
  try {
    const val = await AsyncStorage.getItem(STORAGE_KEY);
    return val || 'free';
  } catch {
    return 'free';
  }
}
