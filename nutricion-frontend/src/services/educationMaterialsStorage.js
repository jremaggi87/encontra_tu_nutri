import AsyncStorage from '@react-native-async-storage/async-storage';

const EDUCATION_MATERIALS_KEY = 'education_materials_v1';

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
  if (typeof value === 'string') {
    return value
      .split(/[\n,]+/)
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
};

export const listEducationMaterials = async () => {
  const raw = await AsyncStorage.getItem(EDUCATION_MATERIALS_KEY);
  return safeParse(raw);
};

const persistEducationMaterials = async (materials) => {
  await AsyncStorage.setItem(EDUCATION_MATERIALS_KEY, JSON.stringify(materials));
};

export const listEducationMaterialsByNutritionist = async (nutritionistId) => {
  const all = await listEducationMaterials();
  return all
    .filter((item) => item.nutritionistId === nutritionistId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
};

export const listEducationMaterialsForPatient = async (patientId) => {
  const all = await listEducationMaterials();
  return all
    .filter((item) => Array.isArray(item.patientIds) && item.patientIds.includes(patientId))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
};

export const createEducationMaterial = async ({
  nutritionistId,
  title,
  text,
  imageUrls,
  videoUrls,
  links,
  patientIds,
}) => {
  const all = await listEducationMaterials();
  const now = new Date().toISOString();

  const entry = {
    id: `mat_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    nutritionistId,
    title: String(title || '').trim(),
    text: String(text || '').trim(),
    imageUrls: normalizeArrayField(imageUrls),
    videoUrls: normalizeArrayField(videoUrls),
    links: normalizeArrayField(links),
    patientIds: normalizeArrayField(patientIds),
    createdAt: now,
    updatedAt: now,
  };

  all.push(entry);
  await persistEducationMaterials(all);
  return entry;
};

