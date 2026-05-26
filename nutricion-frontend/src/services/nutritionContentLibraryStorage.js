import AsyncStorage from '@react-native-async-storage/async-storage';

const NUTRITION_CONTENT_LIBRARY_KEY = 'nutrition_content_library_v1';

const safeParse = (raw) => {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const normalizeArrayField = (value) => {
  if (!value) return [];
  if (Array.isArray(value)) {
    return value
      .map((item) => (typeof item === 'string' ? item.trim() : ''))
      .filter(Boolean);
  }
  return [];
};

const persist = async (items) => {
  await AsyncStorage.setItem(NUTRITION_CONTENT_LIBRARY_KEY, JSON.stringify(items));
};

export const listNutritionContentLibrary = async () => {
  const raw = await AsyncStorage.getItem(NUTRITION_CONTENT_LIBRARY_KEY);
  return safeParse(raw);
};

export const listNutritionContentByNutritionist = async (nutritionistId) => {
  const all = await listNutritionContentLibrary();
  return all
    .filter((item) => item.nutritionistId === nutritionistId)
    .sort((a, b) => new Date(b.updatedAt || b.createdAt).getTime() - new Date(a.updatedAt || a.createdAt).getTime());
};

export const createNutritionContentItem = async ({
  nutritionistId,
  type,
  title,
  content,
  ingredients,
  instructions,
}) => {
  const all = await listNutritionContentLibrary();
  const now = new Date().toISOString();
  const entry = {
    id: `lib_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    nutritionistId,
    type: type === 'recipe' ? 'recipe' : 'plan',
    title: String(title || '').trim(),
    content: String(content || '').trim(),
    ingredients: String(ingredients || '').trim(),
    instructions: String(instructions || '').trim(),
    assignedPatientIds: [],
    createdAt: now,
    updatedAt: now,
    lastAssignedAt: null,
  };

  all.push(entry);
  await persist(all);
  return entry;
};

export const markNutritionContentAssigned = async ({ itemId, patientIds }) => {
  const all = await listNutritionContentLibrary();
  const index = all.findIndex((item) => item.id === itemId);
  if (index < 0) {
    throw new Error('Contenido no encontrado');
  }

  const now = new Date().toISOString();
  const current = all[index];
  const mergedPatientIds = Array.from(
    new Set([...(current.assignedPatientIds || []), ...normalizeArrayField(patientIds)])
  );

  all[index] = {
    ...current,
    assignedPatientIds: mergedPatientIds,
    updatedAt: now,
    lastAssignedAt: now,
  };

  await persist(all);
  return all[index];
};

