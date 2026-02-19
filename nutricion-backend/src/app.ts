import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import crypto from 'crypto';

dotenv.config();

const app = express();
type UserType = 'patient' | 'nutritionist';

type User = {
  id: string;
  name: string;
  email: string;
  userType: UserType;
  isMatched?: boolean;
  createdAt: string;
  photoUrl: string | null;
  age: number | null;
  gender: string | null;
  address: string | null;
  phone: string | null;
  patientInsurance: string | null;
  dietaryPreferences: string | null;
  diseases: string | null;
  searchGoal: string | null;
  degree: string | null;
  specialty: string | null;
  servicesOffered: string[] | null;
  acceptsInsurance: boolean | null;
  insuranceOptions: string[] | null;
  consultationPrice: number | null;
  latitude: number | null;
  longitude: number | null;
};

type DbUserRow = {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  user_type: UserType;
  created_at: string;
  photo_url: string | null;
  age: number | null;
  gender: string | null;
  address: string | null;
  phone: string | null;
  patient_insurance: string | null;
  dietary_preferences: string | null;
  diseases: string | null;
  search_goal: string | null;
  degree: string | null;
  specialty: string | null;
  services_offered: string[] | null;
  accepts_insurance: boolean | null;
  insurance_options: string[] | null;
  consultation_price: number | null;
  latitude: number | null;
  longitude: number | null;
};

type SupabaseErrorPayload = {
  message?: string;
  code?: string;
  details?: string;
  hint?: string;
};

type DbMatchInvitation = {
  id: string;
  patient_id: string;
  nutritionist_id: string;
  status: 'pending' | 'accepted' | 'rejected';
  created_at: string;
  responded_at: string | null;
};

type DbConversation = {
  id: string;
  patient_id: string;
  nutritionist_id: string;
  created_at: string;
};

type DbMessage = {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  created_at: string;
};

type DbAvailabilitySlot = {
  id: string;
  nutritionist_id: string;
  start_time: string;
  end_time: string;
  location_name: string | null;
  location_address: string | null;
  location_latitude: number | null;
  location_longitude: number | null;
  is_booked: boolean;
  appointment_id: string | null;
  created_at: string;
};

type DbAvailabilityTemplate = {
  id: string;
  nutritionist_id: string;
  name: string;
  start_time: string;
  end_time: string;
  duration_minutes: number;
  repeat_mode: 'none' | 'weekdays' | 'custom';
  repeat_weeks: number;
  custom_weekdays: number[];
  is_default: boolean;
  created_at: string;
  updated_at: string;
};

type DbAppointment = {
  id: string;
  patient_id: string;
  nutritionist_id: string;
  slot_id: string;
  start_time: string;
  end_time: string;
  status: 'scheduled' | 'cancelled' | 'rescheduled' | 'completed';
  cancelled_at: string | null;
  created_at: string;
  updated_at: string;
};

type DbNotification = {
  id: string;
  user_id: string;
  appointment_id: string | null;
  type: string;
  title: string;
  message: string;
  scheduled_for: string;
  delivered_at: string | null;
  is_read: boolean;
  created_at: string;
};

type DbClinicalRecord = {
  id: string;
  patient_id: string;
  nutritionist_id: string;
  diagnosis: string | null;
  allergies: string | null;
  objectives: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

type DbNutritionPlan = {
  id: string;
  patient_id: string;
  nutritionist_id: string;
  title: string;
  content: string;
  status: 'draft' | 'active' | 'archived';
  start_date: string | null;
  end_date: string | null;
  created_at: string;
  updated_at: string;
};

type DbNutritionRecipe = {
  id: string;
  patient_id: string;
  nutritionist_id: string;
  title: string;
  ingredients: string;
  instructions: string;
  created_at: string;
};

type DbNutritionPlanVersion = {
  id: string;
  plan_id: string;
  version_number: number;
  title: string;
  content: string;
  source: string;
  model: string | null;
  prompt: string | null;
  created_by: string | null;
  created_at: string;
};

type DbInventoryItem = {
  id: string;
  nutritionist_id: string;
  name: string;
  quantity: number;
  unit: string;
  min_quantity: number;
  category: string | null;
  provider: string | null;
  expires_at: string | null;
  created_at: string;
  updated_at: string;
};

type DbInventoryMovement = {
  id: string;
  item_id: string;
  nutritionist_id: string;
  movement_type: 'initial' | 'entry' | 'exit' | 'adjustment';
  quantity: number;
  delta_quantity: number;
  previous_quantity: number;
  new_quantity: number;
  note: string | null;
  created_at: string;
};

type DbAppointmentPayment = {
  id: string;
  appointment_id: string;
  patient_id: string;
  nutritionist_id: string;
  amount: number;
  provider: string;
  external_preference_id: string | null;
  external_payment_id: string | null;
  checkout_url: string | null;
  status: 'pending' | 'paid' | 'failed' | 'cancelled';
  created_at: string;
  updated_at: string;
};

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const hasPlaceholderSupabaseUrl = (supabaseUrl || '').includes('YOUR_PROJECT_REF');
const hasPlaceholderServiceRoleKey = (supabaseServiceRoleKey || '').includes(
  'YOUR_SERVICE_ROLE_KEY'
);

const hasSupabaseConfig =
  Boolean(supabaseUrl && supabaseServiceRoleKey) &&
  !hasPlaceholderSupabaseUrl &&
  !hasPlaceholderServiceRoleKey;

const isDevelopment = (process.env.NODE_ENV || 'development') === 'development';
const devSeedToken = process.env.DEV_SEED_TOKEN || '';

const createSupabaseHeaders = (prefer = 'return=representation') => ({
  apikey: supabaseServiceRoleKey as string,
  Authorization: `Bearer ${supabaseServiceRoleKey as string}`,
  'Content-Type': 'application/json',
  Prefer: prefer,
});

const missingConfigResponse = {
  message:
    'Configura SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY reales en el backend (.env)',
};

const selectColumns =
  'id,name,email,password_hash,user_type,created_at,photo_url,age,gender,address,phone,patient_insurance,dietary_preferences,diseases,search_goal,degree,specialty,services_offered,accepts_insurance,insurance_options,consultation_price,latitude,longitude';

const SUPPORTED_INSURANCE_OPTIONS = [
  'OSDE',
  'Swiss Medical',
  'Medife',
  'Galeno',
  'Sancor Salud',
  'Solo particular',
] as const;
const SOLO_PARTICULAR = 'Solo particular';
const geocodingUserAgent = 'NutriMatch/1.0 (dev@test.local)';
const PROFILE_IMAGES_BUCKET = 'profile-images';
const DEFAULT_PATIENT_PHOTO_URL =
  'https://api.dicebear.com/9.x/adventurer/svg?seed=patient-default';
const DEFAULT_NUTRITIONIST_PHOTO_URL =
  'https://api.dicebear.com/9.x/adventurer/svg?seed=nutritionist-default';
const mercadoPagoAccessToken = process.env.MERCADOPAGO_ACCESS_TOKEN || '';
const mercadoPagoPublicBaseUrl =
  process.env.MERCADOPAGO_PUBLIC_BASE_URL || 'https://nutrimatch.app';
const openAIApiKey = process.env.OPENAI_API_KEY || '';
const openAIModel = process.env.OPENAI_MODEL || 'gpt-4.1-mini';
const GENDER_OPTIONS = ['Femenino', 'Masculino', 'No binario', 'Prefiero no decir'] as const;
const SPECIALTY_OPTIONS = [
  'Nutrición clínica',
  'Nutrición deportiva',
  'Nutrición funcional',
  'Nutrición pediátrica',
  'Nutrición vegetariana/vegana',
  'Nutrición para diabetes',
] as const;
const DIETARY_PREFERENCE_OPTIONS = [
  'Sin gluten (celíaco)',
  'Sin lactosa',
  'Vegetariano',
  'Vegano',
  'Keto',
  'Diabetes friendly',
] as const;
const NUTRITIONIST_SERVICE_OPTIONS = [
  'Planes de alimentación',
  'Bioimpedancia',
  'Rutinas deportivas',
  'Antropometría',
  'Educación alimentaria',
  'Seguimiento online',
  'Talleres grupales',
] as const;

const normalizeOptionalString = (value: unknown): string | null => {
  if (typeof value !== 'string') {
    return null;
  }

  const trimmed = value.trim();
  return trimmed ? trimmed : null;
};

const parseOptionalNumber = (value: unknown): number | null | 'invalid' => {
  if (value === undefined || value === null || value === '') {
    return null;
  }

  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : 'invalid';
  }

  if (typeof value === 'string') {
    const parsed = Number(value.trim());
    return Number.isFinite(parsed) ? parsed : 'invalid';
  }

  return 'invalid';
};

const parseOptionalBoolean = (value: unknown): boolean | null | 'invalid' => {
  if (value === undefined || value === null || value === '') {
    return null;
  }

  if (typeof value === 'boolean') {
    return value;
  }

  if (typeof value === 'string') {
    const lowered = value.trim().toLowerCase();
    if (lowered === 'true' || lowered === '1' || lowered === 'si' || lowered === 'yes') {
      return true;
    }
    if (lowered === 'false' || lowered === '0' || lowered === 'no') {
      return false;
    }
  }

  return 'invalid';
};

const parseInsuranceOptions = (value: unknown): string[] | null | 'invalid' => {
  if (value === undefined || value === null) {
    return null;
  }
  if (!Array.isArray(value)) {
    return 'invalid';
  }

  const normalized = Array.from(
    new Set(
      value
        .map((item) => (typeof item === 'string' ? item.trim() : ''))
        .filter((item): item is string => Boolean(item))
    )
  );

  if (
    normalized.some(
      (item) => !SUPPORTED_INSURANCE_OPTIONS.includes(item as (typeof SUPPORTED_INSURANCE_OPTIONS)[number])
    )
  ) {
    return 'invalid';
  }

  return normalized;
};

const parseEnumValue = <T extends readonly string[]>(
  value: unknown,
  allowed: T
): T[number] | null | 'invalid' => {
  if (value === undefined || value === null || value === '') {
    return null;
  }
  if (typeof value !== 'string') {
    return 'invalid';
  }
  const normalized = value.trim();
  if (!normalized) {
    return null;
  }
  if (!allowed.includes(normalized as T[number])) {
    return 'invalid';
  }
  return normalized as T[number];
};

const parseEnumArray = <T extends readonly string[]>(
  value: unknown,
  allowed: T
): string[] | null | 'invalid' => {
  if (value === undefined || value === null || value === '') {
    return null;
  }

  const rawValues = Array.isArray(value)
    ? value
    : typeof value === 'string'
      ? value.split(',')
      : null;

  if (!rawValues) {
    return 'invalid';
  }

  const normalized = Array.from(
    new Set(
      rawValues
        .map((item) => (typeof item === 'string' ? item.trim() : ''))
        .filter((item): item is string => Boolean(item))
    )
  );

  if (normalized.some((item) => !allowed.includes(item as T[number]))) {
    return 'invalid';
  }

  return normalized;
};

const parseOptionalCoordinate = (value: unknown): number | null | 'invalid' => {
  if (value === undefined || value === null || value === '') {
    return null;
  }

  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : 'invalid';
  }

  if (typeof value === 'string') {
    const parsed = Number(value.trim());
    return Number.isFinite(parsed) ? parsed : 'invalid';
  }

  return 'invalid';
};

const parseWeekdaysArray = (value: unknown): number[] | 'invalid' => {
  if (value === undefined || value === null) {
    return [];
  }
  if (!Array.isArray(value)) {
    return 'invalid';
  }
  const numbers = Array.from(
    new Set(
      value
        .map((item) => (typeof item === 'number' ? item : Number(item)))
        .filter((num) => Number.isInteger(num) && num >= 0 && num <= 6)
    )
  );
  if (numbers.length !== value.length) {
    return 'invalid';
  }
  return numbers;
};

const parseIsoDateTime = (value: unknown): string | null => {
  if (typeof value !== 'string') {
    return null;
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }
  return parsed.toISOString();
};

const parseIsoDateOnly = (value: unknown): string | null | 'invalid' => {
  if (value === undefined || value === null || value === '') {
    return null;
  }
  if (typeof value !== 'string') {
    return 'invalid';
  }
  const trimmed = value.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return 'invalid';
  }
  const parsed = new Date(`${trimmed}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime())) {
    return 'invalid';
  }
  const normalized = parsed.toISOString().slice(0, 10);
  return normalized === trimmed ? trimmed : 'invalid';
};

const isFutureIso = (iso: string): boolean => new Date(iso).getTime() > Date.now();

const normalizePhoneForWhatsApp = (phone: string | null): string | null => {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 8) return null;
  return digits;
};

const buildWhatsAppUrl = (phone: string | null, message: string): string | null => {
  const normalizedPhone = normalizePhoneForWhatsApp(phone);
  if (!normalizedPhone) return null;
  return `https://wa.me/${normalizedPhone}?text=${encodeURIComponent(message)}`;
};

const buildAppointmentWhatsAppMessage = (params: {
  patientName: string;
  nutritionistName: string;
  startIso: string;
  endIso: string;
  locationName: string | null;
  locationAddress: string | null;
}) => {
  const startLabel = new Date(params.startIso).toLocaleString('es-AR');
  const endLabel = new Date(params.endIso).toLocaleString('es-AR');
  const place = params.locationName || 'Consultorio';
  const address = params.locationAddress || 'Sin dirección';

  return (
    `Hola ${params.nutritionistName}, te escribo desde NutriMatch.\n` +
    `Confirmo mi turno:\n` +
    `Paciente: ${params.patientName}\n` +
    `Inicio: ${startLabel}\n` +
    `Fin: ${endLabel}\n` +
    `Lugar: ${place} (${address})`
  );
};

const toRadians = (value: number): number => (value * Math.PI) / 180;

const distanceKmBetween = (
  fromLat: number,
  fromLng: number,
  toLat: number,
  toLng: number
): number => {
  const earthRadiusKm = 6371;
  const dLat = toRadians(toLat - fromLat);
  const dLng = toRadians(toLng - fromLng);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(fromLat)) *
      Math.cos(toRadians(toLat)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return earthRadiusKm * c;
};

const getDistanceScore = (distanceKm: number | null): number => {
  if (distanceKm === null) return 50;
  if (distanceKm <= 5) return 100;
  if (distanceKm <= 15) return 85;
  if (distanceKm <= 30) return 65;
  if (distanceKm <= 60) return 45;
  return 20;
};

const getCompatibilityForPair = (patient: DbUserRow, nutritionist: DbUserRow) => {
  const specialtyMatch =
    patient.search_goal && nutritionist.specialty
      ? patient.search_goal === nutritionist.specialty
      : false;
  const specialtyScore = specialtyMatch ? 100 : nutritionist.specialty ? 45 : 20;

  const patientInsurance = patient.patient_insurance;
  const nutritionistInsurance = Array.isArray(nutritionist.insurance_options)
    ? nutritionist.insurance_options
    : [];
  const acceptsInsurance =
    patientInsurance && nutritionistInsurance.includes(patientInsurance) ? true : false;
  const insuranceScore = acceptsInsurance ? 100 : 30;

  let distanceKm: number | null = null;
  if (
    Number.isFinite(Number(patient.latitude)) &&
    Number.isFinite(Number(patient.longitude)) &&
    Number.isFinite(Number(nutritionist.latitude)) &&
    Number.isFinite(Number(nutritionist.longitude))
  ) {
    distanceKm = distanceKmBetween(
      Number(patient.latitude),
      Number(patient.longitude),
      Number(nutritionist.latitude),
      Number(nutritionist.longitude)
    );
  }
  const distanceScore = getDistanceScore(distanceKm);

  const weightedScore = specialtyScore * 0.45 + distanceScore * 0.35 + insuranceScore * 0.2;
  const compatibility = Math.max(0, Math.min(100, Math.round(weightedScore)));

  return {
    compatibility,
    distanceKm: distanceKm !== null ? Math.round(distanceKm * 10) / 10 : null,
    factors: {
      specialtyMatch,
      acceptsPatientInsurance: acceptsInsurance,
      distanceKm: distanceKm !== null ? Math.round(distanceKm * 10) / 10 : null,
    },
  };
};

const geocodeAddress = async (
  address: string | null
): Promise<{ latitude: number | null; longitude: number | null; error?: string }> => {
  if (!address) {
    return { latitude: null, longitude: null };
  }

  try {
    const query = encodeURIComponent(`${address}, Argentina`);
    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?q=${query}&format=json&limit=1`,
      {
        headers: {
          'User-Agent': geocodingUserAgent,
          Accept: 'application/json',
        },
      }
    );

    if (!response.ok) {
      return {
        latitude: null,
        longitude: null,
        error: `Geocoding HTTP ${response.status}`,
      };
    }

    const rows = (await response.json()) as Array<{ lat: string; lon: string }>;
    const first = rows[0];
    if (!first) {
      return { latitude: null, longitude: null };
    }

    const lat = Number(first.lat);
    const lon = Number(first.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
      return { latitude: null, longitude: null, error: 'Invalid geocoding coordinates' };
    }

    return { latitude: lat, longitude: lon };
  } catch (error) {
    return {
      latitude: null,
      longitude: null,
      error: error instanceof Error ? error.message : 'fetch failed',
    };
  }
};

const mapDbUserToUser = (dbUser: DbUserRow): User => ({
  id: dbUser.id,
  name: dbUser.name,
  email: dbUser.email,
  userType: dbUser.user_type,
  createdAt: dbUser.created_at,
  photoUrl:
    dbUser.photo_url ||
    (dbUser.user_type === 'nutritionist'
      ? DEFAULT_NUTRITIONIST_PHOTO_URL
      : DEFAULT_PATIENT_PHOTO_URL),
  age: dbUser.age,
  gender: dbUser.gender,
  address: dbUser.address,
  phone: dbUser.phone,
  patientInsurance: dbUser.patient_insurance,
  dietaryPreferences: dbUser.dietary_preferences,
  diseases: dbUser.diseases,
  searchGoal: dbUser.search_goal,
  degree: dbUser.degree,
  specialty: dbUser.specialty,
  servicesOffered: dbUser.services_offered,
  acceptsInsurance: dbUser.accepts_insurance,
  insuranceOptions: dbUser.insurance_options,
  consultationPrice: dbUser.consultation_price,
  latitude: dbUser.latitude,
  longitude: dbUser.longitude,
});

const buildBaseProfilePayload = (body: Record<string, unknown>) => {
  const age = parseOptionalNumber(body.age);
  if (age === 'invalid') {
    return { error: 'age debe ser un numero valido' };
  }

  const gender = parseEnumValue(body.gender, GENDER_OPTIONS);
  if (gender === 'invalid') {
    return {
      error:
        'gender invalido. Valores permitidos: Femenino, Masculino, No binario, Prefiero no decir',
    };
  }

  const latitude = parseOptionalCoordinate(body.latitude);
  if (latitude === 'invalid') {
    return { error: 'latitude debe ser un numero valido' };
  }

  const longitude = parseOptionalCoordinate(body.longitude);
  if (longitude === 'invalid') {
    return { error: 'longitude debe ser un numero valido' };
  }

  return {
    payload: {
      age,
      gender,
      address: normalizeOptionalString(body.address),
      photo_url: normalizeOptionalString(body.photoUrl),
      latitude,
      longitude,
    },
  };
};

const buildPatientPayload = (body: Record<string, unknown>) => ({
  dietary_preferences: (() => {
    const parsed = parseEnumArray(body.dietaryPreferences, DIETARY_PREFERENCE_OPTIONS);
    if (parsed === null) return null;
    if (parsed === 'invalid') return 'invalid';
    return parsed.join(', ');
  })(),
  search_goal: parseEnumValue(body.searchGoal, SPECIALTY_OPTIONS),
  phone: normalizeOptionalString(body.phone),
  patient_insurance: parseEnumValue(body.patientInsurance, SUPPORTED_INSURANCE_OPTIONS),
  diseases: normalizeOptionalString(body.diseases),
  degree: null,
  specialty: null,
  accepts_insurance: null,
  insurance_options: null,
  consultation_price: null,
});

const buildNutritionistPayload = (body: Record<string, unknown>) => {
  const consultationPrice = parseOptionalNumber(body.consultationPrice);
  if (consultationPrice === 'invalid') {
    return { error: 'consultationPrice debe ser un numero valido' };
  }

  const specialty = parseEnumValue(body.specialty, SPECIALTY_OPTIONS);
  if (specialty === 'invalid') {
    return {
      error: 'specialty invalida. Usa una opción soportada',
    };
  }

  const insuranceOptions = parseInsuranceOptions(body.insuranceOptions);
  if (insuranceOptions === 'invalid') {
    return {
      error:
        'insuranceOptions debe ser una lista válida (OSDE, Swiss Medical, Medife, Galeno, Sancor Salud, Solo particular)',
    };
  }
  const servicesOffered = parseEnumArray(body.servicesOffered, NUTRITIONIST_SERVICE_OPTIONS);
  if (servicesOffered === 'invalid') {
    return {
      error: 'servicesOffered invalido. Usa una opción soportada',
    };
  }

  const receivesInsurance = Boolean(
    insuranceOptions && insuranceOptions.some((item) => item !== SOLO_PARTICULAR)
  );

  return {
    payload: {
      phone: normalizeOptionalString(body.phone),
      patient_insurance: null,
      dietary_preferences: null,
      diseases: null,
      search_goal: null,
      degree: normalizeOptionalString(body.degree),
      specialty,
      services_offered: servicesOffered,
      accepts_insurance: receivesInsurance,
      insurance_options: insuranceOptions,
      consultation_price: consultationPrice,
    },
  };
};

const validateRequiredProfileFields = (
  userType: UserType,
  baseFields: { age: number | null; gender: string | null; address: string | null },
  rolePayload: Record<string, unknown>
): string | null => {
  if (baseFields.age === null || baseFields.gender === null || baseFields.address === null) {
    return 'age, gender y address son obligatorios';
  }

  if (userType === 'patient') {
    if (rolePayload.patient_insurance === 'invalid') {
      return 'patientInsurance contiene un valor no permitido';
    }
    if (rolePayload.dietary_preferences === 'invalid') {
      return 'dietaryPreferences contiene valores no permitidos';
    }
    if (rolePayload.search_goal === 'invalid') {
      return 'searchGoal contiene un valor no permitido';
    }
    if (
      !rolePayload.phone ||
      !rolePayload.patient_insurance ||
      !rolePayload.dietary_preferences ||
      !rolePayload.diseases ||
      !rolePayload.search_goal
    ) {
      return 'Para paciente son obligatorios: phone, patientInsurance, dietaryPreferences, diseases, searchGoal';
    }
  }

  if (userType === 'nutritionist') {
    if (
      !rolePayload.degree ||
      !rolePayload.specialty ||
      !rolePayload.services_offered ||
      !Array.isArray(rolePayload.services_offered) ||
      rolePayload.services_offered.length === 0 ||
      !rolePayload.insurance_options ||
      !Array.isArray(rolePayload.insurance_options) ||
      rolePayload.insurance_options.length === 0 ||
      rolePayload.consultation_price === null
    ) {
      return 'Para nutricionista son obligatorios: degree, specialty, servicesOffered, insuranceOptions, consultationPrice';
    }
  }

  return null;
};

const fetchUserById = async (id: string): Promise<{ user: DbUserRow | null; error?: string }> => {
  try {
    const query = new URLSearchParams({
      select: selectColumns,
      id: `eq.${id}`,
      limit: '1',
    });

    const response = await fetch(`${supabaseUrl}/rest/v1/app_users?${query.toString()}`, {
      method: 'GET',
      headers: createSupabaseHeaders(),
    });

    if (!response.ok) {
      const errorPayload = (await response.json().catch(() => null)) as
        | SupabaseErrorPayload
        | null;
      return { user: null, error: errorPayload?.message || 'Unknown error' };
    }

    const rows = (await response.json()) as DbUserRow[];
    return { user: rows[0] || null };
  } catch (error) {
    return { user: null, error: error instanceof Error ? error.message : 'fetch failed' };
  }
};

const fetchUsersByIds = async (
  ids: string[]
): Promise<{ users: DbUserRow[]; error?: string }> => {
  if (ids.length === 0) {
    return { users: [] };
  }

  try {
    const inClause = `(${ids.join(',')})`;
    const query = new URLSearchParams({
      select: selectColumns,
      id: `in.${inClause}`,
    });

    const response = await fetch(`${supabaseUrl}/rest/v1/app_users?${query.toString()}`, {
      method: 'GET',
      headers: createSupabaseHeaders(),
    });

    if (!response.ok) {
      const errorPayload = (await response.json().catch(() => null)) as
        | SupabaseErrorPayload
        | null;
      return { users: [], error: errorPayload?.message || 'Unknown error' };
    }

    const rows = (await response.json()) as DbUserRow[];
    return { users: rows };
  } catch (error) {
    return { users: [], error: error instanceof Error ? error.message : 'fetch failed' };
  }
};

const fetchAvailabilitySlotById = async (
  slotId: string
): Promise<{ slot: DbAvailabilitySlot | null; error?: string }> => {
  try {
    const query = new URLSearchParams({
      select:
        'id,nutritionist_id,start_time,end_time,location_name,location_address,location_latitude,location_longitude,is_booked,appointment_id,created_at',
      id: `eq.${slotId}`,
      limit: '1',
    });

    const response = await fetch(
      `${supabaseUrl}/rest/v1/nutritionist_availability?${query.toString()}`,
      {
        method: 'GET',
        headers: createSupabaseHeaders(),
      }
    );

    if (!response.ok) {
      const errorPayload = (await response.json().catch(() => null)) as
        | SupabaseErrorPayload
        | null;
      return { slot: null, error: errorPayload?.message || 'Unknown error' };
    }

    const rows = (await response.json()) as DbAvailabilitySlot[];
    return { slot: rows[0] || null };
  } catch (error) {
    return { slot: null, error: error instanceof Error ? error.message : 'fetch failed' };
  }
};

const fetchAppointmentById = async (
  appointmentId: string
): Promise<{ appointment: DbAppointment | null; error?: string }> => {
  try {
    const query = new URLSearchParams({
      select:
        'id,patient_id,nutritionist_id,slot_id,start_time,end_time,status,cancelled_at,created_at,updated_at',
      id: `eq.${appointmentId}`,
      limit: '1',
    });

    const response = await fetch(`${supabaseUrl}/rest/v1/appointments?${query.toString()}`, {
      method: 'GET',
      headers: createSupabaseHeaders(),
    });

    if (!response.ok) {
      const errorPayload = (await response.json().catch(() => null)) as
        | SupabaseErrorPayload
        | null;
      return { appointment: null, error: errorPayload?.message || 'Unknown error' };
    }

    const rows = (await response.json()) as DbAppointment[];
    return { appointment: rows[0] || null };
  } catch (error) {
    return { appointment: null, error: error instanceof Error ? error.message : 'fetch failed' };
  }
};

const fetchNutritionPlanById = async (
  planId: string
): Promise<{ plan: DbNutritionPlan | null; error?: string }> => {
  try {
    const query = new URLSearchParams({
      select:
        'id,patient_id,nutritionist_id,title,content,status,start_date,end_date,created_at,updated_at',
      id: `eq.${planId}`,
      limit: '1',
    });
    const response = await fetch(`${supabaseUrl}/rest/v1/nutrition_plans?${query.toString()}`, {
      method: 'GET',
      headers: createSupabaseHeaders(),
    });
    if (!response.ok) {
      const errorPayload = (await response.json().catch(() => null)) as
        | SupabaseErrorPayload
        | null;
      return { plan: null, error: errorPayload?.message || 'Unknown error' };
    }
    const rows = (await response.json()) as DbNutritionPlan[];
    return { plan: rows[0] || null };
  } catch (error) {
    return { plan: null, error: error instanceof Error ? error.message : 'fetch failed' };
  }
};

const createNutritionPlanVersion = async (params: {
  planId: string;
  title: string;
  content: string;
  createdBy: string | null;
  source: string;
  model?: string | null;
  prompt?: string | null;
}): Promise<{ version: DbNutritionPlanVersion | null; error?: string }> => {
  const { planId, title, content, createdBy, source, model, prompt } = params;
  try {
    const query = new URLSearchParams({
      select: 'version_number',
      plan_id: `eq.${planId}`,
      order: 'version_number.desc',
      limit: '1',
    });
    const existingResponse = await fetch(
      `${supabaseUrl}/rest/v1/nutrition_plan_versions?${query.toString()}`,
      {
        method: 'GET',
        headers: createSupabaseHeaders(),
      }
    );
    if (!existingResponse.ok) {
      return { version: null, error: 'No se pudo leer versions existentes' };
    }
    const existing = (await existingResponse.json()) as Array<{ version_number: number }>;
    const nextVersion = (existing[0]?.version_number || 0) + 1;

    const createResponse = await fetch(`${supabaseUrl}/rest/v1/nutrition_plan_versions`, {
      method: 'POST',
      headers: createSupabaseHeaders(),
      body: JSON.stringify({
        plan_id: planId,
        version_number: nextVersion,
        title,
        content,
        source,
        model: model || null,
        prompt: prompt || null,
        created_by: createdBy,
      }),
    });
    if (!createResponse.ok) {
      const errorPayload = (await createResponse.json().catch(() => null)) as
        | SupabaseErrorPayload
        | null;
      return { version: null, error: errorPayload?.message || 'Unknown error' };
    }
    const rows = (await createResponse.json()) as DbNutritionPlanVersion[];
    return { version: rows[0] || null };
  } catch (error) {
    return { version: null, error: error instanceof Error ? error.message : 'fetch failed' };
  }
};

const fetchMatchedNutritionistIdsForPatient = async (
  patientId: string
): Promise<{ nutritionistIds: Set<string>; error?: string }> => {
  try {
    const invitationQuery = new URLSearchParams({
      select: 'nutritionist_id',
      patient_id: `eq.${patientId}`,
      status: 'eq.accepted',
    });

    const invitationResponse = await fetch(
      `${supabaseUrl}/rest/v1/match_invitations?${invitationQuery.toString()}`,
      {
        method: 'GET',
        headers: createSupabaseHeaders(),
      }
    );

    if (!invitationResponse.ok) {
      const errorPayload = (await invitationResponse.json().catch(() => null)) as
        | SupabaseErrorPayload
        | null;
      return { nutritionistIds: new Set(), error: errorPayload?.message || 'Unknown error' };
    }

    const invitations = (await invitationResponse.json()) as Array<{ nutritionist_id: string }>;
    const ids = new Set(invitations.map((item) => item.nutritionist_id));

    const conversationQuery = new URLSearchParams({
      select: 'nutritionist_id',
      patient_id: `eq.${patientId}`,
    });
    const conversationResponse = await fetch(
      `${supabaseUrl}/rest/v1/conversations?${conversationQuery.toString()}`,
      {
        method: 'GET',
        headers: createSupabaseHeaders(),
      }
    );

    if (conversationResponse.ok) {
      const conversations = (await conversationResponse.json()) as Array<{
        nutritionist_id: string;
      }>;
      conversations.forEach((item) => ids.add(item.nutritionist_id));
    }

    return { nutritionistIds: ids };
  } catch (error) {
    return {
      nutritionistIds: new Set(),
      error: error instanceof Error ? error.message : 'fetch failed',
    };
  }
};

const canPatientAndNutritionistWorkTogether = async (
  patientId: string,
  nutritionistId: string
): Promise<{ allowed: boolean; error?: string }> => {
  const matchResult = await fetchMatchedNutritionistIdsForPatient(patientId);
  if (matchResult.error) {
    return { allowed: false, error: matchResult.error };
  }
  return { allowed: matchResult.nutritionistIds.has(nutritionistId) };
};

const generatePlanWithOpenAI = async (params: {
  nutritionistName: string;
  patient: DbUserRow;
  record: DbClinicalRecord | null;
  extraInstructions: string | null;
}): Promise<{ title: string; content: string; model: string; prompt: string } | null> => {
  if (!openAIApiKey) {
    return null;
  }

  const { nutritionistName, patient, record, extraInstructions } = params;
  const prompt = [
    'Genera un plan nutricional profesional en español para un paciente.',
    'Debe ser claro, accionable, con estructura semanal, ejemplos de comidas y seguimiento.',
    'No des diagnósticos médicos ni reemplaces indicaciones médicas.',
    '',
    `Nutricionista: ${nutritionistName}`,
    `Paciente: ${patient.name}`,
    `Edad: ${patient.age || 'No especificada'}`,
    `Género: ${patient.gender || 'No especificado'}`,
    `Objetivo: ${patient.search_goal || record?.objectives || 'No especificado'}`,
    `Preferencias alimentarias: ${patient.dietary_preferences || 'No especificadas'}`,
    `Enfermedades/condiciones: ${patient.diseases || record?.diagnosis || 'No especificadas'}`,
    `Alergias: ${record?.allergies || 'No especificadas'}`,
    `Notas clínicas: ${record?.notes || 'No especificadas'}`,
    extraInstructions ? `Instrucciones extra del nutricionista: ${extraInstructions}` : '',
    '',
    'Entrega:',
    '1) Título del plan',
    '2) Resumen del enfoque',
    '3) Estructura diaria/semanal',
    '4) Lista de recomendaciones prácticas',
    '5) Métricas de seguimiento',
  ]
    .filter(Boolean)
    .join('\n');

  try {
    const response = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${openAIApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: openAIModel,
        input: prompt,
        max_output_tokens: 1200,
      }),
    });

    const data = (await response.json().catch(() => null)) as
      | {
          output_text?: string;
          output?: Array<{ content?: Array<{ text?: string }> }>;
          error?: { message?: string };
        }
      | null;
    if (!response.ok || !data) {
      return null;
    }

    const outputText =
      (typeof data.output_text === 'string' && data.output_text) ||
      data.output?.flatMap((item) => item.content || []).map((part) => part.text || '').join('\n') ||
      '';
    if (!outputText.trim()) {
      return null;
    }

    return {
      title: `Plan nutricional personalizado - ${patient.name}`,
      content: outputText.trim(),
      model: openAIModel,
      prompt,
    };
  } catch (error) {
    return null;
  }
};

const scheduleAppointmentReminder = async (
  patientId: string,
  appointmentId: string,
  appointmentStartIso: string
): Promise<void> => {
  const reminderAt = new Date(new Date(appointmentStartIso).getTime() - 24 * 60 * 60 * 1000);

  await fetch(`${supabaseUrl}/rest/v1/notifications?appointment_id=eq.${appointmentId}&type=eq.appointment_reminder`, {
    method: 'DELETE',
    headers: createSupabaseHeaders(),
  });

  await fetch(`${supabaseUrl}/rest/v1/notifications`, {
    method: 'POST',
    headers: createSupabaseHeaders(),
    body: JSON.stringify({
      user_id: patientId,
      appointment_id: appointmentId,
      type: 'appointment_reminder',
      title: 'Recordatorio de turno',
      message: 'Tu turno con nutricionista es en 24 horas.',
      scheduled_for: reminderAt.toISOString(),
      is_read: false,
    }),
  });
};

const isDevRequestAuthorized = (req: express.Request): boolean => {
  if (!isDevelopment) {
    return false;
  }
  if (!devSeedToken) {
    return false;
  }
  return req.header('x-dev-token') === devSeedToken;
};

// Configurar CORS para Expo
app.use(
  cors({
    origin: [
      'http://localhost:8081', // Expo web
      'http://localhost:19006', // Expo web alternative
      'exp://localhost:19000', // Expo Go
    ],
    credentials: true,
  })
);

app.use(express.json());

// Ruta de prueba
app.get('/', (req, res) => {
  res.json({
    message: 'API de Nutricion funcionando 🚀',
    version: '1.0.0',
  });
});

app.post('/auth/register', async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }

  const body = req.body as Record<string, unknown>;
  const name = normalizeOptionalString(body.name);
  const email = normalizeOptionalString(body.email)?.toLowerCase();
  const password = normalizeOptionalString(body.password);
  const userTypeRaw = normalizeOptionalString(body.userType)?.toLowerCase();

  if (!name || !email || !password || !userTypeRaw) {
    return res.status(400).json({
      message: 'name, email, password y userType son obligatorios',
    });
  }

  if (userTypeRaw !== 'patient' && userTypeRaw !== 'nutritionist') {
    return res.status(400).json({
      message: 'userType debe ser patient o nutritionist',
    });
  }
  const userType: UserType = userTypeRaw;

  const baseResult = buildBaseProfilePayload(body);
  if ('error' in baseResult) {
    return res.status(400).json({ message: baseResult.error });
  }

  const roleResult =
    userType === 'patient'
      ? { payload: buildPatientPayload(body) }
      : buildNutritionistPayload(body);

  if ('error' in roleResult) {
    return res.status(400).json({ message: roleResult.error });
  }

  const requiredError = validateRequiredProfileFields(
    userType,
    baseResult.payload,
    roleResult.payload
  );
  if (requiredError) {
    return res.status(400).json({ message: requiredError });
  }

  let geoData = {
    latitude: baseResult.payload.latitude,
    longitude: baseResult.payload.longitude,
    warning: null as string | null,
  };
  if (
    (geoData.latitude === null || geoData.longitude === null) &&
    baseResult.payload.address
  ) {
    const geocoded = await geocodeAddress(baseResult.payload.address);
    geoData = {
      latitude: geocoded.latitude,
      longitude: geocoded.longitude,
      warning: geocoded.error || null,
    };
  }

  const userToInsert = {
    name,
    email,
    password_hash: crypto.createHash('sha256').update(password).digest('hex'),
    user_type: userType,
    ...baseResult.payload,
    ...roleResult.payload,
    photo_url:
      normalizeOptionalString(body.photoUrl) ||
      (userType === 'nutritionist' ? DEFAULT_NUTRITIONIST_PHOTO_URL : DEFAULT_PATIENT_PHOTO_URL),
    latitude: geoData.latitude,
    longitude: geoData.longitude,
  };

  try {
    const response = await fetch(`${supabaseUrl}/rest/v1/app_users`, {
      method: 'POST',
      headers: createSupabaseHeaders(),
      body: JSON.stringify(userToInsert),
    });

    if (!response.ok) {
      const errorPayload = (await response.json().catch(() => null)) as
        | SupabaseErrorPayload
        | null;

      if (response.status === 409 || errorPayload?.code === '23505') {
        return res.status(409).json({
          message: 'Ya existe una cuenta con ese correo',
        });
      }

      return res.status(500).json({
        message: 'No se pudo guardar el usuario en Supabase',
        supabaseError: errorPayload?.message || 'Unknown error',
      });
    }

    const insertedRows = (await response.json()) as DbUserRow[];
    const insertedUser = insertedRows[0];

    if (!insertedUser) {
      return res.status(500).json({
        message: 'Supabase no devolvio el usuario creado',
      });
    }

    return res.status(201).json({
      message: 'Cuenta creada exitosamente',
      user: mapDbUserToUser(insertedUser),
      geocodingWarning: geoData.warning,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'fetch failed';
    return res.status(500).json({
      message: 'Error de red conectando con Supabase',
      supabaseError: errorMessage,
    });
  }
});

app.post('/auth/login', async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }

  const body = req.body as Record<string, unknown>;
  const email = normalizeOptionalString(body.email)?.toLowerCase();
  const password = normalizeOptionalString(body.password);

  if (!email || !password) {
    return res.status(400).json({
      message: 'email y password son obligatorios',
    });
  }

  const passwordHash = crypto.createHash('sha256').update(password).digest('hex');

  try {
    const selectQuery = new URLSearchParams({
      select: selectColumns,
      email: `eq.${email}`,
      limit: '1',
    });

    const response = await fetch(
      `${supabaseUrl}/rest/v1/app_users?${selectQuery.toString()}`,
      {
        method: 'GET',
        headers: createSupabaseHeaders(),
      }
    );

    if (!response.ok) {
      const errorPayload = (await response.json().catch(() => null)) as
        | SupabaseErrorPayload
        | null;

      return res.status(500).json({
        message: 'No se pudo validar el usuario en Supabase',
        supabaseError: errorPayload?.message || 'Unknown error',
      });
    }

    const rows = (await response.json()) as DbUserRow[];
    const dbUser = rows[0];

    if (!dbUser || dbUser.password_hash !== passwordHash) {
      return res.status(401).json({
        message: 'Credenciales invalidas',
      });
    }

    return res.status(200).json({
      message: 'Login exitoso',
      user: mapDbUserToUser(dbUser),
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'fetch failed';
    return res.status(500).json({
      message: 'Error de red conectando con Supabase',
      supabaseError: errorMessage,
    });
  }
});

app.get('/users/:id', async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }

  const { id } = req.params;
  if (!id) {
    return res.status(400).json({ message: 'id es obligatorio' });
  }

  const result = await fetchUserById(id);
  if (result.error) {
    return res.status(500).json({
      message: 'No se pudo obtener el usuario en Supabase',
      supabaseError: result.error,
    });
  }

  if (!result.user) {
    return res.status(404).json({ message: 'Usuario no encontrado' });
  }

  return res.status(200).json({
    message: 'Usuario encontrado',
    user: mapDbUserToUser(result.user),
  });
});

app.post('/users/:id/photo/upload', async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }

  const { id } = req.params;
  const body = req.body as Record<string, unknown>;
  const userId = normalizeOptionalString(body.userId);
  const base64 = normalizeOptionalString(body.base64);
  const mimeType = normalizeOptionalString(body.mimeType) || 'image/jpeg';

  if (!id || !userId || !base64) {
    return res.status(400).json({ message: 'id, userId y base64 son obligatorios' });
  }
  if (id !== userId) {
    return res.status(403).json({ message: 'No tienes permiso para actualizar esta foto' });
  }

  const userResult = await fetchUserById(id);
  if (userResult.error) {
    return res.status(500).json({
      message: 'No se pudo obtener el usuario',
      supabaseError: userResult.error,
    });
  }
  if (!userResult.user) {
    return res.status(404).json({ message: 'Usuario no encontrado' });
  }

  const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowedMimeTypes.includes(mimeType)) {
    return res.status(400).json({ message: 'mimeType no soportado (jpeg/png/webp)' });
  }

  let imageBuffer: Buffer;
  try {
    imageBuffer = Buffer.from(base64, 'base64');
  } catch (error) {
    return res.status(400).json({ message: 'base64 invalido' });
  }

  if (!imageBuffer || imageBuffer.length === 0) {
    return res.status(400).json({ message: 'Imagen vacía' });
  }
  if (imageBuffer.length > 5 * 1024 * 1024) {
    return res.status(400).json({ message: 'La imagen no puede superar 5MB' });
  }

  const extensionMap: Record<string, string> = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
  };
  const extension = extensionMap[mimeType] || 'jpg';
  const objectPath = `${id}/${Date.now()}.${extension}`;

  try {
    const uploadResponse = await fetch(
      `${supabaseUrl}/storage/v1/object/${PROFILE_IMAGES_BUCKET}/${objectPath}`,
      {
        method: 'POST',
        headers: {
          apikey: supabaseServiceRoleKey as string,
          Authorization: `Bearer ${supabaseServiceRoleKey as string}`,
          'Content-Type': mimeType,
          'x-upsert': 'true',
        },
        body: imageBuffer,
      }
    );

    if (!uploadResponse.ok) {
      const uploadError = (await uploadResponse.text().catch(() => 'Unknown error')) || 'Unknown error';
      return res.status(500).json({
        message: 'No se pudo subir imagen a storage',
        supabaseError: uploadError,
      });
    }

    const publicPhotoUrl = `${supabaseUrl}/storage/v1/object/public/${PROFILE_IMAGES_BUCKET}/${objectPath}`;

    const updateResponse = await fetch(`${supabaseUrl}/rest/v1/app_users?id=eq.${id}`, {
      method: 'PATCH',
      headers: createSupabaseHeaders(),
      body: JSON.stringify({ photo_url: publicPhotoUrl }),
    });

    if (!updateResponse.ok) {
      const errorPayload = (await updateResponse.json().catch(() => null)) as
        | SupabaseErrorPayload
        | null;
      return res.status(500).json({
        message: 'Se subió la imagen pero no se pudo actualizar el usuario',
        supabaseError: errorPayload?.message || 'Unknown error',
      });
    }

    const rows = (await updateResponse.json()) as DbUserRow[];
    return res.status(200).json({
      message: 'Foto actualizada',
      photoUrl: publicPhotoUrl,
      user: rows[0] ? mapDbUserToUser(rows[0]) : null,
    });
  } catch (error) {
    return res.status(500).json({
      message: 'No se pudo subir imagen',
      supabaseError: error instanceof Error ? error.message : 'fetch failed',
    });
  }
});

app.put('/users/:id', async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }

  const { id } = req.params;
  if (!id) {
    return res.status(400).json({ message: 'id es obligatorio' });
  }

  const existingResult = await fetchUserById(id);
  if (existingResult.error) {
    return res.status(500).json({
      message: 'No se pudo obtener el usuario en Supabase',
      supabaseError: existingResult.error,
    });
  }

  if (!existingResult.user) {
    return res.status(404).json({ message: 'Usuario no encontrado' });
  }

  const existingUser = existingResult.user;
  const body = req.body as Record<string, unknown>;

  const updatePayload: Record<string, string | number | boolean | string[] | null> = {};

  const name = normalizeOptionalString(body.name);
  if (name !== null) {
    updatePayload.name = name;
  }

  const email = normalizeOptionalString(body.email);
  if (email !== null) {
    updatePayload.email = email.toLowerCase();
  }

  if (body.age !== undefined) {
    const age = parseOptionalNumber(body.age);
    if (age === 'invalid') {
      return res.status(400).json({ message: 'age debe ser un numero valido' });
    }
    updatePayload.age = age;
  }

  if (body.gender !== undefined) {
    const gender = parseEnumValue(body.gender, GENDER_OPTIONS);
    if (gender === 'invalid') {
      return res.status(400).json({
        message:
          'gender invalido. Valores permitidos: Femenino, Masculino, No binario, Prefiero no decir',
      });
    }
    updatePayload.gender = gender;
  }

  if (body.address !== undefined) {
    updatePayload.address = normalizeOptionalString(body.address);
  }
  if (body.photoUrl !== undefined) {
    updatePayload.photo_url = normalizeOptionalString(body.photoUrl);
  }

  if (body.latitude !== undefined) {
    const latitude = parseOptionalCoordinate(body.latitude);
    if (latitude === 'invalid') {
      return res.status(400).json({ message: 'latitude debe ser un numero valido' });
    }
    updatePayload.latitude = latitude;
  }

  if (body.longitude !== undefined) {
    const longitude = parseOptionalCoordinate(body.longitude);
    if (longitude === 'invalid') {
      return res.status(400).json({ message: 'longitude debe ser un numero valido' });
    }
    updatePayload.longitude = longitude;
  }

  const password = normalizeOptionalString(body.password);
  if (password !== null) {
    updatePayload.password_hash = crypto
      .createHash('sha256')
      .update(password)
      .digest('hex');
  }

  if (existingUser.user_type === 'patient') {
    if (body.phone !== undefined) {
      updatePayload.phone = normalizeOptionalString(body.phone);
    }
    if (body.patientInsurance !== undefined) {
      const patientInsurance = parseEnumValue(
        body.patientInsurance,
        SUPPORTED_INSURANCE_OPTIONS
      );
      if (patientInsurance === 'invalid') {
        return res.status(400).json({
          message: 'patientInsurance contiene opciones no permitidas',
        });
      }
      updatePayload.patient_insurance = patientInsurance;
    }
    if (body.dietaryPreferences !== undefined) {
      const dietaryPreferences = parseEnumArray(
        body.dietaryPreferences,
        DIETARY_PREFERENCE_OPTIONS
      );
      if (dietaryPreferences === 'invalid') {
        return res.status(400).json({
          message: 'dietaryPreferences contiene opciones no permitidas',
        });
      }
      updatePayload.dietary_preferences = dietaryPreferences
        ? dietaryPreferences.join(', ')
        : null;
    }
    if (body.diseases !== undefined) {
      updatePayload.diseases = normalizeOptionalString(body.diseases);
    }
    if (body.searchGoal !== undefined) {
      const searchGoal = parseEnumValue(body.searchGoal, SPECIALTY_OPTIONS);
      if (searchGoal === 'invalid') {
        return res.status(400).json({
          message: 'searchGoal invalido, debe ser una opción soportada',
        });
      }
      updatePayload.search_goal = searchGoal;
    }
  }

  if (existingUser.user_type === 'nutritionist') {
    if (body.degree !== undefined) {
      updatePayload.degree = normalizeOptionalString(body.degree);
    }
    if (body.specialty !== undefined) {
      const specialty = parseEnumValue(body.specialty, SPECIALTY_OPTIONS);
      if (specialty === 'invalid') {
        return res.status(400).json({
          message: 'specialty invalida, debe ser una opción soportada',
        });
      }
      updatePayload.specialty = specialty;
    }
    if (body.servicesOffered !== undefined) {
      const servicesOffered = parseEnumArray(body.servicesOffered, NUTRITIONIST_SERVICE_OPTIONS);
      if (servicesOffered === 'invalid') {
        return res.status(400).json({
          message: 'servicesOffered invalido, debe ser una opción soportada',
        });
      }
      updatePayload.services_offered = servicesOffered;
    }
    if (body.insuranceOptions !== undefined) {
      const insuranceOptions = parseInsuranceOptions(body.insuranceOptions);
      if (insuranceOptions === 'invalid') {
        return res.status(400).json({
          message:
            'insuranceOptions debe ser una lista válida (OSDE, Swiss Medical, Medife, Galeno, Sancor Salud, Solo particular)',
        });
      }
      updatePayload.insurance_options = insuranceOptions;
      updatePayload.accepts_insurance = Boolean(
        insuranceOptions && insuranceOptions.some((item) => item !== SOLO_PARTICULAR)
      );
    }
    if (body.consultationPrice !== undefined) {
      const consultationPrice = parseOptionalNumber(body.consultationPrice);
      if (consultationPrice === 'invalid') {
        return res.status(400).json({
          message: 'consultationPrice debe ser un numero valido',
        });
      }
      updatePayload.consultation_price = consultationPrice;
    }
  }

  if (Object.keys(updatePayload).length === 0) {
    return res.status(400).json({
      message: 'Debes enviar al menos un campo para actualizar',
    });
  }

  if (
    body.address !== undefined &&
    body.latitude === undefined &&
    body.longitude === undefined
  ) {
    const address = normalizeOptionalString(body.address);
    const geocoded = await geocodeAddress(address);
    updatePayload.latitude = geocoded.latitude;
    updatePayload.longitude = geocoded.longitude;
  }

  try {
    const response = await fetch(`${supabaseUrl}/rest/v1/app_users?id=eq.${id}`, {
      method: 'PATCH',
      headers: createSupabaseHeaders(),
      body: JSON.stringify(updatePayload),
    });

    if (!response.ok) {
      const errorPayload = (await response.json().catch(() => null)) as
        | SupabaseErrorPayload
        | null;

      if (response.status === 409 || errorPayload?.code === '23505') {
        return res.status(409).json({
          message: 'Ya existe una cuenta con ese correo',
        });
      }

      return res.status(500).json({
        message: 'No se pudo actualizar el usuario en Supabase',
        supabaseError: errorPayload?.message || 'Unknown error',
      });
    }

    const updatedRows = (await response.json()) as DbUserRow[];
    const updatedUser = updatedRows[0];

    if (!updatedUser) {
      return res.status(404).json({ message: 'Usuario no encontrado' });
    }

    return res.status(200).json({
      message: 'Usuario actualizado',
      user: mapDbUserToUser(updatedUser),
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'fetch failed';
    return res.status(500).json({
      message: 'Error de red conectando con Supabase',
      supabaseError: errorMessage,
    });
  }
});

app.get('/nutritionists/search', async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }

  const location =
    typeof req.query.location === 'string' ? req.query.location.trim() : undefined;
  const specialty =
    typeof req.query.specialty === 'string' ? req.query.specialty.trim() : undefined;
  const maxPrice =
    typeof req.query.maxPrice === 'string' ? Number(req.query.maxPrice) : undefined;
  const acceptsInsurance =
    typeof req.query.receivesInsurance === 'string'
      ? req.query.receivesInsurance.trim().toLowerCase()
      : undefined;
  const insuranceProvider =
    typeof req.query.insuranceProvider === 'string'
      ? req.query.insuranceProvider.trim()
      : undefined;
  const patientId =
    typeof req.query.patientId === 'string' ? req.query.patientId.trim() : undefined;

  try {
    const query = new URLSearchParams({
      select: selectColumns,
      user_type: 'eq.nutritionist',
      order: 'consultation_price.asc',
    });

    if (location) {
      query.set('address', `ilike.*${location}*`);
    }
    if (specialty) {
      query.set('specialty', `ilike.*${specialty}*`);
    }
    if (typeof maxPrice === 'number' && Number.isFinite(maxPrice)) {
      query.set('consultation_price', `lte.${maxPrice}`);
    }
    if (acceptsInsurance === 'true' || acceptsInsurance === 'false') {
      query.set('accepts_insurance', `eq.${acceptsInsurance}`);
    }

    const response = await fetch(
      `${supabaseUrl}/rest/v1/app_users?${query.toString()}`,
      {
        method: 'GET',
        headers: createSupabaseHeaders(),
      }
    );

    if (!response.ok) {
      const errorPayload = (await response.json().catch(() => null)) as
        | SupabaseErrorPayload
        | null;
      return res.status(500).json({
        message: 'No se pudo buscar nutricionistas',
        supabaseError: errorPayload?.message || 'Unknown error',
      });
    }

    const rows = (await response.json()) as DbUserRow[];
    let nutritionists = rows.map(mapDbUserToUser);

    if (patientId) {
      const patientResult = await fetchUserById(patientId);
      if (!patientResult.user || patientResult.user.user_type !== 'patient') {
        return res.status(404).json({ message: 'Paciente no encontrado' });
      }

      const matchResult = await fetchMatchedNutritionistIdsForPatient(patientId);
      if (matchResult.error) {
        return res.status(500).json({
          message: 'No se pudo validar matches del paciente',
          supabaseError: matchResult.error,
        });
      }

      const dbNutritionistsById = new Map(rows.map((item) => [item.id, item]));
      nutritionists = nutritionists.map((item) => {
        const dbNutritionist = dbNutritionistsById.get(item.id);
        const compatibility = dbNutritionist
          ? getCompatibilityForPair(patientResult.user as DbUserRow, dbNutritionist)
          : null;
        return {
          ...item,
          isMatched: matchResult.nutritionistIds.has(item.id),
          compatibilityScore: compatibility?.compatibility ?? null,
          compatibilityFactors: compatibility?.factors ?? null,
          distanceKm: compatibility?.distanceKm ?? null,
        };
      });
    }
    if (
      insuranceProvider &&
      SUPPORTED_INSURANCE_OPTIONS.includes(
        insuranceProvider as (typeof SUPPORTED_INSURANCE_OPTIONS)[number]
      )
    ) {
      nutritionists = nutritionists.filter((item) =>
        Array.isArray(item.insuranceOptions)
          ? item.insuranceOptions.includes(insuranceProvider)
          : false
      );
    }

    return res.status(200).json({
      message: 'Busqueda completada',
      nutritionists,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'fetch failed';
    return res.status(500).json({
      message: 'Error de red conectando con Supabase',
      supabaseError: errorMessage,
    });
  }
});

app.get('/nutritionists/recommendations/:patientId', async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }

  const { patientId } = req.params;
  if (!patientId) {
    return res.status(400).json({ message: 'patientId es obligatorio' });
  }

  const patientResult = await fetchUserById(patientId);
  if (!patientResult.user || patientResult.user.user_type !== 'patient') {
    return res.status(404).json({ message: 'Paciente no encontrado' });
  }

  try {
    const query = new URLSearchParams({
      select: selectColumns,
      user_type: 'eq.nutritionist',
    });

    const response = await fetch(`${supabaseUrl}/rest/v1/app_users?${query.toString()}`, {
      method: 'GET',
      headers: createSupabaseHeaders(),
    });

    if (!response.ok) {
      const errorPayload = (await response.json().catch(() => null)) as
        | SupabaseErrorPayload
        | null;
      return res.status(500).json({
        message: 'No se pudo obtener recomendaciones',
        supabaseError: errorPayload?.message || 'Unknown error',
      });
    }

    const nutritionists = (await response.json()) as DbUserRow[];
    const matchResult = await fetchMatchedNutritionistIdsForPatient(patientId);
    if (matchResult.error) {
      return res.status(500).json({
        message: 'No se pudo validar matches del paciente',
        supabaseError: matchResult.error,
      });
    }

    const ranked = nutritionists
      .map((nutritionist) => {
        const compatibility = getCompatibilityForPair(patientResult.user as DbUserRow, nutritionist);
        return {
          nutritionist: {
            ...mapDbUserToUser(nutritionist),
            isMatched: matchResult.nutritionistIds.has(nutritionist.id),
          },
          compatibilityScore: compatibility.compatibility,
          distanceKm: compatibility.distanceKm,
          compatibilityFactors: compatibility.factors,
        };
      })
      .sort((a, b) => b.compatibilityScore - a.compatibilityScore);

    return res.status(200).json({
      message: 'Recomendaciones obtenidas',
      recommendations: ranked,
      bestMatch: ranked[0] || null,
    });
  } catch (error) {
    return res.status(500).json({
      message: 'No se pudo obtener recomendaciones',
      supabaseError: error instanceof Error ? error.message : 'fetch failed',
    });
  }
});

app.post('/matches/invite', async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }

  const body = req.body as Record<string, unknown>;
  const patientId = normalizeOptionalString(body.patientId);
  const nutritionistId = normalizeOptionalString(body.nutritionistId);

  if (!patientId || !nutritionistId) {
    return res.status(400).json({ message: 'patientId y nutritionistId son obligatorios' });
  }

  const patientResult = await fetchUserById(patientId);
  const nutritionistResult = await fetchUserById(nutritionistId);

  if (!patientResult.user || !nutritionistResult.user) {
    return res.status(404).json({ message: 'Paciente o nutricionista no encontrado' });
  }

  if (
    patientResult.user.user_type !== 'patient' ||
    nutritionistResult.user.user_type !== 'nutritionist'
  ) {
    return res.status(400).json({ message: 'Tipos de usuario inválidos para invitación' });
  }

  try {
    const pendingQuery = new URLSearchParams({
      select: 'id',
      patient_id: `eq.${patientId}`,
      nutritionist_id: `eq.${nutritionistId}`,
      status: 'eq.pending',
      limit: '1',
    });

    const existingResponse = await fetch(
      `${supabaseUrl}/rest/v1/match_invitations?${pendingQuery.toString()}`,
      {
        method: 'GET',
        headers: createSupabaseHeaders(),
      }
    );

    if (existingResponse.ok) {
      const rows = (await existingResponse.json()) as Array<{ id: string }>;
      if (rows.length > 0) {
        return res.status(409).json({ message: 'Ya existe una invitación pendiente' });
      }
    }

    const createResponse = await fetch(`${supabaseUrl}/rest/v1/match_invitations`, {
      method: 'POST',
      headers: createSupabaseHeaders(),
      body: JSON.stringify({
        patient_id: patientId,
        nutritionist_id: nutritionistId,
        status: 'pending',
      }),
    });

    if (!createResponse.ok) {
      const errorPayload = (await createResponse.json().catch(() => null)) as
        | SupabaseErrorPayload
        | null;
      return res.status(500).json({
        message: 'No se pudo crear la invitación',
        supabaseError: errorPayload?.message || 'Unknown error',
      });
    }

    const invitationRows = (await createResponse.json()) as DbMatchInvitation[];
    return res.status(201).json({
      message: 'Invitación enviada',
      invitation: invitationRows[0],
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'fetch failed';
    return res.status(500).json({
      message: 'Error de red conectando con Supabase',
      supabaseError: errorMessage,
    });
  }
});

app.get('/matches/received/:nutritionistId', async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }

  const { nutritionistId } = req.params;
  if (!nutritionistId) {
    return res.status(400).json({ message: 'nutritionistId es obligatorio' });
  }

  try {
    const query = new URLSearchParams({
      select: 'id,patient_id,nutritionist_id,status,created_at,responded_at',
      nutritionist_id: `eq.${nutritionistId}`,
      status: 'eq.pending',
      order: 'created_at.desc',
    });

    const response = await fetch(
      `${supabaseUrl}/rest/v1/match_invitations?${query.toString()}`,
      {
        method: 'GET',
        headers: createSupabaseHeaders(),
      }
    );

    if (!response.ok) {
      const errorPayload = (await response.json().catch(() => null)) as
        | SupabaseErrorPayload
        | null;
      return res.status(500).json({
        message: 'No se pudo obtener invitaciones',
        supabaseError: errorPayload?.message || 'Unknown error',
      });
    }

    const invitations = (await response.json()) as DbMatchInvitation[];
    const patientIds = Array.from(new Set(invitations.map((item) => item.patient_id)));
    const usersResult = await fetchUsersByIds(patientIds);
    if (usersResult.error) {
      return res.status(500).json({
        message: 'No se pudieron obtener los datos de pacientes',
        supabaseError: usersResult.error,
      });
    }

    const patientMap = new Map(
      usersResult.users.map((u) => [u.id, mapDbUserToUser(u)])
    );

    return res.status(200).json({
      message: 'Invitaciones obtenidas',
      invitations: invitations.map((invitation) => ({
        ...invitation,
        patient: patientMap.get(invitation.patient_id) || null,
      })),
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'fetch failed';
    return res.status(500).json({
      message: 'Error de red conectando con Supabase',
      supabaseError: errorMessage,
    });
  }
});

app.post('/matches/:invitationId/respond', async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }

  const { invitationId } = req.params;
  const body = req.body as Record<string, unknown>;
  const nutritionistId = normalizeOptionalString(body.nutritionistId);
  const action = normalizeOptionalString(body.action);

  if (!invitationId || !nutritionistId || !action) {
    return res
      .status(400)
      .json({ message: 'invitationId, nutritionistId y action son obligatorios' });
  }
  if (action !== 'accept' && action !== 'reject') {
    return res.status(400).json({ message: "action debe ser 'accept' o 'reject'" });
  }

  try {
    const findQuery = new URLSearchParams({
      select: 'id,patient_id,nutritionist_id,status,created_at,responded_at',
      id: `eq.${invitationId}`,
      nutritionist_id: `eq.${nutritionistId}`,
      limit: '1',
    });

    const findResponse = await fetch(
      `${supabaseUrl}/rest/v1/match_invitations?${findQuery.toString()}`,
      {
        method: 'GET',
        headers: createSupabaseHeaders(),
      }
    );

    if (!findResponse.ok) {
      const errorPayload = (await findResponse.json().catch(() => null)) as
        | SupabaseErrorPayload
        | null;
      return res.status(500).json({
        message: 'No se pudo obtener la invitación',
        supabaseError: errorPayload?.message || 'Unknown error',
      });
    }

    const invitations = (await findResponse.json()) as DbMatchInvitation[];
    const invitation = invitations[0];
    if (!invitation) {
      return res.status(404).json({ message: 'Invitación no encontrada' });
    }
    if (invitation.status !== 'pending') {
      return res.status(400).json({ message: 'La invitación ya fue respondida' });
    }

    const newStatus = action === 'accept' ? 'accepted' : 'rejected';
    const updateResponse = await fetch(
      `${supabaseUrl}/rest/v1/match_invitations?id=eq.${invitationId}`,
      {
        method: 'PATCH',
        headers: createSupabaseHeaders(),
        body: JSON.stringify({
          status: newStatus,
          responded_at: new Date().toISOString(),
        }),
      }
    );

    if (!updateResponse.ok) {
      const errorPayload = (await updateResponse.json().catch(() => null)) as
        | SupabaseErrorPayload
        | null;
      return res.status(500).json({
        message: 'No se pudo actualizar la invitación',
        supabaseError: errorPayload?.message || 'Unknown error',
      });
    }

    let conversation: DbConversation | null = null;
    if (newStatus === 'accepted') {
      const convoQuery = new URLSearchParams({
        select: 'id,patient_id,nutritionist_id,created_at',
        patient_id: `eq.${invitation.patient_id}`,
        nutritionist_id: `eq.${invitation.nutritionist_id}`,
        limit: '1',
      });

      const convoCheckResponse = await fetch(
        `${supabaseUrl}/rest/v1/conversations?${convoQuery.toString()}`,
        {
          method: 'GET',
          headers: createSupabaseHeaders(),
        }
      );

      if (convoCheckResponse.ok) {
        const existing = (await convoCheckResponse.json()) as DbConversation[];
        conversation = existing[0] || null;
      }

      if (!conversation) {
        const createConvoResponse = await fetch(`${supabaseUrl}/rest/v1/conversations`, {
          method: 'POST',
          headers: createSupabaseHeaders(),
          body: JSON.stringify({
            patient_id: invitation.patient_id,
            nutritionist_id: invitation.nutritionist_id,
          }),
        });

        if (!createConvoResponse.ok) {
          const errorPayload = (await createConvoResponse.json().catch(() => null)) as
            | SupabaseErrorPayload
            | null;
          return res.status(500).json({
            message: 'Invitación aceptada, pero no se pudo crear conversación',
            supabaseError: errorPayload?.message || 'Unknown error',
          });
        }

        const created = (await createConvoResponse.json()) as DbConversation[];
        conversation = created[0] || null;
      }
    }

    return res.status(200).json({
      message: newStatus === 'accepted' ? 'Invitación aceptada' : 'Invitación rechazada',
      status: newStatus,
      conversation,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'fetch failed';
    return res.status(500).json({
      message: 'Error de red conectando con Supabase',
      supabaseError: errorMessage,
    });
  }
});

app.get('/conversations/:userId', async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }

  const { userId } = req.params;
  if (!userId) {
    return res.status(400).json({ message: 'userId es obligatorio' });
  }

  try {
    const query = new URLSearchParams({
      select: 'id,patient_id,nutritionist_id,created_at',
      or: `(patient_id.eq.${userId},nutritionist_id.eq.${userId})`,
      order: 'created_at.desc',
    });

    const response = await fetch(
      `${supabaseUrl}/rest/v1/conversations?${query.toString()}`,
      {
        method: 'GET',
        headers: createSupabaseHeaders(),
      }
    );

    if (!response.ok) {
      const errorPayload = (await response.json().catch(() => null)) as
        | SupabaseErrorPayload
        | null;
      return res.status(500).json({
        message: 'No se pudieron obtener las conversaciones',
        supabaseError: errorPayload?.message || 'Unknown error',
      });
    }

    const conversations = (await response.json()) as DbConversation[];
    const peerIds = Array.from(
      new Set(
        conversations.map((item) =>
          item.patient_id === userId ? item.nutritionist_id : item.patient_id
        )
      )
    );

    const usersResult = await fetchUsersByIds(peerIds);
    if (usersResult.error) {
      return res.status(500).json({
        message: 'No se pudieron obtener los participantes de conversaciones',
        supabaseError: usersResult.error,
      });
    }

    const peerMap = new Map(usersResult.users.map((u) => [u.id, mapDbUserToUser(u)]));

    return res.status(200).json({
      message: 'Conversaciones obtenidas',
      conversations: conversations.map((conversation) => {
        const peerId =
          conversation.patient_id === userId
            ? conversation.nutritionist_id
            : conversation.patient_id;
        return {
          ...conversation,
          peer: peerMap.get(peerId) || null,
        };
      }),
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'fetch failed';
    return res.status(500).json({
      message: 'Error de red conectando con Supabase',
      supabaseError: errorMessage,
    });
  }
});

app.get('/patients/:patientId/nutritionists', async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }

  const { patientId } = req.params;
  if (!patientId) {
    return res.status(400).json({ message: 'patientId es obligatorio' });
  }

  const patientResult = await fetchUserById(patientId);
  if (!patientResult.user || patientResult.user.user_type !== 'patient') {
    return res.status(404).json({ message: 'Paciente no encontrado' });
  }

  const matchResult = await fetchMatchedNutritionistIdsForPatient(patientId);
  if (matchResult.error) {
    return res.status(500).json({
      message: 'No se pudieron obtener nutricionistas del paciente',
      supabaseError: matchResult.error,
    });
  }

  const nutritionistIds = Array.from(matchResult.nutritionistIds);
  if (nutritionistIds.length === 0) {
    return res.status(200).json({
      message: 'Nutricionistas obtenidos',
      nutritionists: [],
    });
  }

  const usersResult = await fetchUsersByIds(nutritionistIds);
  if (usersResult.error) {
    return res.status(500).json({
      message: 'No se pudieron obtener nutricionistas',
      supabaseError: usersResult.error,
    });
  }

  try {
    const idsClause = `(${nutritionistIds.join(',')})`;

    const conversationQuery = new URLSearchParams({
      select: 'id,patient_id,nutritionist_id,created_at',
      patient_id: `eq.${patientId}`,
      nutritionist_id: `in.${idsClause}`,
    });
    const conversationsResponse = await fetch(
      `${supabaseUrl}/rest/v1/conversations?${conversationQuery.toString()}`,
      {
        method: 'GET',
        headers: createSupabaseHeaders(),
      }
    );

    if (!conversationsResponse.ok) {
      const errorPayload = (await conversationsResponse.json().catch(() => null)) as
        | SupabaseErrorPayload
        | null;
      return res.status(500).json({
        message: 'No se pudieron obtener conversaciones de nutricionistas',
        supabaseError: errorPayload?.message || 'Unknown error',
      });
    }

    const conversations = (await conversationsResponse.json()) as DbConversation[];
    const conversationByNutritionist = new Map(
      conversations.map((conversation) => [conversation.nutritionist_id, conversation])
    );

    const appointmentQuery = new URLSearchParams({
      select:
        'id,patient_id,nutritionist_id,slot_id,start_time,end_time,status,cancelled_at,created_at,updated_at',
      patient_id: `eq.${patientId}`,
      nutritionist_id: `in.${idsClause}`,
      order: 'start_time.asc',
    });
    const appointmentsResponse = await fetch(
      `${supabaseUrl}/rest/v1/appointments?${appointmentQuery.toString()}`,
      {
        method: 'GET',
        headers: createSupabaseHeaders(),
      }
    );

    if (!appointmentsResponse.ok) {
      const errorPayload = (await appointmentsResponse.json().catch(() => null)) as
        | SupabaseErrorPayload
        | null;
      return res.status(500).json({
        message: 'No se pudieron obtener turnos de nutricionistas',
        supabaseError: errorPayload?.message || 'Unknown error',
      });
    }

    const appointments = (await appointmentsResponse.json()) as DbAppointment[];
    const appointmentsByNutritionist = new Map<string, DbAppointment[]>();
    appointments.forEach((appointment) => {
      const current = appointmentsByNutritionist.get(appointment.nutritionist_id) || [];
      current.push(appointment);
      appointmentsByNutritionist.set(appointment.nutritionist_id, current);
    });

    const nowTs = Date.now();
    return res.status(200).json({
      message: 'Nutricionistas obtenidos',
      nutritionists: usersResult.users
        .filter((item) => item.user_type === 'nutritionist')
        .map((item) => {
          const allAppointments = appointmentsByNutritionist.get(item.id) || [];
          const upcomingAppointments = allAppointments.filter(
            (appointment) =>
              appointment.status !== 'cancelled' &&
              new Date(appointment.start_time).getTime() >= nowTs
          );

          return {
            nutritionist: {
              ...mapDbUserToUser(item),
              isMatched: true,
            },
            conversation: conversationByNutritionist.get(item.id) || null,
            appointments: allAppointments,
            upcomingAppointments,
          };
        }),
    });
  } catch (error) {
    return res.status(500).json({
      message: 'No se pudieron obtener nutricionistas',
      supabaseError: error instanceof Error ? error.message : 'fetch failed',
    });
  }
});

app.get('/nutritionists/:nutritionistId/patients', async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }

  const { nutritionistId } = req.params;
  const queryText = normalizeOptionalString(
    typeof req.query.q === 'string' ? req.query.q : ''
  )?.toLowerCase();
  const genderFilter = normalizeOptionalString(
    typeof req.query.gender === 'string' ? req.query.gender : ''
  );
  const insuranceFilter = normalizeOptionalString(
    typeof req.query.patientInsurance === 'string' ? req.query.patientInsurance : ''
  );
  const goalFilter = normalizeOptionalString(
    typeof req.query.searchGoal === 'string' ? req.query.searchGoal : ''
  );
  const minAge = parseOptionalNumber(req.query.minAge);
  const maxAge = parseOptionalNumber(req.query.maxAge);

  if (minAge === 'invalid' || maxAge === 'invalid') {
    return res.status(400).json({ message: 'minAge/maxAge inválidos' });
  }
  if (minAge !== null && maxAge !== null && minAge > maxAge) {
    return res.status(400).json({ message: 'minAge no puede ser mayor a maxAge' });
  }
  if (!nutritionistId) {
    return res.status(400).json({ message: 'nutritionistId es obligatorio' });
  }

  const nutritionistResult = await fetchUserById(nutritionistId);
  if (!nutritionistResult.user || nutritionistResult.user.user_type !== 'nutritionist') {
    return res.status(404).json({ message: 'Nutricionista no encontrado' });
  }

  try {
    const matchesQuery = new URLSearchParams({
      select: 'patient_id',
      nutritionist_id: `eq.${nutritionistId}`,
      status: 'eq.accepted',
    });

    const matchesResponse = await fetch(
      `${supabaseUrl}/rest/v1/match_invitations?${matchesQuery.toString()}`,
      {
        method: 'GET',
        headers: createSupabaseHeaders(),
      }
    );
    if (!matchesResponse.ok) {
      return res.status(500).json({ message: 'No se pudieron obtener matches aceptados' });
    }

    const matches = (await matchesResponse.json()) as Array<{ patient_id: string }>;
    const patientIds = Array.from(new Set(matches.map((item) => item.patient_id)));
    const usersResult = await fetchUsersByIds(patientIds);
    if (usersResult.error) {
      return res.status(500).json({
        message: 'No se pudieron obtener pacientes',
        supabaseError: usersResult.error,
      });
    }

    const filteredPatients = usersResult.users
      .filter((item) => item.user_type === 'patient')
      .filter((item) => {
        if (queryText) {
          const haystack = `${item.name} ${item.email}`.toLowerCase();
          if (!haystack.includes(queryText)) return false;
        }
        if (genderFilter && item.gender !== genderFilter) return false;
        if (insuranceFilter && item.patient_insurance !== insuranceFilter) return false;
        if (goalFilter && item.search_goal !== goalFilter) return false;
        if (minAge !== null && (item.age === null || item.age < minAge)) return false;
        if (maxAge !== null && (item.age === null || item.age > maxAge)) return false;
        return true;
      })
      .map((item) => mapDbUserToUser(item));

    return res.status(200).json({
      message: 'Pacientes obtenidos',
      patients: filteredPatients,
    });
  } catch (error) {
    return res.status(500).json({
      message: 'No se pudieron obtener pacientes',
      supabaseError: error instanceof Error ? error.message : 'fetch failed',
    });
  }
});

app.get('/nutritionists/:nutritionistId/patients/:patientId/clinical-record', async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }

  const { nutritionistId, patientId } = req.params;
  if (!nutritionistId || !patientId) {
    return res.status(400).json({ message: 'nutritionistId y patientId son obligatorios' });
  }

  const allowedResult = await canPatientAndNutritionistWorkTogether(patientId, nutritionistId);
  if (allowedResult.error) {
    return res.status(500).json({
      message: 'No se pudo validar relación paciente/nutricionista',
      supabaseError: allowedResult.error,
    });
  }
  if (!allowedResult.allowed) {
    return res.status(403).json({ message: 'No hay match aceptado entre paciente y nutricionista' });
  }

  try {
    const query = new URLSearchParams({
      select: 'id,patient_id,nutritionist_id,diagnosis,allergies,objectives,notes,created_at,updated_at',
      patient_id: `eq.${patientId}`,
      nutritionist_id: `eq.${nutritionistId}`,
      limit: '1',
    });
    const response = await fetch(`${supabaseUrl}/rest/v1/clinical_records?${query.toString()}`, {
      method: 'GET',
      headers: createSupabaseHeaders(),
    });
    if (!response.ok) {
      return res.status(500).json({ message: 'No se pudo obtener historia clínica' });
    }
    const rows = (await response.json()) as DbClinicalRecord[];
    return res.status(200).json({
      message: 'Historia clínica obtenida',
      record: rows[0] || null,
    });
  } catch (error) {
    return res.status(500).json({
      message: 'No se pudo obtener historia clínica',
      supabaseError: error instanceof Error ? error.message : 'fetch failed',
    });
  }
});

app.put('/nutritionists/:nutritionistId/patients/:patientId/clinical-record', async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }

  const { nutritionistId, patientId } = req.params;
  const body = req.body as Record<string, unknown>;
  const requesterId = normalizeOptionalString(body.requesterId);
  if (!nutritionistId || !patientId || !requesterId) {
    return res
      .status(400)
      .json({ message: 'nutritionistId, patientId y requesterId son obligatorios' });
  }
  if (requesterId !== nutritionistId) {
    return res.status(403).json({ message: 'Solo el nutricionista puede editar la historia clínica' });
  }

  const allowedResult = await canPatientAndNutritionistWorkTogether(patientId, nutritionistId);
  if (allowedResult.error) {
    return res.status(500).json({
      message: 'No se pudo validar relación paciente/nutricionista',
      supabaseError: allowedResult.error,
    });
  }
  if (!allowedResult.allowed) {
    return res.status(403).json({ message: 'No hay match aceptado entre paciente y nutricionista' });
  }

  const payload = {
    patient_id: patientId,
    nutritionist_id: nutritionistId,
    diagnosis: normalizeOptionalString(body.diagnosis),
    allergies: normalizeOptionalString(body.allergies),
    objectives: normalizeOptionalString(body.objectives),
    notes: normalizeOptionalString(body.notes),
    updated_at: new Date().toISOString(),
  };

  try {
    const response = await fetch(`${supabaseUrl}/rest/v1/clinical_records`, {
      method: 'POST',
      headers: createSupabaseHeaders('resolution=merge-duplicates,return=representation'),
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      return res.status(500).json({ message: 'No se pudo guardar historia clínica' });
    }
    const rows = (await response.json()) as DbClinicalRecord[];
    return res.status(200).json({
      message: 'Historia clínica guardada',
      record: rows[0] || null,
    });
  } catch (error) {
    return res.status(500).json({
      message: 'No se pudo guardar historia clínica',
      supabaseError: error instanceof Error ? error.message : 'fetch failed',
    });
  }
});

app.get('/nutritionists/:nutritionistId/patients/:patientId/plans', async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }
  const { nutritionistId, patientId } = req.params;
  if (!nutritionistId || !patientId) {
    return res.status(400).json({ message: 'nutritionistId y patientId son obligatorios' });
  }
  const allowedResult = await canPatientAndNutritionistWorkTogether(patientId, nutritionistId);
  if (allowedResult.error || !allowedResult.allowed) {
    return res.status(403).json({ message: 'No hay match aceptado entre paciente y nutricionista' });
  }
  try {
    const query = new URLSearchParams({
      select: 'id,patient_id,nutritionist_id,title,content,status,start_date,end_date,created_at,updated_at',
      patient_id: `eq.${patientId}`,
      nutritionist_id: `eq.${nutritionistId}`,
      order: 'created_at.desc',
    });
    const response = await fetch(`${supabaseUrl}/rest/v1/nutrition_plans?${query.toString()}`, {
      method: 'GET',
      headers: createSupabaseHeaders(),
    });
    if (!response.ok) {
      return res.status(500).json({ message: 'No se pudieron obtener planes' });
    }
    const rows = (await response.json()) as DbNutritionPlan[];
    return res.status(200).json({ message: 'Planes obtenidos', plans: rows });
  } catch (error) {
    return res.status(500).json({
      message: 'No se pudieron obtener planes',
      supabaseError: error instanceof Error ? error.message : 'fetch failed',
    });
  }
});

app.post('/nutritionists/:nutritionistId/patients/:patientId/plans', async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }
  const { nutritionistId, patientId } = req.params;
  const body = req.body as Record<string, unknown>;
  const requesterId = normalizeOptionalString(body.requesterId);
  const title = normalizeOptionalString(body.title);
  const content = normalizeOptionalString(body.content);
  const status = normalizeOptionalString(body.status) || 'draft';
  const startDate = normalizeOptionalString(body.startDate);
  const endDate = normalizeOptionalString(body.endDate);
  const source = normalizeOptionalString(body.source) || 'manual';
  const assistantModel = normalizeOptionalString(body.assistantModel);
  const assistantPrompt = normalizeOptionalString(body.assistantPrompt);

  if (!nutritionistId || !patientId || !requesterId || !title || !content) {
    return res.status(400).json({
      message: 'nutritionistId, patientId, requesterId, title y content son obligatorios',
    });
  }
  if (requesterId !== nutritionistId) {
    return res.status(403).json({ message: 'Solo el nutricionista puede crear planes' });
  }
  if (!['draft', 'active', 'archived'].includes(status)) {
    return res.status(400).json({ message: 'status invalido' });
  }

  const allowedResult = await canPatientAndNutritionistWorkTogether(patientId, nutritionistId);
  if (allowedResult.error || !allowedResult.allowed) {
    return res.status(403).json({ message: 'No hay match aceptado entre paciente y nutricionista' });
  }

  try {
    const response = await fetch(`${supabaseUrl}/rest/v1/nutrition_plans`, {
      method: 'POST',
      headers: createSupabaseHeaders(),
      body: JSON.stringify({
        patient_id: patientId,
        nutritionist_id: nutritionistId,
        title,
        content,
        status,
        start_date: startDate,
        end_date: endDate,
      }),
    });
    if (!response.ok) {
      return res.status(500).json({ message: 'No se pudo crear plan' });
    }
    const rows = (await response.json()) as DbNutritionPlan[];
    const plan = rows[0] || null;
    if (plan) {
      await createNutritionPlanVersion({
        planId: plan.id,
        title: plan.title,
        content: plan.content,
        createdBy: requesterId,
        source,
        model: assistantModel,
        prompt: assistantPrompt,
      });
    }
    return res.status(201).json({ message: 'Plan creado', plan });
  } catch (error) {
    return res.status(500).json({
      message: 'No se pudo crear plan',
      supabaseError: error instanceof Error ? error.message : 'fetch failed',
    });
  }
});

app.patch('/nutritionists/:nutritionistId/patients/:patientId/plans/:planId', async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }
  const { nutritionistId, patientId, planId } = req.params;
  const body = req.body as Record<string, unknown>;
  const requesterId = normalizeOptionalString(body.requesterId);
  const title = normalizeOptionalString(body.title);
  const content = normalizeOptionalString(body.content);
  const status = normalizeOptionalString(body.status);
  const startDate = normalizeOptionalString(body.startDate);
  const endDate = normalizeOptionalString(body.endDate);
  const source = normalizeOptionalString(body.source) || 'manual';
  const assistantModel = normalizeOptionalString(body.assistantModel);
  const assistantPrompt = normalizeOptionalString(body.assistantPrompt);

  if (!nutritionistId || !patientId || !planId || !requesterId) {
    return res.status(400).json({
      message: 'nutritionistId, patientId, planId y requesterId son obligatorios',
    });
  }
  if (requesterId !== nutritionistId) {
    return res.status(403).json({ message: 'Solo el nutricionista puede actualizar planes' });
  }

  const planResult = await fetchNutritionPlanById(planId);
  if (planResult.error || !planResult.plan) {
    return res.status(404).json({ message: 'Plan no encontrado' });
  }
  const plan = planResult.plan;
  if (plan.patient_id !== patientId || plan.nutritionist_id !== nutritionistId) {
    return res.status(403).json({ message: 'No tienes acceso a este plan' });
  }

  const payload: Record<string, string | null> = {};
  if (title !== null) payload.title = title;
  if (content !== null) payload.content = content;
  if (status !== null) {
    if (!['draft', 'active', 'archived'].includes(status)) {
      return res.status(400).json({ message: 'status invalido' });
    }
    payload.status = status;
  }
  if (startDate !== null) payload.start_date = startDate;
  if (endDate !== null) payload.end_date = endDate;
  payload.updated_at = new Date().toISOString();

  try {
    const response = await fetch(`${supabaseUrl}/rest/v1/nutrition_plans?id=eq.${planId}`, {
      method: 'PATCH',
      headers: createSupabaseHeaders(),
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      return res.status(500).json({ message: 'No se pudo actualizar plan' });
    }
    const rows = (await response.json()) as DbNutritionPlan[];
    const updatedPlan = rows[0] || null;
    if (updatedPlan) {
      await createNutritionPlanVersion({
        planId: updatedPlan.id,
        title: updatedPlan.title,
        content: updatedPlan.content,
        createdBy: requesterId,
        source,
        model: assistantModel,
        prompt: assistantPrompt,
      });
    }
    return res.status(200).json({ message: 'Plan actualizado', plan: updatedPlan });
  } catch (error) {
    return res.status(500).json({
      message: 'No se pudo actualizar plan',
      supabaseError: error instanceof Error ? error.message : 'fetch failed',
    });
  }
});

app.get('/nutrition-plans/:planId/versions', async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }
  const { planId } = req.params;
  const requesterId = typeof req.query.requesterId === 'string' ? req.query.requesterId : '';
  if (!planId || !requesterId) {
    return res.status(400).json({ message: 'planId y requesterId son obligatorios' });
  }

  const planResult = await fetchNutritionPlanById(planId);
  if (planResult.error || !planResult.plan) {
    return res.status(404).json({ message: 'Plan no encontrado' });
  }
  const plan = planResult.plan;
  if (plan.patient_id !== requesterId && plan.nutritionist_id !== requesterId) {
    return res.status(403).json({ message: 'No tienes acceso a este plan' });
  }

  try {
    const query = new URLSearchParams({
      select: 'id,plan_id,version_number,title,content,source,model,prompt,created_by,created_at',
      plan_id: `eq.${planId}`,
      order: 'version_number.desc',
    });
    const response = await fetch(`${supabaseUrl}/rest/v1/nutrition_plan_versions?${query.toString()}`, {
      method: 'GET',
      headers: createSupabaseHeaders(),
    });
    if (!response.ok) {
      return res.status(500).json({ message: 'No se pudieron obtener versiones' });
    }
    const rows = (await response.json()) as DbNutritionPlanVersion[];
    return res.status(200).json({ message: 'Versiones obtenidas', versions: rows });
  } catch (error) {
    return res.status(500).json({
      message: 'No se pudieron obtener versiones',
      supabaseError: error instanceof Error ? error.message : 'fetch failed',
    });
  }
});

app.get('/nutritionists/:nutritionistId/patients/:patientId/recipes', async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }
  const { nutritionistId, patientId } = req.params;
  if (!nutritionistId || !patientId) {
    return res.status(400).json({ message: 'nutritionistId y patientId son obligatorios' });
  }
  const allowedResult = await canPatientAndNutritionistWorkTogether(patientId, nutritionistId);
  if (allowedResult.error || !allowedResult.allowed) {
    return res.status(403).json({ message: 'No hay match aceptado entre paciente y nutricionista' });
  }
  try {
    const query = new URLSearchParams({
      select: 'id,patient_id,nutritionist_id,title,ingredients,instructions,created_at',
      patient_id: `eq.${patientId}`,
      nutritionist_id: `eq.${nutritionistId}`,
      order: 'created_at.desc',
    });
    const response = await fetch(`${supabaseUrl}/rest/v1/nutrition_recipes?${query.toString()}`, {
      method: 'GET',
      headers: createSupabaseHeaders(),
    });
    if (!response.ok) {
      return res.status(500).json({ message: 'No se pudieron obtener recetas' });
    }
    const rows = (await response.json()) as DbNutritionRecipe[];
    return res.status(200).json({ message: 'Recetas obtenidas', recipes: rows });
  } catch (error) {
    return res.status(500).json({
      message: 'No se pudieron obtener recetas',
      supabaseError: error instanceof Error ? error.message : 'fetch failed',
    });
  }
});

app.post('/nutritionists/:nutritionistId/patients/:patientId/recipes', async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }
  const { nutritionistId, patientId } = req.params;
  const body = req.body as Record<string, unknown>;
  const requesterId = normalizeOptionalString(body.requesterId);
  const title = normalizeOptionalString(body.title);
  const ingredients = normalizeOptionalString(body.ingredients);
  const instructions = normalizeOptionalString(body.instructions);
  if (!nutritionistId || !patientId || !requesterId || !title || !ingredients || !instructions) {
    return res.status(400).json({
      message:
        'nutritionistId, patientId, requesterId, title, ingredients e instructions son obligatorios',
    });
  }
  if (requesterId !== nutritionistId) {
    return res.status(403).json({ message: 'Solo el nutricionista puede crear recetas' });
  }

  const allowedResult = await canPatientAndNutritionistWorkTogether(patientId, nutritionistId);
  if (allowedResult.error || !allowedResult.allowed) {
    return res.status(403).json({ message: 'No hay match aceptado entre paciente y nutricionista' });
  }
  try {
    const response = await fetch(`${supabaseUrl}/rest/v1/nutrition_recipes`, {
      method: 'POST',
      headers: createSupabaseHeaders(),
      body: JSON.stringify({
        patient_id: patientId,
        nutritionist_id: nutritionistId,
        title,
        ingredients,
        instructions,
      }),
    });
    if (!response.ok) {
      return res.status(500).json({ message: 'No se pudo crear receta' });
    }
    const rows = (await response.json()) as DbNutritionRecipe[];
    return res.status(201).json({ message: 'Receta creada', recipe: rows[0] || null });
  } catch (error) {
    return res.status(500).json({
      message: 'No se pudo crear receta',
      supabaseError: error instanceof Error ? error.message : 'fetch failed',
    });
  }
});

app.post('/nutritionists/:nutritionistId/patients/:patientId/plan-assistant', async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }
  const { nutritionistId, patientId } = req.params;
  const body = req.body as Record<string, unknown>;
  const requesterId = normalizeOptionalString(body.requesterId);
  const extraInstructions = normalizeOptionalString(body.extraInstructions);
  if (!nutritionistId || !patientId || !requesterId) {
    return res.status(400).json({ message: 'nutritionistId, patientId y requesterId son obligatorios' });
  }
  if (requesterId !== nutritionistId) {
    return res.status(403).json({ message: 'Solo el nutricionista puede usar el asistente' });
  }

  const allowedResult = await canPatientAndNutritionistWorkTogether(patientId, nutritionistId);
  if (allowedResult.error || !allowedResult.allowed) {
    return res.status(403).json({ message: 'No hay match aceptado entre paciente y nutricionista' });
  }

  const patientResult = await fetchUserById(patientId);
  if (!patientResult.user) {
    return res.status(404).json({ message: 'Paciente no encontrado' });
  }

  const query = new URLSearchParams({
    select: 'id,patient_id,nutritionist_id,diagnosis,allergies,objectives,notes,created_at,updated_at',
    patient_id: `eq.${patientId}`,
    nutritionist_id: `eq.${nutritionistId}`,
    limit: '1',
  });
  const recordResponse = await fetch(`${supabaseUrl}/rest/v1/clinical_records?${query.toString()}`, {
    method: 'GET',
    headers: createSupabaseHeaders(),
  });
  const records = (await recordResponse.json().catch(() => [])) as DbClinicalRecord[];
  const record = records[0] || null;

  const patient = patientResult.user;
  const draftTitle = `Plan nutricional personalizado - ${patient.name}`;
  const fallbackContent = [
    `Objetivo principal: ${patient.search_goal || record?.objectives || 'Mejorar hábitos alimentarios'}.`,
    `Preferencias alimentarias: ${patient.dietary_preferences || 'No especificadas'}.`,
    `Enfermedades/condiciones: ${patient.diseases || record?.diagnosis || 'No reportadas'}.`,
    `Alergias: ${record?.allergies || 'No especificadas'}.`,
    '',
    'Sugerencia de estructura semanal:',
    '1) Desayuno con proteína + fibra.',
    '2) Almuerzo con plato equilibrado (1/2 verduras, 1/4 proteína, 1/4 carbohidrato complejo).',
    '3) Cena liviana con vegetales y proteína magra.',
    '4) 2 colaciones opcionales según hambre y adherencia.',
    '',
    'Indicadores de seguimiento:',
    '- Adherencia (%)',
    '- Energía diaria percibida',
    '- Tolerancia digestiva',
    '- Evolución antropométrica (si aplica)',
  ].join('\n');

  const nutritionistResult = await fetchUserById(nutritionistId);
  const nutritionistName = nutritionistResult.user?.name || 'Nutricionista';
  const openAIDraft = await generatePlanWithOpenAI({
    nutritionistName,
    patient,
    record,
    extraInstructions,
  });

  const finalContent = openAIDraft?.content || fallbackContent;
  const source = openAIDraft ? 'openai' : 'rule-based-assistant';

  return res.status(200).json({
    message: 'Borrador generado',
    draft: {
      title: draftTitle,
      content: finalContent,
      source,
      model: openAIDraft?.model || null,
      prompt: openAIDraft?.prompt || null,
    },
  });
});

const inventoryNotificationMarkerRegex = /\s*\[inv:[^\]]+\]\[exp:[^\]]+\]\s*$/;

const getInventoryExpiryDiffDays = (expiresAt: string): number => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const expiration = new Date(`${expiresAt}T00:00:00`);
  expiration.setHours(0, 0, 0, 0);
  return Math.floor((expiration.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
};

const buildInventoryExpiryTitle = (expiresAt: string): string => {
  const diffDays = getInventoryExpiryDiffDays(expiresAt);
  if (diffDays <= 0) return 'Urgente: vence hoy';
  if (diffDays === 1) return 'Vence mañana';
  if (diffDays <= 3) return 'Próximo a vencer';
  return 'Por vencer';
};

const buildInventoryExpiryMessage = (itemName: string, expiresAt: string): string => {
  const expiration = new Date(`${expiresAt}T00:00:00`);
  const diffDays = getInventoryExpiryDiffDays(expiresAt);
  const dateLabel = expiration.toLocaleDateString('es-AR');
  if (diffDays <= 0) {
    return `Atención: "${itemName}" vence hoy (${dateLabel}). Te conviene revisarlo cuanto antes.`;
  }
  if (diffDays === 1) {
    return `Recordatorio: "${itemName}" vence mañana (${dateLabel}).`;
  }
  return `Recordatorio: "${itemName}" vence en ${diffDays} días (${dateLabel}).`;
};

const stripInventoryNotificationMarker = (message: string): string =>
  message.replace(inventoryNotificationMarkerRegex, '').trim();

const syncInventoryExpiryNotificationsForNutritionist = async (
  nutritionistId: string
): Promise<void> => {
  const itemsQuery = new URLSearchParams({
    select: 'id,name,expires_at',
    nutritionist_id: `eq.${nutritionistId}`,
    expires_at: 'not.is.null',
    order: 'expires_at.asc',
  });
  const itemsResponse = await fetch(`${supabaseUrl}/rest/v1/inventory_items?${itemsQuery.toString()}`, {
    method: 'GET',
    headers: createSupabaseHeaders(),
  });
  if (!itemsResponse.ok) {
    return;
  }

  const items = (await itemsResponse.json()) as Array<{
    id: string;
    name: string;
    expires_at: string | null;
  }>;
  if (!items.length) {
    return;
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const expiringItems = items.filter((item) => {
    if (!item.expires_at) return false;
    const expiresAt = new Date(`${item.expires_at}T00:00:00`);
    const diffDays = Math.floor((expiresAt.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    return diffDays >= 0 && diffDays <= 7;
  });
  if (!expiringItems.length) {
    return;
  }

  const recentIso = new Date(today);
  recentIso.setDate(recentIso.getDate() - 30);
  const notificationsQuery = new URLSearchParams({
    select: 'id,message,scheduled_for',
    user_id: `eq.${nutritionistId}`,
    type: 'eq.inventory_expiry',
    scheduled_for: `gte.${recentIso.toISOString()}`,
    order: 'scheduled_for.desc',
    limit: '500',
  });
  const notificationsResponse = await fetch(
    `${supabaseUrl}/rest/v1/notifications?${notificationsQuery.toString()}`,
    {
      method: 'GET',
      headers: createSupabaseHeaders(),
    }
  );
  if (!notificationsResponse.ok) {
    return;
  }
  const existingNotifications = (await notificationsResponse.json()) as Array<{
    id: string;
    message: string;
    scheduled_for: string;
  }>;

  const existingMarkers = new Set(
    existingNotifications
      .map((notification) => {
        const match = /\[inv:([^\]]+)\]\[exp:([^\]]+)\]/.exec(notification.message || '');
        return match ? `${match[1]}:${match[2]}` : null;
      })
      .filter((value): value is string => Boolean(value))
  );

  const payload = expiringItems
    .filter((item) => !existingMarkers.has(`${item.id}:${item.expires_at}`))
    .map((item) => ({
      user_id: nutritionistId,
      appointment_id: null,
      type: 'inventory_expiry',
      title: buildInventoryExpiryTitle(item.expires_at as string),
      message: `${buildInventoryExpiryMessage(item.name, item.expires_at as string)} [inv:${item.id}][exp:${item.expires_at}]`,
      scheduled_for: new Date().toISOString(),
      delivered_at: null,
      is_read: false,
    }));

  if (!payload.length) {
    return;
  }

  await fetch(`${supabaseUrl}/rest/v1/notifications`, {
    method: 'POST',
    headers: createSupabaseHeaders('return=minimal'),
    body: JSON.stringify(payload),
  }).catch(() => null);
};

const fetchInventoryItemById = async (itemId: string, nutritionistId: string) => {
  const query = new URLSearchParams({
    select:
      'id,nutritionist_id,name,quantity,unit,min_quantity,category,provider,expires_at,created_at,updated_at',
    id: `eq.${itemId}`,
    nutritionist_id: `eq.${nutritionistId}`,
    limit: '1',
  });
  const response = await fetch(`${supabaseUrl}/rest/v1/inventory_items?${query.toString()}`, {
    method: 'GET',
    headers: createSupabaseHeaders(),
  });
  if (!response.ok) {
    return { item: null, error: 'No se pudo obtener insumo' };
  }
  const rows = (await response.json()) as DbInventoryItem[];
  return { item: rows[0] || null, error: null };
};

app.get('/nutritionists/:nutritionistId/inventory', async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }
  const { nutritionistId } = req.params;
  const queryText = normalizeOptionalString(req.query.q);
  const stockStatus = normalizeOptionalString(req.query.stockStatus) || 'all';
  const categoryFilter = normalizeOptionalString(req.query.category);
  const expiresInDays = parseOptionalNumber(req.query.expiresInDays);
  if (!nutritionistId) {
    return res.status(400).json({ message: 'nutritionistId es obligatorio' });
  }
  if (!['all', 'low', 'ok', 'out'].includes(stockStatus)) {
    return res.status(400).json({ message: 'stockStatus invalido' });
  }
  if (expiresInDays === 'invalid') {
    return res.status(400).json({ message: 'expiresInDays invalido' });
  }
  try {
    const query = new URLSearchParams({
      select:
        'id,nutritionist_id,name,quantity,unit,min_quantity,category,provider,expires_at,created_at,updated_at',
      nutritionist_id: `eq.${nutritionistId}`,
      order: 'name.asc',
    });
    const response = await fetch(`${supabaseUrl}/rest/v1/inventory_items?${query.toString()}`, {
      method: 'GET',
      headers: createSupabaseHeaders(),
    });
    if (!response.ok) {
      return res.status(500).json({ message: 'No se pudieron obtener insumos' });
    }
    const rows = (await response.json()) as DbInventoryItem[];
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const filtered = rows.filter((item) => {
      const quantity = Number(item.quantity || 0);
      const minQuantity = Number(item.min_quantity || 0);
      const lowStock = quantity <= minQuantity;
      const outOfStock = quantity <= 0;

      if (stockStatus === 'low' && !lowStock) return false;
      if (stockStatus === 'ok' && lowStock) return false;
      if (stockStatus === 'out' && !outOfStock) return false;

      if (categoryFilter && (item.category || '').toLowerCase() !== categoryFilter.toLowerCase()) {
        return false;
      }

      if (queryText) {
        const haystack = `${item.name || ''} ${item.unit || ''} ${item.category || ''} ${
          item.provider || ''
        }`.toLowerCase();
        if (!haystack.includes(queryText.toLowerCase())) {
          return false;
        }
      }

      if (expiresInDays !== null) {
        if (!item.expires_at) return false;
        const expiresAt = new Date(`${item.expires_at}T00:00:00`);
        const diffDays = Math.floor((expiresAt.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
        if (diffDays < 0 || diffDays > expiresInDays) {
          return false;
        }
      }

      return true;
    });

    const summary = {
      total: rows.length,
      filtered: filtered.length,
      lowStock: rows.filter((item) => Number(item.quantity) <= Number(item.min_quantity)).length,
      outOfStock: rows.filter((item) => Number(item.quantity) <= 0).length,
      expiringSoon7d: rows.filter((item) => {
        if (!item.expires_at) return false;
        const expiresAt = new Date(`${item.expires_at}T00:00:00`);
        const diffDays = Math.floor((expiresAt.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
        return diffDays >= 0 && diffDays <= 7;
      }).length,
    };
    await syncInventoryExpiryNotificationsForNutritionist(nutritionistId).catch(() => null);

    return res.status(200).json({ message: 'Insumos obtenidos', items: filtered, summary });
  } catch (error) {
    return res.status(500).json({
      message: 'No se pudieron obtener insumos',
      supabaseError: error instanceof Error ? error.message : 'fetch failed',
    });
  }
});

app.post('/nutritionists/:nutritionistId/inventory', async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }
  const { nutritionistId } = req.params;
  const body = req.body as Record<string, unknown>;
  const requesterId = normalizeOptionalString(body.requesterId);
  const name = normalizeOptionalString(body.name);
  const unit = normalizeOptionalString(body.unit) || 'unidad';
  const quantity = parseOptionalNumber(body.quantity);
  const minQuantity = parseOptionalNumber(body.minQuantity);
  const category = normalizeOptionalString(body.category);
  const provider = normalizeOptionalString(body.provider);
  const expiresAt = parseIsoDateOnly(body.expiresAt);
  if (!nutritionistId || !requesterId || !name || quantity === 'invalid' || minQuantity === 'invalid') {
    return res.status(400).json({
      message: 'nutritionistId, requesterId, name, quantity y minQuantity son obligatorios',
    });
  }
  if (expiresAt === 'invalid') {
    return res.status(400).json({ message: 'expiresAt debe tener formato YYYY-MM-DD' });
  }
  if (requesterId !== nutritionistId) {
    return res.status(403).json({ message: 'Solo el nutricionista puede gestionar insumos' });
  }
  const initialQuantity = Number(quantity || 0);
  const minimumQuantity = Number(minQuantity || 0);
  if (initialQuantity < 0 || minimumQuantity < 0) {
    return res.status(400).json({ message: 'quantity y minQuantity no pueden ser negativos' });
  }
  try {
    const response = await fetch(`${supabaseUrl}/rest/v1/inventory_items`, {
      method: 'POST',
      headers: createSupabaseHeaders(),
      body: JSON.stringify({
        nutritionist_id: nutritionistId,
        name,
        quantity: initialQuantity,
        unit,
        min_quantity: minimumQuantity,
        category,
        provider,
        expires_at: expiresAt,
      }),
    });
    if (!response.ok) {
      return res.status(500).json({ message: 'No se pudo crear insumo' });
    }
    const rows = (await response.json()) as DbInventoryItem[];
    const created = rows[0] || null;

    if (created && initialQuantity > 0) {
      await fetch(`${supabaseUrl}/rest/v1/inventory_movements`, {
        method: 'POST',
        headers: createSupabaseHeaders('return=minimal'),
        body: JSON.stringify({
          item_id: created.id,
          nutritionist_id: nutritionistId,
          movement_type: 'initial',
          quantity: initialQuantity,
          delta_quantity: initialQuantity,
          previous_quantity: 0,
          new_quantity: initialQuantity,
          note: 'Carga inicial',
        }),
      }).catch(() => null);
    }

    await syncInventoryExpiryNotificationsForNutritionist(nutritionistId).catch(() => null);

    return res.status(201).json({ message: 'Insumo creado', item: created });
  } catch (error) {
    return res.status(500).json({
      message: 'No se pudo crear insumo',
      supabaseError: error instanceof Error ? error.message : 'fetch failed',
    });
  }
});

app.patch('/nutritionists/:nutritionistId/inventory/:itemId', async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }
  const { nutritionistId, itemId } = req.params;
  const body = req.body as Record<string, unknown>;
  const requesterId = normalizeOptionalString(body.requesterId);
  if (!nutritionistId || !itemId || !requesterId) {
    return res.status(400).json({ message: 'nutritionistId, itemId y requesterId son obligatorios' });
  }
  if (requesterId !== nutritionistId) {
    return res.status(403).json({ message: 'Solo el nutricionista puede editar insumos' });
  }

  const existingResult = await fetchInventoryItemById(itemId, nutritionistId);
  if (existingResult.error || !existingResult.item) {
    return res.status(404).json({ message: 'Insumo no encontrado' });
  }
  const existingItem = existingResult.item;

  const payload: Record<string, string | number | null> = {};
  if (body.name !== undefined) payload.name = normalizeOptionalString(body.name) || '';
  if (body.unit !== undefined) payload.unit = normalizeOptionalString(body.unit) || 'unidad';
  if (body.category !== undefined) payload.category = normalizeOptionalString(body.category);
  if (body.provider !== undefined) payload.provider = normalizeOptionalString(body.provider);
  if (body.expiresAt !== undefined) {
    const expiresAt = parseIsoDateOnly(body.expiresAt);
    if (expiresAt === 'invalid') {
      return res.status(400).json({ message: 'expiresAt debe tener formato YYYY-MM-DD' });
    }
    payload.expires_at = expiresAt;
  }

  let nextQuantity = Number(existingItem.quantity || 0);
  let shouldLogAdjustment = false;
  let adjustmentDelta = 0;
  if (body.quantity !== undefined) {
    const value = parseOptionalNumber(body.quantity);
    if (value === 'invalid') {
      return res.status(400).json({ message: 'quantity invalido' });
    }
    if (Number(value || 0) < 0) {
      return res.status(400).json({ message: 'quantity no puede ser negativo' });
    }
    nextQuantity = Number(value || 0);
    payload.quantity = nextQuantity;
    adjustmentDelta = nextQuantity - Number(existingItem.quantity || 0);
    shouldLogAdjustment = adjustmentDelta !== 0;
  }
  if (body.minQuantity !== undefined) {
    const value = parseOptionalNumber(body.minQuantity);
    if (value === 'invalid') {
      return res.status(400).json({ message: 'minQuantity invalido' });
    }
    if (Number(value || 0) < 0) {
      return res.status(400).json({ message: 'minQuantity no puede ser negativo' });
    }
    payload.min_quantity = value || 0;
  }
  payload.updated_at = new Date().toISOString();

  try {
    const response = await fetch(`${supabaseUrl}/rest/v1/inventory_items?id=eq.${itemId}&nutritionist_id=eq.${nutritionistId}`, {
      method: 'PATCH',
      headers: createSupabaseHeaders(),
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      return res.status(500).json({ message: 'No se pudo actualizar insumo' });
    }
    const rows = (await response.json()) as DbInventoryItem[];
    const updated = rows[0] || null;

    if (updated && shouldLogAdjustment) {
      await fetch(`${supabaseUrl}/rest/v1/inventory_movements`, {
        method: 'POST',
        headers: createSupabaseHeaders('return=minimal'),
        body: JSON.stringify({
          item_id: itemId,
          nutritionist_id: nutritionistId,
          movement_type: 'adjustment',
          quantity: Math.abs(adjustmentDelta),
          delta_quantity: adjustmentDelta,
          previous_quantity: Number(existingItem.quantity || 0),
          new_quantity: nextQuantity,
          note: 'Ajuste manual de stock',
        }),
      }).catch(() => null);
    }

    await syncInventoryExpiryNotificationsForNutritionist(nutritionistId).catch(() => null);

    return res.status(200).json({ message: 'Insumo actualizado', item: updated });
  } catch (error) {
    return res.status(500).json({
      message: 'No se pudo actualizar insumo',
      supabaseError: error instanceof Error ? error.message : 'fetch failed',
    });
  }
});

app.delete('/nutritionists/:nutritionistId/inventory/:itemId', async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }
  const { nutritionistId, itemId } = req.params;
  const body = req.body as Record<string, unknown>;
  const requesterId =
    normalizeOptionalString(body?.requesterId) ||
    normalizeOptionalString(req.query.requesterId as string | undefined);

  if (!nutritionistId || !itemId || !requesterId) {
    return res.status(400).json({ message: 'nutritionistId, itemId y requesterId son obligatorios' });
  }
  if (requesterId !== nutritionistId) {
    return res.status(403).json({ message: 'Solo el nutricionista puede eliminar insumos' });
  }

  try {
    const response = await fetch(
      `${supabaseUrl}/rest/v1/inventory_items?id=eq.${itemId}&nutritionist_id=eq.${nutritionistId}`,
      {
        method: 'DELETE',
        headers: createSupabaseHeaders(),
      }
    );
    if (!response.ok) {
      return res.status(500).json({ message: 'No se pudo eliminar insumo' });
    }
    return res.status(200).json({ message: 'Insumo eliminado' });
  } catch (error) {
    return res.status(500).json({
      message: 'No se pudo eliminar insumo',
      supabaseError: error instanceof Error ? error.message : 'fetch failed',
    });
  }
});

app.post('/nutritionists/:nutritionistId/inventory/:itemId/movements', async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }
  const { nutritionistId, itemId } = req.params;
  const body = req.body as Record<string, unknown>;
  const requesterId = normalizeOptionalString(body.requesterId);
  const movementType = normalizeOptionalString(body.movementType);
  const quantity = parseOptionalNumber(body.quantity);
  const note = normalizeOptionalString(body.note);

  if (!nutritionistId || !itemId || !requesterId || !movementType || quantity === 'invalid' || quantity === null) {
    return res.status(400).json({
      message: 'nutritionistId, itemId, requesterId, movementType y quantity son obligatorios',
    });
  }
  if (requesterId !== nutritionistId) {
    return res.status(403).json({ message: 'Solo el nutricionista puede mover insumos' });
  }
  if (!['entry', 'exit', 'adjustment'].includes(movementType)) {
    return res.status(400).json({ message: 'movementType invalido' });
  }
  if (movementType !== 'adjustment' && quantity <= 0) {
    return res.status(400).json({ message: 'quantity debe ser mayor a 0' });
  }
  if (movementType === 'adjustment' && quantity === 0) {
    return res.status(400).json({ message: 'quantity para ajuste no puede ser 0' });
  }

  const itemResult = await fetchInventoryItemById(itemId, nutritionistId);
  if (itemResult.error || !itemResult.item) {
    return res.status(404).json({ message: 'Insumo no encontrado' });
  }

  const currentQuantity = Number(itemResult.item.quantity || 0);
  let deltaQuantity = Number(quantity);
  if (movementType === 'exit') {
    deltaQuantity = -Math.abs(Number(quantity));
  } else if (movementType === 'entry') {
    deltaQuantity = Math.abs(Number(quantity));
  }
  const nextQuantity = currentQuantity + deltaQuantity;
  if (nextQuantity < 0) {
    return res.status(400).json({ message: 'Stock insuficiente para registrar la salida' });
  }

  try {
    const updateItemResponse = await fetch(
      `${supabaseUrl}/rest/v1/inventory_items?id=eq.${itemId}&nutritionist_id=eq.${nutritionistId}`,
      {
        method: 'PATCH',
        headers: createSupabaseHeaders(),
        body: JSON.stringify({
          quantity: nextQuantity,
          updated_at: new Date().toISOString(),
        }),
      }
    );
    if (!updateItemResponse.ok) {
      return res.status(500).json({ message: 'No se pudo actualizar stock del insumo' });
    }
    const updatedRows = (await updateItemResponse.json()) as DbInventoryItem[];
    const updatedItem = updatedRows[0] || null;

    const movementResponse = await fetch(`${supabaseUrl}/rest/v1/inventory_movements`, {
      method: 'POST',
      headers: createSupabaseHeaders(),
      body: JSON.stringify({
        item_id: itemId,
        nutritionist_id: nutritionistId,
        movement_type: movementType,
        quantity: Math.abs(Number(quantity)),
        delta_quantity: deltaQuantity,
        previous_quantity: currentQuantity,
        new_quantity: nextQuantity,
        note,
      }),
    });
    if (!movementResponse.ok) {
      return res.status(500).json({ message: 'Stock actualizado pero no se pudo guardar el movimiento' });
    }
    const movementRows = (await movementResponse.json()) as DbInventoryMovement[];
    await syncInventoryExpiryNotificationsForNutritionist(nutritionistId).catch(() => null);

    return res.status(201).json({
      message: 'Movimiento registrado',
      item: updatedItem,
      movement: movementRows[0] || null,
    });
  } catch (error) {
    return res.status(500).json({
      message: 'No se pudo registrar movimiento',
      supabaseError: error instanceof Error ? error.message : 'fetch failed',
    });
  }
});

app.get('/nutritionists/:nutritionistId/inventory/:itemId/movements', async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }
  const { nutritionistId, itemId } = req.params;
  if (!nutritionistId || !itemId) {
    return res.status(400).json({ message: 'nutritionistId e itemId son obligatorios' });
  }

  try {
    const query = new URLSearchParams({
      select:
        'id,item_id,nutritionist_id,movement_type,quantity,delta_quantity,previous_quantity,new_quantity,note,created_at',
      nutritionist_id: `eq.${nutritionistId}`,
      item_id: `eq.${itemId}`,
      order: 'created_at.desc',
      limit: '50',
    });

    const response = await fetch(`${supabaseUrl}/rest/v1/inventory_movements?${query.toString()}`, {
      method: 'GET',
      headers: createSupabaseHeaders(),
    });
    if (!response.ok) {
      return res.status(500).json({ message: 'No se pudieron obtener movimientos' });
    }
    const rows = (await response.json()) as DbInventoryMovement[];
    return res.status(200).json({ message: 'Movimientos obtenidos', movements: rows });
  } catch (error) {
    return res.status(500).json({
      message: 'No se pudieron obtener movimientos',
      supabaseError: error instanceof Error ? error.message : 'fetch failed',
    });
  }
});

app.get('/patients/:patientId/plans', async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }
  const { patientId } = req.params;
  if (!patientId) {
    return res.status(400).json({ message: 'patientId es obligatorio' });
  }
  try {
    const query = new URLSearchParams({
      select: 'id,patient_id,nutritionist_id,title,content,status,start_date,end_date,created_at,updated_at',
      patient_id: `eq.${patientId}`,
      order: 'created_at.desc',
    });
    const response = await fetch(`${supabaseUrl}/rest/v1/nutrition_plans?${query.toString()}`, {
      method: 'GET',
      headers: createSupabaseHeaders(),
    });
    if (!response.ok) {
      return res.status(500).json({ message: 'No se pudieron obtener planes del paciente' });
    }
    const rows = (await response.json()) as DbNutritionPlan[];
    return res.status(200).json({ message: 'Planes del paciente', plans: rows });
  } catch (error) {
    return res.status(500).json({
      message: 'No se pudieron obtener planes del paciente',
      supabaseError: error instanceof Error ? error.message : 'fetch failed',
    });
  }
});

app.get('/patients/:patientId/recipes', async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }
  const { patientId } = req.params;
  if (!patientId) {
    return res.status(400).json({ message: 'patientId es obligatorio' });
  }
  try {
    const query = new URLSearchParams({
      select: 'id,patient_id,nutritionist_id,title,ingredients,instructions,created_at',
      patient_id: `eq.${patientId}`,
      order: 'created_at.desc',
    });
    const response = await fetch(`${supabaseUrl}/rest/v1/nutrition_recipes?${query.toString()}`, {
      method: 'GET',
      headers: createSupabaseHeaders(),
    });
    if (!response.ok) {
      return res.status(500).json({ message: 'No se pudieron obtener recetas del paciente' });
    }
    const rows = (await response.json()) as DbNutritionRecipe[];
    return res.status(200).json({ message: 'Recetas del paciente', recipes: rows });
  } catch (error) {
    return res.status(500).json({
      message: 'No se pudieron obtener recetas del paciente',
      supabaseError: error instanceof Error ? error.message : 'fetch failed',
    });
  }
});

app.post('/payments/mercadopago/preference', async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }
  const body = req.body as Record<string, unknown>;
  const appointmentId = normalizeOptionalString(body.appointmentId);
  const payerId = normalizeOptionalString(body.payerId);

  if (!appointmentId || !payerId) {
    return res.status(400).json({ message: 'appointmentId y payerId son obligatorios' });
  }
  const appointmentResult = await fetchAppointmentById(appointmentId);
  if (appointmentResult.error || !appointmentResult.appointment) {
    return res.status(404).json({ message: 'Turno no encontrado' });
  }
  const appointment = appointmentResult.appointment;
  if (appointment.patient_id !== payerId) {
    return res.status(403).json({ message: 'Solo el paciente titular puede pagar el turno' });
  }

  const nutritionistResult = await fetchUserById(appointment.nutritionist_id);
  const amount = Number(nutritionistResult.user?.consultation_price || 0);
  if (!Number.isFinite(amount) || amount <= 0) {
    return res.status(400).json({ message: 'El nutricionista no tiene precio de consulta válido' });
  }

  if (!mercadoPagoAccessToken) {
    return res.status(400).json({
      message: 'Configura MERCADOPAGO_ACCESS_TOKEN para habilitar pagos',
    });
  }

  try {
    const prefResponse = await fetch('https://api.mercadopago.com/checkout/preferences', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${mercadoPagoAccessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        items: [
          {
            title: `Turno nutricional (${appointment.start_time})`,
            quantity: 1,
            unit_price: amount,
            currency_id: 'ARS',
          },
        ],
        external_reference: appointment.id,
        back_urls: {
          success: `${mercadoPagoPublicBaseUrl}/payments/success`,
          failure: `${mercadoPagoPublicBaseUrl}/payments/failure`,
          pending: `${mercadoPagoPublicBaseUrl}/payments/pending`,
        },
      }),
    });
    const prefData = (await prefResponse.json().catch(() => null)) as
      | { id?: string; init_point?: string; sandbox_init_point?: string; message?: string }
      | null;
    if (!prefResponse.ok || !prefData?.id) {
      return res.status(500).json({
        message: 'No se pudo crear preferencia de pago en MercadoPago',
        mercadoPagoError: prefData?.message || 'Unknown error',
      });
    }

    const checkoutUrl = prefData.init_point || prefData.sandbox_init_point || null;

    const paymentResponse = await fetch(`${supabaseUrl}/rest/v1/appointment_payments`, {
      method: 'POST',
      headers: createSupabaseHeaders(),
      body: JSON.stringify({
        appointment_id: appointment.id,
        patient_id: appointment.patient_id,
        nutritionist_id: appointment.nutritionist_id,
        amount,
        provider: 'mercadopago',
        external_preference_id: prefData.id,
        checkout_url: checkoutUrl,
        status: 'pending',
      }),
    });

    const paymentRows = (await paymentResponse.json().catch(() => [])) as DbAppointmentPayment[];
    return res.status(201).json({
      message: 'Preferencia de pago creada',
      checkoutUrl,
      preferenceId: prefData.id,
      payment: paymentRows[0] || null,
    });
  } catch (error) {
    return res.status(500).json({
      message: 'No se pudo crear pago',
      supabaseError: error instanceof Error ? error.message : 'fetch failed',
    });
  }
});

app.get('/conversations/:conversationId/messages', async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }

  const { conversationId } = req.params;
  const requesterId =
    typeof req.query.requesterId === 'string' ? req.query.requesterId : undefined;

  if (!conversationId || !requesterId) {
    return res.status(400).json({ message: 'conversationId y requesterId son obligatorios' });
  }

  try {
    const convoQuery = new URLSearchParams({
      select: 'id,patient_id,nutritionist_id,created_at',
      id: `eq.${conversationId}`,
      limit: '1',
    });

    const convoResponse = await fetch(
      `${supabaseUrl}/rest/v1/conversations?${convoQuery.toString()}`,
      {
        method: 'GET',
        headers: createSupabaseHeaders(),
      }
    );

    if (!convoResponse.ok) {
      return res.status(500).json({ message: 'No se pudo validar la conversación' });
    }

    const conversations = (await convoResponse.json()) as DbConversation[];
    const conversation = conversations[0];
    if (!conversation) {
      return res.status(404).json({ message: 'Conversación no encontrada' });
    }
    if (
      conversation.patient_id !== requesterId &&
      conversation.nutritionist_id !== requesterId
    ) {
      return res.status(403).json({ message: 'No tienes acceso a esta conversación' });
    }

    const msgQuery = new URLSearchParams({
      select: 'id,conversation_id,sender_id,content,created_at',
      conversation_id: `eq.${conversationId}`,
      order: 'created_at.asc',
    });

    const msgResponse = await fetch(
      `${supabaseUrl}/rest/v1/messages?${msgQuery.toString()}`,
      {
        method: 'GET',
        headers: createSupabaseHeaders(),
      }
    );

    if (!msgResponse.ok) {
      const errorPayload = (await msgResponse.json().catch(() => null)) as
        | SupabaseErrorPayload
        | null;
      return res.status(500).json({
        message: 'No se pudieron obtener mensajes',
        supabaseError: errorPayload?.message || 'Unknown error',
      });
    }

    const messages = (await msgResponse.json()) as DbMessage[];
    return res.status(200).json({
      message: 'Mensajes obtenidos',
      messages,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'fetch failed';
    return res.status(500).json({
      message: 'Error de red conectando con Supabase',
      supabaseError: errorMessage,
    });
  }
});

app.post('/conversations/:conversationId/messages', async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }

  const { conversationId } = req.params;
  const body = req.body as Record<string, unknown>;
  const senderId = normalizeOptionalString(body.senderId);
  const content = normalizeOptionalString(body.content);

  if (!conversationId || !senderId || !content) {
    return res.status(400).json({
      message: 'conversationId, senderId y content son obligatorios',
    });
  }

  try {
    const convoQuery = new URLSearchParams({
      select: 'id,patient_id,nutritionist_id,created_at',
      id: `eq.${conversationId}`,
      limit: '1',
    });

    const convoResponse = await fetch(
      `${supabaseUrl}/rest/v1/conversations?${convoQuery.toString()}`,
      {
        method: 'GET',
        headers: createSupabaseHeaders(),
      }
    );

    if (!convoResponse.ok) {
      return res.status(500).json({ message: 'No se pudo validar la conversación' });
    }

    const conversations = (await convoResponse.json()) as DbConversation[];
    const conversation = conversations[0];
    if (!conversation) {
      return res.status(404).json({ message: 'Conversación no encontrada' });
    }
    if (
      conversation.patient_id !== senderId &&
      conversation.nutritionist_id !== senderId
    ) {
      return res.status(403).json({ message: 'No tienes acceso a esta conversación' });
    }

    const response = await fetch(`${supabaseUrl}/rest/v1/messages`, {
      method: 'POST',
      headers: createSupabaseHeaders(),
      body: JSON.stringify({
        conversation_id: conversationId,
        sender_id: senderId,
        content,
      }),
    });

    if (!response.ok) {
      const errorPayload = (await response.json().catch(() => null)) as
        | SupabaseErrorPayload
        | null;
      return res.status(500).json({
        message: 'No se pudo enviar el mensaje',
        supabaseError: errorPayload?.message || 'Unknown error',
      });
    }

    const rows = (await response.json()) as DbMessage[];
    return res.status(201).json({
      message: 'Mensaje enviado',
      messageData: rows[0] || null,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'fetch failed';
    return res.status(500).json({
      message: 'Error de red conectando con Supabase',
      supabaseError: errorMessage,
    });
  }
});

app.get('/nutritionists/:nutritionistId/availability-templates', async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }

  const { nutritionistId } = req.params;
  if (!nutritionistId) {
    return res.status(400).json({ message: 'nutritionistId es obligatorio' });
  }

  const nutritionist = await fetchUserById(nutritionistId);
  if (!nutritionist.user || nutritionist.user.user_type !== 'nutritionist') {
    return res.status(404).json({ message: 'Nutricionista no encontrado' });
  }

  try {
    const query = new URLSearchParams({
      select:
        'id,nutritionist_id,name,start_time,end_time,duration_minutes,repeat_mode,repeat_weeks,custom_weekdays,is_default,created_at,updated_at',
      nutritionist_id: `eq.${nutritionistId}`,
      order: 'created_at.desc',
    });

    const response = await fetch(
      `${supabaseUrl}/rest/v1/nutritionist_availability_templates?${query.toString()}`,
      {
        method: 'GET',
        headers: createSupabaseHeaders(),
      }
    );

    if (!response.ok) {
      const errorPayload = (await response.json().catch(() => null)) as
        | SupabaseErrorPayload
        | null;
      return res.status(500).json({
        message: 'No se pudieron obtener plantillas',
        supabaseError: errorPayload?.message || 'Unknown error',
      });
    }

    const templates = (await response.json()) as DbAvailabilityTemplate[];
    return res.status(200).json({
      message: 'Plantillas obtenidas',
      templates,
    });
  } catch (error) {
    return res.status(500).json({
      message: 'No se pudieron obtener plantillas',
      supabaseError: error instanceof Error ? error.message : 'fetch failed',
    });
  }
});

app.post('/nutritionists/:nutritionistId/availability-templates', async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }

  const { nutritionistId } = req.params;
  const body = req.body as Record<string, unknown>;
  const requesterId = normalizeOptionalString(body.requesterId);
  const name = normalizeOptionalString(body.name);
  const startTime = normalizeOptionalString(body.startTime);
  const endTime = normalizeOptionalString(body.endTime);
  const durationMinutes = parseOptionalNumber(body.durationMinutes);
  const repeatMode = normalizeOptionalString(body.repeatMode);
  const repeatWeeks = parseOptionalNumber(body.repeatWeeks);
  const customWeekdays = parseWeekdaysArray(body.customWeekdays);
  const isDefault = parseOptionalBoolean(body.isDefault);

  if (
    !nutritionistId ||
    !requesterId ||
    !name ||
    !startTime ||
    !endTime ||
    durationMinutes === 'invalid' ||
    repeatWeeks === 'invalid' ||
    customWeekdays === 'invalid' ||
    isDefault === 'invalid'
  ) {
    return res.status(400).json({
      message:
        'nutritionistId, requesterId, name, startTime, endTime, durationMinutes, repeatMode y repeatWeeks son obligatorios',
    });
  }
  if (requesterId !== nutritionistId) {
    return res.status(403).json({ message: 'Solo el nutricionista puede gestionar plantillas' });
  }
  if (!/^\d{2}:\d{2}$/.test(startTime) || !/^\d{2}:\d{2}$/.test(endTime)) {
    return res.status(400).json({ message: 'startTime y endTime deben ser HH:mm' });
  }
  if (!repeatMode || !['none', 'weekdays', 'custom'].includes(repeatMode)) {
    return res.status(400).json({ message: 'repeatMode invalido' });
  }
  if (durationMinutes === null || durationMinutes <= 0) {
    return res.status(400).json({ message: 'durationMinutes debe ser mayor a 0' });
  }
  if (repeatWeeks === null || repeatWeeks < 1 || repeatWeeks > 12) {
    return res.status(400).json({ message: 'repeatWeeks debe estar entre 1 y 12' });
  }
  if (repeatMode === 'custom' && customWeekdays.length === 0) {
    return res.status(400).json({ message: 'En modo custom debes elegir al menos un día' });
  }

  try {
    const response = await fetch(`${supabaseUrl}/rest/v1/nutritionist_availability_templates`, {
      method: 'POST',
      headers: createSupabaseHeaders(),
      body: JSON.stringify({
        nutritionist_id: nutritionistId,
        name,
        start_time: startTime,
        end_time: endTime,
        duration_minutes: durationMinutes,
        repeat_mode: repeatMode,
        repeat_weeks: repeatWeeks,
        custom_weekdays: customWeekdays,
        is_default: Boolean(isDefault),
        updated_at: new Date().toISOString(),
      }),
    });

    if (!response.ok) {
      const errorPayload = (await response.json().catch(() => null)) as
        | SupabaseErrorPayload
        | null;
      return res.status(500).json({
        message: 'No se pudo guardar plantilla',
        supabaseError: errorPayload?.message || 'Unknown error',
      });
    }

    const rows = (await response.json()) as DbAvailabilityTemplate[];
    return res.status(201).json({
      message: 'Plantilla guardada',
      template: rows[0] || null,
    });
  } catch (error) {
    return res.status(500).json({
      message: 'No se pudo guardar plantilla',
      supabaseError: error instanceof Error ? error.message : 'fetch failed',
    });
  }
});

app.patch(
  '/nutritionists/:nutritionistId/availability-templates/:templateId',
  async (req, res) => {
    if (!hasSupabaseConfig) {
      return res.status(500).json(missingConfigResponse);
    }

    const { nutritionistId, templateId } = req.params;
    const body = req.body as Record<string, unknown>;
    const requesterId = normalizeOptionalString(body.requesterId);
    const name = normalizeOptionalString(body.name);
    const startTime = normalizeOptionalString(body.startTime);
    const endTime = normalizeOptionalString(body.endTime);
    const durationMinutes = parseOptionalNumber(body.durationMinutes);
    const repeatMode = normalizeOptionalString(body.repeatMode);
    const repeatWeeks = parseOptionalNumber(body.repeatWeeks);
    const customWeekdays = parseWeekdaysArray(body.customWeekdays);
    const isDefault = parseOptionalBoolean(body.isDefault);

    if (
      !nutritionistId ||
      !templateId ||
      !requesterId ||
      !name ||
      !startTime ||
      !endTime ||
      durationMinutes === 'invalid' ||
      repeatWeeks === 'invalid' ||
      customWeekdays === 'invalid' ||
      isDefault === 'invalid'
    ) {
      return res.status(400).json({
        message:
          'nutritionistId, templateId, requesterId, name, startTime, endTime, durationMinutes, repeatMode y repeatWeeks son obligatorios',
      });
    }
    if (requesterId !== nutritionistId) {
      return res.status(403).json({ message: 'Solo el nutricionista puede editar plantillas' });
    }
    if (!/^\d{2}:\d{2}$/.test(startTime) || !/^\d{2}:\d{2}$/.test(endTime)) {
      return res.status(400).json({ message: 'startTime y endTime deben ser HH:mm' });
    }
    if (!repeatMode || !['none', 'weekdays', 'custom'].includes(repeatMode)) {
      return res.status(400).json({ message: 'repeatMode invalido' });
    }
    if (durationMinutes === null || durationMinutes <= 0) {
      return res.status(400).json({ message: 'durationMinutes debe ser mayor a 0' });
    }
    if (repeatWeeks === null || repeatWeeks < 1 || repeatWeeks > 12) {
      return res.status(400).json({ message: 'repeatWeeks debe estar entre 1 y 12' });
    }
    if (repeatMode === 'custom' && customWeekdays.length === 0) {
      return res.status(400).json({ message: 'En modo custom debes elegir al menos un día' });
    }

    try {
      const payload: Record<string, unknown> = {
        name,
        start_time: startTime,
        end_time: endTime,
        duration_minutes: durationMinutes,
        repeat_mode: repeatMode,
        repeat_weeks: repeatWeeks,
        custom_weekdays: customWeekdays,
        updated_at: new Date().toISOString(),
      };
      if (isDefault !== null) {
        payload.is_default = isDefault;
      }

      const response = await fetch(
        `${supabaseUrl}/rest/v1/nutritionist_availability_templates?id=eq.${templateId}&nutritionist_id=eq.${nutritionistId}`,
        {
          method: 'PATCH',
          headers: createSupabaseHeaders(),
          body: JSON.stringify(payload),
        }
      );

      if (!response.ok) {
        const errorPayload = (await response.json().catch(() => null)) as
          | SupabaseErrorPayload
          | null;
        return res.status(500).json({
          message: 'No se pudo actualizar plantilla',
          supabaseError: errorPayload?.message || 'Unknown error',
        });
      }

      const rows = (await response.json()) as DbAvailabilityTemplate[];
      return res.status(200).json({
        message: 'Plantilla actualizada',
        template: rows[0] || null,
      });
    } catch (error) {
      return res.status(500).json({
        message: 'No se pudo actualizar plantilla',
        supabaseError: error instanceof Error ? error.message : 'fetch failed',
      });
    }
  }
);

app.delete('/nutritionists/:nutritionistId/availability-templates/:templateId', async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }

  const { nutritionistId, templateId } = req.params;
  const body = req.body as Record<string, unknown>;
  const requesterId =
    normalizeOptionalString(body?.requesterId) ||
    normalizeOptionalString(req.query.requesterId as string | undefined);

  if (!nutritionistId || !templateId || !requesterId) {
    return res.status(400).json({
      message: 'nutritionistId, templateId y requesterId son obligatorios',
    });
  }
  if (requesterId !== nutritionistId) {
    return res.status(403).json({ message: 'Solo el nutricionista puede eliminar plantillas' });
  }

  try {
    const response = await fetch(
      `${supabaseUrl}/rest/v1/nutritionist_availability_templates?id=eq.${templateId}&nutritionist_id=eq.${nutritionistId}`,
      {
        method: 'DELETE',
        headers: createSupabaseHeaders(),
      }
    );

    if (!response.ok) {
      const errorPayload = (await response.json().catch(() => null)) as
        | SupabaseErrorPayload
        | null;
      return res.status(500).json({
        message: 'No se pudo eliminar plantilla',
        supabaseError: errorPayload?.message || 'Unknown error',
      });
    }

    return res.status(200).json({ message: 'Plantilla eliminada' });
  } catch (error) {
    return res.status(500).json({
      message: 'No se pudo eliminar plantilla',
      supabaseError: error instanceof Error ? error.message : 'fetch failed',
    });
  }
});

app.get('/nutritionists/:nutritionistId/availability', async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }

  const { nutritionistId } = req.params;
  if (!nutritionistId) {
    return res.status(400).json({ message: 'nutritionistId es obligatorio' });
  }

  try {
    const query = new URLSearchParams({
      select:
        'id,nutritionist_id,start_time,end_time,location_name,location_address,location_latitude,location_longitude,is_booked,appointment_id,created_at',
      nutritionist_id: `eq.${nutritionistId}`,
      order: 'start_time.asc',
    });

    const response = await fetch(
      `${supabaseUrl}/rest/v1/nutritionist_availability?${query.toString()}`,
      {
        method: 'GET',
        headers: createSupabaseHeaders(),
      }
    );

    if (!response.ok) {
      const errorPayload = (await response.json().catch(() => null)) as
        | SupabaseErrorPayload
        | null;
      return res.status(500).json({
        message: 'No se pudo obtener disponibilidad',
        supabaseError: errorPayload?.message || 'Unknown error',
      });
    }

    const slots = (await response.json()) as DbAvailabilitySlot[];
    const availableOnly = slots.filter(
      (slot) => !slot.is_booked && new Date(slot.start_time).getTime() > Date.now()
    );

    return res.status(200).json({
      message: 'Disponibilidad obtenida',
      slots: availableOnly,
    });
  } catch (error) {
    return res.status(500).json({
      message: 'No se pudo obtener disponibilidad',
      supabaseError: error instanceof Error ? error.message : 'fetch failed',
    });
  }
});

app.post('/nutritionists/:nutritionistId/availability', async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }

  const { nutritionistId } = req.params;
  const body = req.body as Record<string, unknown>;
  const requesterId = normalizeOptionalString(body.requesterId);
  const startTime = parseIsoDateTime(body.startTime);
  const endTime = parseIsoDateTime(body.endTime);
  const locationName = normalizeOptionalString(body.locationName);
  const locationAddress = normalizeOptionalString(body.locationAddress);
  const locationLatitude = parseOptionalCoordinate(body.locationLatitude);
  const locationLongitude = parseOptionalCoordinate(body.locationLongitude);

  if (
    !nutritionistId ||
    !requesterId ||
    !startTime ||
    !endTime ||
    locationLatitude === 'invalid' ||
    locationLongitude === 'invalid'
  ) {
    return res.status(400).json({
      message: 'nutritionistId, requesterId, startTime y endTime son obligatorios',
    });
  }
  if (requesterId !== nutritionistId) {
    return res.status(403).json({ message: 'Solo el nutricionista puede crear su disponibilidad' });
  }
  if (!isFutureIso(startTime) || new Date(endTime) <= new Date(startTime)) {
    return res.status(400).json({ message: 'Rango horario inválido' });
  }

  const nutritionist = await fetchUserById(nutritionistId);
  if (!nutritionist.user || nutritionist.user.user_type !== 'nutritionist') {
    return res.status(404).json({ message: 'Nutricionista no encontrado' });
  }

  const resolvedLocationAddress = locationAddress || nutritionist.user.address;
  let resolvedLocationLatitude = locationLatitude;
  let resolvedLocationLongitude = locationLongitude;
  if (
    (resolvedLocationLatitude === null || resolvedLocationLongitude === null) &&
    resolvedLocationAddress
  ) {
    const geocoded = await geocodeAddress(resolvedLocationAddress);
    resolvedLocationLatitude = geocoded.latitude;
    resolvedLocationLongitude = geocoded.longitude;
  }

  try {
    const response = await fetch(`${supabaseUrl}/rest/v1/nutritionist_availability`, {
      method: 'POST',
      headers: createSupabaseHeaders(),
      body: JSON.stringify({
        nutritionist_id: nutritionistId,
        start_time: startTime,
        end_time: endTime,
        location_name: locationName || 'Consultorio',
        location_address: resolvedLocationAddress,
        location_latitude: resolvedLocationLatitude,
        location_longitude: resolvedLocationLongitude,
        is_booked: false,
      }),
    });

    if (!response.ok) {
      const errorPayload = (await response.json().catch(() => null)) as
        | SupabaseErrorPayload
        | null;
      return res.status(500).json({
        message: 'No se pudo crear bloque de disponibilidad',
        supabaseError: errorPayload?.message || 'Unknown error',
      });
    }

    const rows = (await response.json()) as DbAvailabilitySlot[];
    return res.status(201).json({
      message: 'Bloque creado',
      slot: rows[0] || null,
    });
  } catch (error) {
    return res.status(500).json({
      message: 'No se pudo crear disponibilidad',
      supabaseError: error instanceof Error ? error.message : 'fetch failed',
    });
  }
});

app.patch('/nutritionists/:nutritionistId/availability/:slotId', async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }

  const { nutritionistId, slotId } = req.params;
  const body = req.body as Record<string, unknown>;
  const requesterId = normalizeOptionalString(body.requesterId);
  const hasStartTime = Object.prototype.hasOwnProperty.call(body, 'startTime');
  const hasEndTime = Object.prototype.hasOwnProperty.call(body, 'endTime');
  const hasLocationName = Object.prototype.hasOwnProperty.call(body, 'locationName');
  const hasLocationAddress = Object.prototype.hasOwnProperty.call(body, 'locationAddress');
  const hasLocationLatitude = Object.prototype.hasOwnProperty.call(body, 'locationLatitude');
  const hasLocationLongitude = Object.prototype.hasOwnProperty.call(body, 'locationLongitude');

  const parsedStartTime = hasStartTime ? parseIsoDateTime(body.startTime) : null;
  const parsedEndTime = hasEndTime ? parseIsoDateTime(body.endTime) : null;
  const parsedLatitude = hasLocationLatitude
    ? parseOptionalCoordinate(body.locationLatitude)
    : null;
  const parsedLongitude = hasLocationLongitude
    ? parseOptionalCoordinate(body.locationLongitude)
    : null;

  if (!nutritionistId || !slotId || !requesterId) {
    return res.status(400).json({
      message: 'nutritionistId, slotId y requesterId son obligatorios',
    });
  }
  if (requesterId !== nutritionistId) {
    return res.status(403).json({ message: 'Solo el nutricionista puede editar su disponibilidad' });
  }
  if (hasStartTime && !parsedStartTime) {
    return res.status(400).json({ message: 'startTime inválido' });
  }
  if (hasEndTime && !parsedEndTime) {
    return res.status(400).json({ message: 'endTime inválido' });
  }
  if (parsedLatitude === 'invalid' || parsedLongitude === 'invalid') {
    return res.status(400).json({ message: 'Coordenadas inválidas' });
  }

  const slotResult = await fetchAvailabilitySlotById(slotId);
  if (slotResult.error) {
    return res.status(500).json({
      message: 'No se pudo obtener bloque',
      supabaseError: slotResult.error,
    });
  }
  const slot = slotResult.slot;
  if (!slot || slot.nutritionist_id !== nutritionistId) {
    return res.status(404).json({ message: 'Bloque no encontrado' });
  }
  if (slot.is_booked) {
    return res.status(409).json({ message: 'No se puede editar un bloque reservado' });
  }

  const nextStart = parsedStartTime || slot.start_time;
  const nextEnd = parsedEndTime || slot.end_time;
  if (!isFutureIso(nextStart) || new Date(nextEnd) <= new Date(nextStart)) {
    return res.status(400).json({ message: 'Rango horario inválido' });
  }

  const nextLocationName = hasLocationName
    ? normalizeOptionalString(body.locationName) || 'Consultorio'
    : slot.location_name || 'Consultorio';
  const nextLocationAddress = hasLocationAddress
    ? normalizeOptionalString(body.locationAddress)
    : slot.location_address;

  let nextLocationLatitude = hasLocationLatitude ? parsedLatitude : slot.location_latitude;
  let nextLocationLongitude = hasLocationLongitude ? parsedLongitude : slot.location_longitude;

  if (
    (nextLocationLatitude === null || nextLocationLongitude === null) &&
    nextLocationAddress
  ) {
    const geocoded = await geocodeAddress(nextLocationAddress);
    nextLocationLatitude = geocoded.latitude;
    nextLocationLongitude = geocoded.longitude;
  }

  try {
    const response = await fetch(`${supabaseUrl}/rest/v1/nutritionist_availability?id=eq.${slotId}`, {
      method: 'PATCH',
      headers: createSupabaseHeaders(),
      body: JSON.stringify({
        start_time: nextStart,
        end_time: nextEnd,
        location_name: nextLocationName,
        location_address: nextLocationAddress,
        location_latitude: nextLocationLatitude,
        location_longitude: nextLocationLongitude,
      }),
    });

    if (!response.ok) {
      const errorPayload = (await response.json().catch(() => null)) as
        | SupabaseErrorPayload
        | null;
      return res.status(500).json({
        message: 'No se pudo editar bloque',
        supabaseError: errorPayload?.message || 'Unknown error',
      });
    }

    const rows = (await response.json()) as DbAvailabilitySlot[];
    return res.status(200).json({
      message: 'Bloque actualizado',
      slot: rows[0] || null,
    });
  } catch (error) {
    return res.status(500).json({
      message: 'No se pudo editar disponibilidad',
      supabaseError: error instanceof Error ? error.message : 'fetch failed',
    });
  }
});

app.delete('/nutritionists/:nutritionistId/availability/:slotId', async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }

  const { nutritionistId, slotId } = req.params;
  const body = req.body as Record<string, unknown>;
  const requesterId =
    normalizeOptionalString(body?.requesterId) ||
    normalizeOptionalString(req.query.requesterId as string | undefined);

  if (!nutritionistId || !slotId || !requesterId) {
    return res.status(400).json({
      message: 'nutritionistId, slotId y requesterId son obligatorios',
    });
  }
  if (requesterId !== nutritionistId) {
    return res.status(403).json({ message: 'Solo el nutricionista puede eliminar su disponibilidad' });
  }

  const slotResult = await fetchAvailabilitySlotById(slotId);
  if (slotResult.error) {
    return res.status(500).json({
      message: 'No se pudo obtener bloque',
      supabaseError: slotResult.error,
    });
  }
  const slot = slotResult.slot;
  if (!slot || slot.nutritionist_id !== nutritionistId) {
    return res.status(404).json({ message: 'Bloque no encontrado' });
  }
  if (slot.is_booked) {
    return res.status(409).json({ message: 'No se puede eliminar un bloque reservado' });
  }

  try {
    const response = await fetch(`${supabaseUrl}/rest/v1/nutritionist_availability?id=eq.${slotId}`, {
      method: 'DELETE',
      headers: createSupabaseHeaders(),
    });

    if (!response.ok) {
      const errorPayload = (await response.json().catch(() => null)) as
        | SupabaseErrorPayload
        | null;
      return res.status(500).json({
        message: 'No se pudo eliminar bloque',
        supabaseError: errorPayload?.message || 'Unknown error',
      });
    }

    return res.status(200).json({ message: 'Bloque eliminado' });
  } catch (error) {
    return res.status(500).json({
      message: 'No se pudo eliminar disponibilidad',
      supabaseError: error instanceof Error ? error.message : 'fetch failed',
    });
  }
});

app.post('/appointments', async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }

  const body = req.body as Record<string, unknown>;
  const patientId = normalizeOptionalString(body.patientId);
  const nutritionistId = normalizeOptionalString(body.nutritionistId);
  const slotId = normalizeOptionalString(body.slotId);

  if (!patientId || !nutritionistId || !slotId) {
    return res.status(400).json({
      message: 'patientId, nutritionistId y slotId son obligatorios',
    });
  }

  const patient = await fetchUserById(patientId);
  if (!patient.user || patient.user.user_type !== 'patient') {
    return res.status(404).json({ message: 'Paciente no encontrado' });
  }

  const nutritionist = await fetchUserById(nutritionistId);
  if (!nutritionist.user || nutritionist.user.user_type !== 'nutritionist') {
    return res.status(404).json({ message: 'Nutricionista no encontrado' });
  }

  const matchResult = await fetchMatchedNutritionistIdsForPatient(patientId);
  if (matchResult.error) {
    return res.status(500).json({
      message: 'No se pudo validar el match',
      supabaseError: matchResult.error,
    });
  }
  if (!matchResult.nutritionistIds.has(nutritionistId)) {
    return res.status(403).json({
      message: 'Debes tener match aceptado con este nutricionista para agendar un turno',
    });
  }

  const slotResult = await fetchAvailabilitySlotById(slotId);
  if (slotResult.error) {
    return res.status(500).json({
      message: 'No se pudo validar el bloque horario',
      supabaseError: slotResult.error,
    });
  }
  const slot = slotResult.slot;
  if (!slot || slot.nutritionist_id !== nutritionistId || slot.is_booked) {
    return res.status(400).json({ message: 'Bloque no disponible' });
  }

  try {
    const appointmentResponse = await fetch(`${supabaseUrl}/rest/v1/appointments`, {
      method: 'POST',
      headers: createSupabaseHeaders(),
      body: JSON.stringify({
        patient_id: patientId,
        nutritionist_id: nutritionistId,
        slot_id: slotId,
        start_time: slot.start_time,
        end_time: slot.end_time,
        status: 'scheduled',
      }),
    });

    if (!appointmentResponse.ok) {
      const errorPayload = (await appointmentResponse.json().catch(() => null)) as
        | SupabaseErrorPayload
        | null;
      return res.status(500).json({
        message: 'No se pudo crear el turno',
        supabaseError: errorPayload?.message || 'Unknown error',
      });
    }

    const createdRows = (await appointmentResponse.json()) as DbAppointment[];
    const appointment = createdRows[0];
    if (!appointment) {
      return res.status(500).json({ message: 'No se pudo confirmar turno' });
    }

    await fetch(`${supabaseUrl}/rest/v1/nutritionist_availability?id=eq.${slotId}`, {
      method: 'PATCH',
      headers: createSupabaseHeaders(),
      body: JSON.stringify({
        is_booked: true,
        appointment_id: appointment.id,
      }),
    });

    await scheduleAppointmentReminder(patientId, appointment.id, appointment.start_time);

    const whatsappMessage = buildAppointmentWhatsAppMessage({
      patientName: patient.user.name,
      nutritionistName: nutritionist.user.name,
      startIso: appointment.start_time,
      endIso: appointment.end_time,
      locationName: slot.location_name,
      locationAddress: slot.location_address,
    });
    const whatsappToNutritionistUrl = buildWhatsAppUrl(nutritionist.user.phone, whatsappMessage);
    const whatsappToPatientUrl = buildWhatsAppUrl(patient.user.phone, whatsappMessage);

    return res.status(201).json({
      message: 'Turno reservado',
      appointment,
      whatsapp: {
        message: whatsappMessage,
        toNutritionistUrl: whatsappToNutritionistUrl,
        toPatientUrl: whatsappToPatientUrl,
      },
    });
  } catch (error) {
    return res.status(500).json({
      message: 'No se pudo reservar turno',
      supabaseError: error instanceof Error ? error.message : 'fetch failed',
    });
  }
});

app.get('/appointments', async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }

  const userId = typeof req.query.userId === 'string' ? req.query.userId : '';
  if (!userId) {
    return res.status(400).json({ message: 'userId es obligatorio' });
  }

  try {
    const query = new URLSearchParams({
      select:
        'id,patient_id,nutritionist_id,slot_id,start_time,end_time,status,cancelled_at,created_at,updated_at',
      or: `(patient_id.eq.${userId},nutritionist_id.eq.${userId})`,
      order: 'start_time.asc',
    });

    const response = await fetch(`${supabaseUrl}/rest/v1/appointments?${query.toString()}`, {
      method: 'GET',
      headers: createSupabaseHeaders(),
    });

    if (!response.ok) {
      const errorPayload = (await response.json().catch(() => null)) as
        | SupabaseErrorPayload
        | null;
      return res.status(500).json({
        message: 'No se pudieron obtener turnos',
        supabaseError: errorPayload?.message || 'Unknown error',
      });
    }

    const appointments = (await response.json()) as DbAppointment[];
    const peerIds = Array.from(
      new Set(
        appointments.flatMap((item) => [item.patient_id, item.nutritionist_id]).filter((id) => id !== userId)
      )
    );
    const usersResult = await fetchUsersByIds(peerIds);
    const usersMap = new Map(usersResult.users.map((u) => [u.id, mapDbUserToUser(u)]));

    return res.status(200).json({
      message: 'Turnos obtenidos',
      appointments: appointments.map((appointment) => ({
        ...appointment,
        patient: usersMap.get(appointment.patient_id) || null,
        nutritionist: usersMap.get(appointment.nutritionist_id) || null,
      })),
    });
  } catch (error) {
    return res.status(500).json({
      message: 'No se pudieron obtener turnos',
      supabaseError: error instanceof Error ? error.message : 'fetch failed',
    });
  }
});

app.post('/appointments/:appointmentId/cancel', async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }

  const { appointmentId } = req.params;
  const body = req.body as Record<string, unknown>;
  const userId = normalizeOptionalString(body.userId);

  if (!appointmentId || !userId) {
    return res.status(400).json({ message: 'appointmentId y userId son obligatorios' });
  }

  const appointmentResult = await fetchAppointmentById(appointmentId);
  if (appointmentResult.error) {
    return res.status(500).json({
      message: 'No se pudo obtener el turno',
      supabaseError: appointmentResult.error,
    });
  }
  const appointment = appointmentResult.appointment;
  if (!appointment) {
    return res.status(404).json({ message: 'Turno no encontrado' });
  }
  if (appointment.patient_id !== userId && appointment.nutritionist_id !== userId) {
    return res.status(403).json({ message: 'No tienes permiso para cancelar este turno' });
  }
  if (appointment.status === 'cancelled') {
    return res.status(400).json({ message: 'El turno ya está cancelado' });
  }

  try {
    await fetch(`${supabaseUrl}/rest/v1/appointments?id=eq.${appointmentId}`, {
      method: 'PATCH',
      headers: createSupabaseHeaders(),
      body: JSON.stringify({
        status: 'cancelled',
        cancelled_at: new Date().toISOString(),
      }),
    });

    await fetch(`${supabaseUrl}/rest/v1/nutritionist_availability?id=eq.${appointment.slot_id}`, {
      method: 'PATCH',
      headers: createSupabaseHeaders(),
      body: JSON.stringify({
        is_booked: false,
        appointment_id: null,
      }),
    });

    await fetch(
      `${supabaseUrl}/rest/v1/notifications?appointment_id=eq.${appointmentId}&type=eq.appointment_reminder`,
      {
        method: 'DELETE',
        headers: createSupabaseHeaders(),
      }
    );

    return res.status(200).json({ message: 'Turno cancelado' });
  } catch (error) {
    return res.status(500).json({
      message: 'No se pudo cancelar el turno',
      supabaseError: error instanceof Error ? error.message : 'fetch failed',
    });
  }
});

app.post('/appointments/:appointmentId/reschedule', async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }

  const { appointmentId } = req.params;
  const body = req.body as Record<string, unknown>;
  const userId = normalizeOptionalString(body.userId);
  const newSlotId = normalizeOptionalString(body.newSlotId);

  if (!appointmentId || !userId || !newSlotId) {
    return res.status(400).json({
      message: 'appointmentId, userId y newSlotId son obligatorios',
    });
  }

  const appointmentResult = await fetchAppointmentById(appointmentId);
  if (appointmentResult.error) {
    return res.status(500).json({
      message: 'No se pudo obtener el turno',
      supabaseError: appointmentResult.error,
    });
  }
  const appointment = appointmentResult.appointment;
  if (!appointment) {
    return res.status(404).json({ message: 'Turno no encontrado' });
  }
  if (appointment.patient_id !== userId && appointment.nutritionist_id !== userId) {
    return res.status(403).json({ message: 'No tienes permiso para reprogramar este turno' });
  }
  if (appointment.status === 'cancelled') {
    return res.status(400).json({ message: 'No se puede reprogramar un turno cancelado' });
  }

  const newSlotResult = await fetchAvailabilitySlotById(newSlotId);
  if (newSlotResult.error) {
    return res.status(500).json({
      message: 'No se pudo validar el nuevo bloque',
      supabaseError: newSlotResult.error,
    });
  }
  const newSlot = newSlotResult.slot;
  if (!newSlot || newSlot.is_booked) {
    return res.status(400).json({ message: 'Nuevo bloque no disponible' });
  }
  if (newSlot.nutritionist_id !== appointment.nutritionist_id) {
    return res.status(400).json({ message: 'El nuevo bloque debe ser del mismo nutricionista' });
  }

  try {
    await fetch(`${supabaseUrl}/rest/v1/nutritionist_availability?id=eq.${appointment.slot_id}`, {
      method: 'PATCH',
      headers: createSupabaseHeaders(),
      body: JSON.stringify({
        is_booked: false,
        appointment_id: null,
      }),
    });

    await fetch(`${supabaseUrl}/rest/v1/nutritionist_availability?id=eq.${newSlot.id}`, {
      method: 'PATCH',
      headers: createSupabaseHeaders(),
      body: JSON.stringify({
        is_booked: true,
        appointment_id: appointment.id,
      }),
    });

    const updateResponse = await fetch(`${supabaseUrl}/rest/v1/appointments?id=eq.${appointment.id}`, {
      method: 'PATCH',
      headers: createSupabaseHeaders(),
      body: JSON.stringify({
        slot_id: newSlot.id,
        start_time: newSlot.start_time,
        end_time: newSlot.end_time,
        status: 'rescheduled',
        cancelled_at: null,
      }),
    });

    if (!updateResponse.ok) {
      const errorPayload = (await updateResponse.json().catch(() => null)) as
        | SupabaseErrorPayload
        | null;
      return res.status(500).json({
        message: 'No se pudo reprogramar',
        supabaseError: errorPayload?.message || 'Unknown error',
      });
    }

    await scheduleAppointmentReminder(
      appointment.patient_id,
      appointment.id,
      newSlot.start_time
    );

    const updatedRows = (await updateResponse.json()) as DbAppointment[];
    return res.status(200).json({
      message: 'Turno reprogramado',
      appointment: updatedRows[0] || null,
    });
  } catch (error) {
    return res.status(500).json({
      message: 'No se pudo reprogramar',
      supabaseError: error instanceof Error ? error.message : 'fetch failed',
    });
  }
});

app.get('/notifications/:userId', async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }

  const { userId } = req.params;
  if (!userId) {
    return res.status(400).json({ message: 'userId es obligatorio' });
  }

  try {
    const nowIso = new Date().toISOString();

    await fetch(
      `${supabaseUrl}/rest/v1/notifications?user_id=eq.${userId}&delivered_at=is.null&scheduled_for=lte.${encodeURIComponent(
        nowIso
      )}`,
      {
        method: 'PATCH',
        headers: createSupabaseHeaders(),
        body: JSON.stringify({ delivered_at: nowIso }),
      }
    );

    const query = new URLSearchParams({
      select:
        'id,user_id,appointment_id,type,title,message,scheduled_for,delivered_at,is_read,created_at',
      user_id: `eq.${userId}`,
      order: 'scheduled_for.desc',
    });

    const response = await fetch(`${supabaseUrl}/rest/v1/notifications?${query.toString()}`, {
      method: 'GET',
      headers: createSupabaseHeaders(),
    });

    if (!response.ok) {
      const errorPayload = (await response.json().catch(() => null)) as
        | SupabaseErrorPayload
        | null;
      return res.status(500).json({
        message: 'No se pudieron obtener notificaciones',
        supabaseError: errorPayload?.message || 'Unknown error',
      });
    }

    const rows = (await response.json()) as DbNotification[];
    const hydratedRows = rows.map((notification) => {
      if (notification.type !== 'inventory_expiry') {
        return notification;
      }
      return {
        ...notification,
        message: stripInventoryNotificationMarker(notification.message),
      };
    });
    return res.status(200).json({
      message: 'Notificaciones obtenidas',
      notifications: hydratedRows,
    });
  } catch (error) {
    return res.status(500).json({
      message: 'No se pudieron obtener notificaciones',
      supabaseError: error instanceof Error ? error.message : 'fetch failed',
    });
  }
});

app.post('/dev/geocode/nutritionists', async (req, res) => {
  if (!isDevRequestAuthorized(req)) {
    return res.status(403).json({
      message:
        'Ruta de desarrollo protegida. Requiere NODE_ENV=development y header x-dev-token válido',
    });
  }

  try {
    const query = new URLSearchParams({
      select: 'id,address,latitude,longitude',
      user_type: 'eq.nutritionist',
    });

    const response = await fetch(`${supabaseUrl}/rest/v1/app_users?${query.toString()}`, {
      method: 'GET',
      headers: createSupabaseHeaders(),
    });

    if (!response.ok) {
      const errorPayload = (await response.json().catch(() => null)) as
        | SupabaseErrorPayload
        | null;
      return res.status(500).json({
        message: 'No se pudo obtener nutricionistas',
        supabaseError: errorPayload?.message || 'Unknown error',
      });
    }

    const users = (await response.json()) as Array<{
      id: string;
      address: string | null;
      latitude: number | null;
      longitude: number | null;
    }>;

    let updated = 0;
    let skipped = 0;
    for (const user of users) {
      if (user.latitude !== null && user.longitude !== null) {
        skipped += 1;
        continue;
      }

      const geocoded = await geocodeAddress(user.address);
      if (geocoded.latitude === null || geocoded.longitude === null) {
        skipped += 1;
        continue;
      }

      const patchResponse = await fetch(`${supabaseUrl}/rest/v1/app_users?id=eq.${user.id}`, {
        method: 'PATCH',
        headers: createSupabaseHeaders(),
        body: JSON.stringify({
          latitude: geocoded.latitude,
          longitude: geocoded.longitude,
        }),
      });

      if (patchResponse.ok) {
        updated += 1;
      } else {
        skipped += 1;
      }
    }

    return res.status(200).json({
      message: 'Geocoding ejecutado',
      updated,
      skipped,
      total: users.length,
    });
  } catch (error) {
    return res.status(500).json({
      message: 'No se pudo ejecutar geocoding masivo',
      supabaseError: error instanceof Error ? error.message : 'fetch failed',
    });
  }
});

app.post('/dev/seed', async (req, res) => {
  if (!isDevRequestAuthorized(req)) {
    return res.status(403).json({
      message:
        'Ruta de desarrollo protegida. Requiere NODE_ENV=development y header x-dev-token válido',
    });
  }

  const demoPasswordHash =
    '8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92';

  const patients = [
    {
      id: '10000000-0000-0000-0000-000000000001',
      name: 'Lucia Gomez',
      email: 'lucia.paciente@example.com',
      password_hash: demoPasswordHash,
      user_type: 'patient',
      age: 31,
      gender: 'Femenino',
      address: 'Palermo, CABA',
      phone: '+54 11 5555-1111',
      dietary_preferences: 'Celíaco, sin lactosa',
      diseases: 'Hipotiroidismo',
      search_goal: 'Bajar grasa y mejorar hábitos',
      latitude: -34.5885,
      longitude: -58.4305,
    },
    {
      id: '10000000-0000-0000-0000-000000000002',
      name: 'Martin Diaz',
      email: 'martin.paciente@example.com',
      password_hash: demoPasswordHash,
      user_type: 'patient',
      age: 42,
      gender: 'Masculino',
      address: 'Rosario, Santa Fe',
      phone: '+54 341 555-2222',
      dietary_preferences: 'Vegano',
      diseases: 'Diabetes tipo 2',
      search_goal: 'Control de glucosa y energía',
      latitude: -32.9442,
      longitude: -60.6505,
    },
  ];

  const nutritionists = [
    {
      id: '20000000-0000-0000-0000-000000000001',
      name: 'Valentina Suárez',
      email: 'valentina.nutri@example.com',
      password_hash: demoPasswordHash,
      user_type: 'nutritionist',
      age: 36,
      gender: 'Femenino',
      address: 'Recoleta, CABA',
      degree: 'Lic. en Nutrición (UBA)',
      specialty: 'Nutrición clínica',
      services_offered: [
        'Planes de alimentación',
        'Bioimpedancia',
        'Antropometría',
        'Seguimiento online',
      ],
      accepts_insurance: true,
      insurance_options: ['OSDE', 'Swiss Medical', 'Medife'],
      consultation_price: 30000,
      latitude: -34.5875,
      longitude: -58.3974,
    },
    {
      id: '20000000-0000-0000-0000-000000000002',
      name: 'Santiago Herrera',
      email: 'santiago.nutri@example.com',
      password_hash: demoPasswordHash,
      user_type: 'nutritionist',
      age: 40,
      gender: 'Masculino',
      address: 'Nuñez, CABA',
      degree: 'Lic. en Nutrición (UNLP)',
      specialty: 'Nutrición deportiva',
      services_offered: [
        'Planes de alimentación',
        'Rutinas deportivas',
        'Antropometría',
        'Talleres grupales',
      ],
      accepts_insurance: true,
      insurance_options: ['OSDE', 'Galeno', 'Sancor Salud'],
      consultation_price: 38000,
      latitude: -34.5453,
      longitude: -58.4637,
    },
    {
      id: '20000000-0000-0000-0000-000000000003',
      name: 'Carla Mendez',
      email: 'carla.nutri@example.com',
      password_hash: demoPasswordHash,
      user_type: 'nutritionist',
      age: 34,
      gender: 'Femenino',
      address: 'La Plata, Buenos Aires',
      degree: 'Lic. en Nutrición (UNC)',
      specialty: 'Nutrición funcional',
      services_offered: [
        'Planes de alimentación',
        'Educación alimentaria',
        'Seguimiento online',
      ],
      accepts_insurance: false,
      insurance_options: ['Solo particular'],
      consultation_price: 25000,
      latitude: -34.9205,
      longitude: -57.9536,
    },
  ];

  const invitations = [
    {
      id: '30000000-0000-0000-0000-000000000001',
      patient_id: '10000000-0000-0000-0000-000000000001',
      nutritionist_id: '20000000-0000-0000-0000-000000000001',
      status: 'pending',
    },
    {
      id: '30000000-0000-0000-0000-000000000002',
      patient_id: '10000000-0000-0000-0000-000000000002',
      nutritionist_id: '20000000-0000-0000-0000-000000000002',
      status: 'accepted',
      responded_at: new Date(Date.now() - 1000 * 60 * 60 * 20).toISOString(),
    },
    {
      id: '30000000-0000-0000-0000-000000000003',
      patient_id: '10000000-0000-0000-0000-000000000001',
      nutritionist_id: '20000000-0000-0000-0000-000000000003',
      status: 'accepted',
      responded_at: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
    },
  ];

  const conversations = [
    {
      id: '40000000-0000-0000-0000-000000000001',
      patient_id: '10000000-0000-0000-0000-000000000002',
      nutritionist_id: '20000000-0000-0000-0000-000000000002',
    },
    {
      id: '40000000-0000-0000-0000-000000000002',
      patient_id: '10000000-0000-0000-0000-000000000001',
      nutritionist_id: '20000000-0000-0000-0000-000000000003',
    },
  ];

  const messages = [
    {
      id: '50000000-0000-0000-0000-000000000001',
      conversation_id: '40000000-0000-0000-0000-000000000001',
      sender_id: '10000000-0000-0000-0000-000000000002',
      content: 'Hola Santiago, me gustaría mejorar mi plan para diabetes.',
    },
    {
      id: '50000000-0000-0000-0000-000000000002',
      conversation_id: '40000000-0000-0000-0000-000000000001',
      sender_id: '20000000-0000-0000-0000-000000000002',
      content: 'Perfecto Martin, armemos una estrategia de comidas semanales.',
    },
    {
      id: '50000000-0000-0000-0000-000000000003',
      conversation_id: '40000000-0000-0000-0000-000000000002',
      sender_id: '10000000-0000-0000-0000-000000000001',
      content: 'Hola Carla, busco opciones sin gluten para oficina.',
    },
    {
      id: '50000000-0000-0000-0000-000000000004',
      conversation_id: '40000000-0000-0000-0000-000000000002',
      sender_id: '20000000-0000-0000-0000-000000000003',
      content: 'Genial, te comparto un esquema práctico en 3 pasos.',
    },
  ];

  const availability = [
    {
      id: '70000000-0000-0000-0000-000000000001',
      nutritionist_id: '20000000-0000-0000-0000-000000000001',
      start_time: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
      end_time: new Date(Date.now() + (2 * 24 * 60 * 60 + 45 * 60) * 1000).toISOString(),
      location_name: 'Consultorio Recoleta',
      location_address: 'Recoleta, CABA',
      location_latitude: -34.5875,
      location_longitude: -58.3974,
      is_booked: false,
      appointment_id: null,
    },
    {
      id: '70000000-0000-0000-0000-000000000002',
      nutritionist_id: '20000000-0000-0000-0000-000000000002',
      start_time: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
      end_time: new Date(Date.now() + (3 * 24 * 60 * 60 + 45 * 60) * 1000).toISOString(),
      location_name: 'Consultorio Núñez',
      location_address: 'Nuñez, CABA',
      location_latitude: -34.5453,
      location_longitude: -58.4637,
      is_booked: true,
      appointment_id: '60000000-0000-0000-0000-000000000001',
    },
    {
      id: '70000000-0000-0000-0000-000000000003',
      nutritionist_id: '20000000-0000-0000-0000-000000000002',
      start_time: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000).toISOString(),
      end_time: new Date(Date.now() + (4 * 24 * 60 * 60 + 45 * 60) * 1000).toISOString(),
      location_name: 'Consultorio Centro',
      location_address: 'Microcentro, CABA',
      location_latitude: -34.6037,
      location_longitude: -58.3816,
      is_booked: false,
      appointment_id: null,
    },
    {
      id: '70000000-0000-0000-0000-000000000004',
      nutritionist_id: '20000000-0000-0000-0000-000000000003',
      start_time: new Date(Date.now() + (2 * 24 * 60 * 60 + 3 * 60 * 60) * 1000).toISOString(),
      end_time: new Date(Date.now() + (2 * 24 * 60 * 60 + 3 * 60 * 60 + 45 * 60) * 1000).toISOString(),
      location_name: 'Consultorio La Plata',
      location_address: 'La Plata, Buenos Aires',
      location_latitude: -34.9205,
      location_longitude: -57.9536,
      is_booked: true,
      appointment_id: '60000000-0000-0000-0000-000000000002',
    },
    {
      id: '70000000-0000-0000-0000-000000000005',
      nutritionist_id: '20000000-0000-0000-0000-000000000003',
      start_time: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
      end_time: new Date(Date.now() + (5 * 24 * 60 * 60 + 45 * 60) * 1000).toISOString(),
      location_name: 'Consultorio Gonnet',
      location_address: 'Gonnet, Buenos Aires',
      location_latitude: -34.8895,
      location_longitude: -58.0072,
      is_booked: false,
      appointment_id: null,
    },
  ];

  const appointments = [
    {
      id: '60000000-0000-0000-0000-000000000001',
      patient_id: '10000000-0000-0000-0000-000000000002',
      nutritionist_id: '20000000-0000-0000-0000-000000000002',
      slot_id: '70000000-0000-0000-0000-000000000002',
      start_time: availability[1].start_time,
      end_time: availability[1].end_time,
      status: 'scheduled',
    },
    {
      id: '60000000-0000-0000-0000-000000000002',
      patient_id: '10000000-0000-0000-0000-000000000001',
      nutritionist_id: '20000000-0000-0000-0000-000000000003',
      slot_id: '70000000-0000-0000-0000-000000000004',
      start_time: availability[3].start_time,
      end_time: availability[3].end_time,
      status: 'scheduled',
    },
  ];

  const notifications = [
    {
      id: '80000000-0000-0000-0000-000000000001',
      user_id: '10000000-0000-0000-0000-000000000002',
      appointment_id: '60000000-0000-0000-0000-000000000001',
      type: 'appointment_reminder',
      title: 'Recordatorio de turno',
      message: 'Tu turno con nutricionista es en 24 horas.',
      scheduled_for: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
      is_read: false,
    },
    {
      id: '80000000-0000-0000-0000-000000000002',
      user_id: '10000000-0000-0000-0000-000000000001',
      appointment_id: '60000000-0000-0000-0000-000000000002',
      type: 'appointment_reminder',
      title: 'Recordatorio de turno',
      message: 'Tu turno con nutricionista es en 24 horas.',
      scheduled_for: new Date(Date.now() + (24 + 3) * 60 * 60 * 1000).toISOString(),
      is_read: false,
    },
  ];

  const appUserIds = [...patients, ...nutritionists].map((item) => item.id);
  const invitationIds = invitations.map((item) => item.id);
  const conversationIds = conversations.map((item) => item.id);
  const messageIds = messages.map((item) => item.id);
  const availabilityIds = availability.map((item) => item.id);
  const appointmentIds = appointments.map((item) => item.id);
  const notificationIds = notifications.map((item) => item.id);

  const deleteByIds = async (table: string, ids: string[], column = 'id') => {
    if (ids.length === 0) return;
    const response = await fetch(
      `${supabaseUrl}/rest/v1/${table}?${column}=in.(${ids.join(',')})`,
      {
        method: 'DELETE',
        headers: createSupabaseHeaders(),
      }
    );
    if (!response.ok) {
      throw new Error(`No se pudo limpiar tabla ${table}`);
    }
  };

  const upsertRows = async (table: string, rows: Record<string, unknown>[]) => {
    if (rows.length === 0) return;
    const response = await fetch(`${supabaseUrl}/rest/v1/${table}?on_conflict=id`, {
      method: 'POST',
      headers: createSupabaseHeaders('resolution=merge-duplicates,return=representation'),
      body: JSON.stringify(rows),
    });
    if (!response.ok) {
      const errorPayload = (await response.json().catch(() => null)) as
        | SupabaseErrorPayload
        | null;
      throw new Error(
        `No se pudo poblar ${table}: ${errorPayload?.message || 'Unknown error'}`
      );
    }
  };

  try {
    await deleteByIds('notifications', notificationIds);
    await deleteByIds('appointments', appointmentIds);
    await deleteByIds('nutritionist_availability', availabilityIds);
    await deleteByIds('messages', messageIds);
    await deleteByIds('conversations', conversationIds);
    await deleteByIds('match_invitations', invitationIds);
    await deleteByIds('app_users', appUserIds);

    await upsertRows('app_users', [...patients, ...nutritionists]);
    await upsertRows('match_invitations', invitations);
    await upsertRows('conversations', conversations);
    await upsertRows('messages', messages);
    await upsertRows('nutritionist_availability', availability);
    await upsertRows('appointments', appointments);
    await upsertRows('notifications', notifications);

    return res.status(200).json({
      message: 'Seed ejecutado correctamente',
      counts: {
        users: appUserIds.length,
        invitations: invitationIds.length,
        conversations: conversationIds.length,
        messages: messageIds.length,
        availability: availabilityIds.length,
        appointments: appointmentIds.length,
        notifications: notificationIds.length,
      },
    });
  } catch (error) {
    return res.status(500).json({
      message: 'No se pudo ejecutar el seed',
      supabaseError: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

export default app;
