import express from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import crypto from 'crypto';

dotenv.config();

// ── Rate limiters ─────────────────────────────────────────────────────────────
const generalLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Demasiadas solicitudes, intentá de nuevo en un momento.' },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Demasiados intentos. Esperá 15 minutos antes de volver a intentar.' },
});

const app = express();
type UserType = 'patient' | 'nutritionist';

type User = {
  id: string;
  name: string;
  email: string;
  userType: UserType;
  isMatched?: boolean;
  averageRating?: number | null;
  totalRatings?: number;
  hasCompletedAppointment?: boolean;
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
  treatmentGoal: string | null;
  activityLevel: string | null;
  degree: string | null;
  specialty: string | null;
  servicesOffered: string[] | null;
  nutritionistGoals: string[] | null;
  acceptsInsurance: boolean | null;
  insuranceOptions: string[] | null;
  consultationPrice: number | null;
  latitude: number | null;
  longitude: number | null;
  emailVerified: boolean;
  isPregnant: boolean | null;
  lmpDate: string | null;
  preGestationalWeightKg: number | null;
  heightCm: number | null;
};

type DbUserRow = {
  id: string;
  auth_user_id: string | null;
  name: string;
  email: string;
  password_hash: string | null;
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
  treatment_goal: string | null;
  activity_level: string | null;
  degree: string | null;
  specialty: string | null;
  services_offered: string[] | null;
  nutritionist_goals: string[] | null;
  accepts_insurance: boolean | null;
  insurance_options: string[] | null;
  consultation_price: number | null;
  latitude: number | null;
  longitude: number | null;
  push_token: string | null;
  email_verified: boolean;
  is_pregnant: boolean | null;
  lmp_date: string | null;
  pre_gestational_weight_kg: number | null;
  height_cm: number | null;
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

type DbNutritionistRating = {
  id: string;
  nutritionist_id: string;
  patient_id: string;
  score: number;
  comment: string | null;
  created_at: string;
  updated_at: string;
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
  status: 'scheduled' | 'cancelled' | 'rescheduled' | 'completed' | 'confirmed';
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

type DbPatientAnamnesis = {
  id: string;
  patient_id: string;
  nutritionist_id: string;
  status: 'pending' | 'completed';
  motivo_consulta: string | null;
  antecedentes_personales: string | null;
  medicamentos: string | null;
  antecedentes_familiares: string | null;
  alergias_intolerancias: string | null;
  restricciones_alimentarias: string | null;
  comidas_por_dia: string | null;
  consume_agua: string | null;
  consume_alcohol: string | null;
  consume_tabaco: string | null;
  actividad_fisica: string | null;
  horas_sueno: string | null;
  nivel_estres: string | null;
  peso_actual: number | null;
  talla: number | null;
  peso_deseado: number | null;
  objetivo_tratamiento: string | null;
  observaciones_paciente: string | null;
  requested_at: string;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
};

type DbProductFeedbackReport = {
  id: string;
  nutritionist_id: string;
  category: 'improvement' | 'bug' | 'feature';
  title: string;
  description: string;
  app_section: string | null;
  status: 'open' | 'reviewed' | 'planned' | 'closed';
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

type DbNutritionistExpense = {
  id: string;
  nutritionist_id: string;
  title: string;
  category: string | null;
  amount: number;
  expense_date: string;
  payment_method: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

type DbNutritionistManualIncome = {
  id: string;
  nutritionist_id: string;
  title: string;
  category: string | null;
  amount: number;
  income_date: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

type SubscriptionPlanKey = 'free' | 'pro' | 'elite';
type ReminderChannel = 'none' | 'email' | 'whatsapp' | 'both';
type ReminderTemplateKey = 'classic' | 'vino' | 'midnight';

type DbNutritionistSubscription = {
  id: string;
  nutritionist_id: string;
  plan_key: SubscriptionPlanKey;
  status: 'active' | 'past_due' | 'canceled' | 'trialing';
  billing_cycle: 'monthly' | 'yearly';
  patient_limit_override: number | null;
  started_at: string;
  renews_at: string | null;
  canceled_at: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

type DbNutritionistReminderSettings = {
  id: string;
  nutritionist_id: string;
  delivery_channel: ReminderChannel;
  template_key: ReminderTemplateKey;
  accent_color: string;
  background_color: string;
  text_color: string;
  cancellation_notice: string;
  matricula: string | null;
  logo_option: 'none' | 'mascot' | 'custom' | null;
  logo_data: string | null;
  logo_size: 'sm' | 'md' | 'lg' | null;
  logo_position: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left' | null;
  created_at: string;
  updated_at: string;
};

type AuthContext = {
  supabaseUserId: string;
  appUserId: string;
  userType: UserType;
  accessToken: string;
  email: string | null;
};

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;
const hasPlaceholderSupabaseUrl = (supabaseUrl || '').includes('YOUR_PROJECT_REF');
const hasPlaceholderServiceRoleKey = (supabaseServiceRoleKey || '').includes(
  'YOUR_SERVICE_ROLE_KEY'
);

const hasSupabaseConfig =
  Boolean(supabaseUrl && supabaseServiceRoleKey) &&
  !hasPlaceholderSupabaseUrl &&
  !hasPlaceholderServiceRoleKey;
const hasSupabaseAuthConfig = Boolean(hasSupabaseConfig && supabaseAnonKey);

const isDevelopment = (process.env.NODE_ENV || 'development') === 'development';
const devSeedToken = process.env.DEV_SEED_TOKEN || '';
const corsOriginsFromEnv = (process.env.CORS_ORIGINS || '')
  .split(',')
  .map((item) => item.trim())
  .filter(Boolean);
const defaultDevOrigins = ['http://localhost:8081', 'http://localhost:19006', 'exp://localhost:19000'];
const allowedCorsOrigins = Array.from(
  new Set(isDevelopment ? [...defaultDevOrigins, ...corsOriginsFromEnv] : corsOriginsFromEnv)
);

const createSupabaseHeaders = (
  prefer = 'return=representation',
  userAccessToken?: string | null
) => ({
  apikey: userAccessToken && supabaseAnonKey ? (supabaseAnonKey as string) : (supabaseServiceRoleKey as string),
  Authorization: `Bearer ${userAccessToken || (supabaseServiceRoleKey as string)}`,
  'Content-Type': 'application/json',
  Prefer: prefer,
});

const createSupabaseAuthHeaders = () => ({
  apikey: supabaseAnonKey as string,
  'Content-Type': 'application/json',
});

const missingConfigResponse = {
  message:
    'Configura SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY reales en el backend (.env)',
};

const selectColumns =
  'id,auth_user_id,name,email,password_hash,user_type,created_at,photo_url,age,gender,address,phone,patient_insurance,dietary_preferences,diseases,search_goal,treatment_goal,activity_level,degree,specialty,services_offered,nutritionist_goals,accepts_insurance,insurance_options,consultation_price,latitude,longitude,push_token,email_verified,is_pregnant,lmp_date,pre_gestational_weight_kg,height_cm';
const anamnesisSelectColumns =
  'id,patient_id,nutritionist_id,status,motivo_consulta,antecedentes_personales,medicamentos,antecedentes_familiares,alergias_intolerancias,restricciones_alimentarias,comidas_por_dia,consume_agua,consume_alcohol,consume_tabaco,actividad_fisica,horas_sueno,nivel_estres,peso_actual,talla,peso_deseado,objetivo_tratamiento,observaciones_paciente,requested_at,completed_at,created_at,updated_at';
const productFeedbackSelectColumns =
  'id,nutritionist_id,category,title,description,app_section,status,created_at,updated_at';
const expoPushApiUrl = 'https://exp.host/--/api/v2/push/send';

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
const resendApiKey = process.env.RESEND_API_KEY || '';
const reminderEmailFrom = process.env.APPOINTMENT_REMINDER_EMAIL_FROM || 'NutriMatch <no-reply@nutrimatch.app>';
const whatsappCloudAccessToken = process.env.WHATSAPP_CLOUD_ACCESS_TOKEN || '';
const whatsappCloudPhoneNumberId = process.env.WHATSAPP_CLOUD_PHONE_NUMBER_ID || '';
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
const PAYMENT_STATUS_OPTIONS = ['pending', 'paid', 'failed', 'cancelled'] as const;
const SUBSCRIPTION_PLAN_KEYS = ['free', 'pro', 'elite'] as const;
const SUBSCRIPTION_STATUS_OPTIONS = ['active', 'past_due', 'canceled', 'trialing'] as const;
const SUBSCRIPTION_BILLING_CYCLES = ['monthly', 'yearly'] as const;
const REMINDER_CHANNELS = ['none', 'email', 'whatsapp', 'both'] as const;
const REMINDER_TEMPLATE_KEYS = ['classic', 'vino', 'midnight'] as const;
const DEFAULT_REMINDER_CANCELLATION_NOTICE =
  'Si no podés asistir, cancelá o reprogramá con anticipación para cuidar la agenda.';
const REMINDER_TEMPLATE_CATALOG: Record<
  ReminderTemplateKey,
  {
    key: ReminderTemplateKey;
    name: string;
    accent_color: string;
    background_color: string;
    text_color: string;
  }
> = {
  classic: {
    key: 'classic',
    name: 'Clásico menta',
    accent_color: '#0EA5A4',
    background_color: '#ECFEFF',
    text_color: '#0F172A',
  },
  vino: {
    key: 'vino',
    name: 'Vino elegante',
    accent_color: '#7F1D1D',
    background_color: '#FEF2F2',
    text_color: '#3F1D2E',
  },
  midnight: {
    key: 'midnight',
    name: 'Noche premium',
    accent_color: '#4F46E5',
    background_color: '#111827',
    text_color: '#F8FAFC',
  },
};
const SUBSCRIPTION_PLAN_CATALOG: Record<
  SubscriptionPlanKey,
  {
    key: SubscriptionPlanKey;
    name: string;
    monthly_price_ars: number;
    patient_limit: number | null;
    max_locations: number | null;
    features: string[];
  }
> = {
  free: {
    key: 'free',
    name: 'Free',
    monthly_price_ars: 0,
    patient_limit: 10,
    max_locations: 1,
    features: ['Agenda y pacientes', 'Hasta 1 ubicación', 'Sin costo mensual'],
  },
  pro: {
    key: 'pro',
    name: 'Pro',
    monthly_price_ars: 12990,
    patient_limit: 50,
    max_locations: 3,
    features: [
      'Planes y recetas para asignar',
      'Material educativo',
      'Hasta 3 ubicaciones',
    ],
  },
  elite: {
    key: 'elite',
    name: 'Elite',
    monthly_price_ars: 24990,
    patient_limit: null,
    max_locations: null,
    features: [
      'Pacientes ilimitados',
      'Ubicaciones ilimitadas',
      'Métricas operativas avanzadas',
    ],
  },
};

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

  if (normalized.some((item) => item.length > 80)) {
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

const parseOptionalHexColor = (value: unknown): string | null | 'invalid' => {
  if (value === undefined || value === null || value === '') {
    return null;
  }
  if (typeof value !== 'string') {
    return 'invalid';
  }
  const normalized = value.trim().toUpperCase();
  if (!/^#[0-9A-F]{6}$/.test(normalized)) {
    return 'invalid';
  }
  return normalized;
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

const parseDateRangeQuery = (query: express.Request['query']): {
  fromDate: string | null;
  toDate: string | null;
  fromDateTime: string | null;
  toDateTime: string | null;
  error?: string;
} => {
  const fromDate = parseIsoDateOnly(query.from);
  if (fromDate === 'invalid') {
    return {
      fromDate: null,
      toDate: null,
      fromDateTime: null,
      toDateTime: null,
      error: 'from debe tener formato YYYY-MM-DD',
    };
  }

  const toDate = parseIsoDateOnly(query.to);
  if (toDate === 'invalid') {
    return {
      fromDate: null,
      toDate: null,
      fromDateTime: null,
      toDateTime: null,
      error: 'to debe tener formato YYYY-MM-DD',
    };
  }

  if (fromDate && toDate && fromDate > toDate) {
    return {
      fromDate: null,
      toDate: null,
      fromDateTime: null,
      toDateTime: null,
      error: 'Rango de fechas inválido: from no puede ser mayor que to',
    };
  }

  return {
    fromDate,
    toDate,
    fromDateTime: fromDate ? `${fromDate}T00:00:00.000Z` : null,
    toDateTime: toDate ? `${toDate}T23:59:59.999Z` : null,
  };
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

const formatAppointmentDateAndTime = (startIso: string, endIso: string) => {
  const start = new Date(startIso);
  const end = new Date(endIso);
  const dateLabel = start.toLocaleDateString('es-AR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
  const startHour = start.toLocaleTimeString('es-AR', {
    hour: '2-digit',
    minute: '2-digit',
  });
  const endHour = end.toLocaleTimeString('es-AR', {
    hour: '2-digit',
    minute: '2-digit',
  });
  return {
    dateLabel,
    timeRangeLabel: `${startHour} - ${endHour}`,
  };
};

const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');

const buildAppointmentReminderText = (params: {
  nutritionistName: string;
  nutritionistLicense: string | null;
  patientName: string;
  startIso: string;
  endIso: string;
  locationName: string | null;
  locationAddress: string | null;
  cancellationNotice: string;
}) => {
  const place = params.locationName || 'Consultorio';
  const address = params.locationAddress || 'Sin dirección';
  const { dateLabel, timeRangeLabel } = formatAppointmentDateAndTime(
    params.startIso,
    params.endIso
  );

  return [
    `Hola ${params.patientName}, tu turno quedó confirmado.`,
    `Nutricionista: ${params.nutritionistName}`,
    `Matrícula: ${params.nutritionistLicense || 'No informada'}`,
    `Día: ${dateLabel}`,
    `Horario: ${timeRangeLabel}`,
    `Lugar: ${place} (${address})`,
    params.cancellationNotice,
  ].join('\n');
};

const resolveNutritionistLicense = (nutritionist: DbUserRow): string | null => {
  const degree = normalizeOptionalString(nutritionist.degree);
  if (!degree) {
    return null;
  }
  const match = /(MN|MP|M\.N\.|M\.P\.|Matr[ií]cula)\s*[:#-]?\s*([A-Za-z0-9-]+)/i.exec(degree);
  if (!match) {
    return null;
  }
  return `${match[1].replace(/\./g, '').toUpperCase()} ${match[2]}`;
};

const buildAppointmentReminderHtml = (params: {
  nutritionistName: string;
  nutritionistLicense: string | null;
  patientName: string;
  startIso: string;
  endIso: string;
  locationName: string | null;
  locationAddress: string | null;
  cancellationNotice: string;
  design: {
    accent_color: string;
    background_color: string;
    text_color: string;
  };
}) => {
  const place = params.locationName || 'Consultorio';
  const address = params.locationAddress || 'Sin dirección';
  const { dateLabel, timeRangeLabel } = formatAppointmentDateAndTime(
    params.startIso,
    params.endIso
  );

  const patientName = escapeHtml(params.patientName);
  const nutritionistName = escapeHtml(params.nutritionistName);
  const license = escapeHtml(params.nutritionistLicense || 'No informada');
  const safeDate = escapeHtml(dateLabel);
  const safeTime = escapeHtml(timeRangeLabel);
  const safePlace = escapeHtml(place);
  const safeAddress = escapeHtml(address);
  const safeNotice = escapeHtml(params.cancellationNotice);

  return `
  <div style="font-family:Arial,sans-serif;background:${params.design.background_color};padding:18px;border-radius:14px;border:1px solid ${params.design.accent_color};max-width:560px;color:${params.design.text_color}">
    <div style="display:inline-block;background:${params.design.accent_color};color:#fff;border-radius:999px;padding:4px 10px;font-size:12px;font-weight:700;margin-bottom:10px">
      Recordatorio de turno
    </div>
    <h2 style="margin:0 0 8px 0;font-size:20px;line-height:1.2;color:${params.design.text_color}">Hola ${patientName}</h2>
    <p style="margin:0 0 14px 0;font-size:14px;line-height:1.5;color:${params.design.text_color}">
      Tu turno quedó confirmado. Guardá esta tarjeta para tener toda la información.
    </p>
    <div style="background:rgba(255,255,255,0.7);padding:12px;border-radius:10px;border:1px solid rgba(15,23,42,0.08)">
      <p style="margin:0 0 6px 0;font-size:14px"><strong>Nutricionista:</strong> ${nutritionistName}</p>
      <p style="margin:0 0 6px 0;font-size:14px"><strong>Matrícula:</strong> ${license}</p>
      <p style="margin:0 0 6px 0;font-size:14px"><strong>Día:</strong> ${safeDate}</p>
      <p style="margin:0 0 6px 0;font-size:14px"><strong>Horario:</strong> ${safeTime}</p>
      <p style="margin:0 0 6px 0;font-size:14px"><strong>Lugar:</strong> ${safePlace}</p>
      <p style="margin:0;font-size:14px"><strong>Dirección:</strong> ${safeAddress}</p>
    </div>
    <p style="margin:14px 0 0 0;font-size:13px;line-height:1.5;color:${params.design.text_color}">
      ${safeNotice}
    </p>
  </div>`;
};

// ── Generic transactional email via Resend ────────────────────────────────────
const sendTransactionalEmail = async (params: {
  to: string;
  subject: string;
  html: string;
  text: string;
}): Promise<{ sent: boolean; error?: string }> => {
  if (!resendApiKey) return { sent: false, error: 'RESEND_API_KEY no configurada' };
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${resendApiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: reminderEmailFrom, to: [params.to], subject: params.subject, html: params.html, text: params.text }),
    });
    if (!response.ok) {
      const payload = (await response.json().catch(() => null)) as { message?: string } | null;
      return { sent: false, error: payload?.message || `HTTP ${response.status}` };
    }
    return { sent: true };
  } catch (err) {
    return { sent: false, error: err instanceof Error ? err.message : 'fetch failed' };
  }
};

// ── Auth token helpers (email verification + password reset) ──────────────────
type AuthTokenType = 'email_verification' | 'password_reset';

const createAuthToken = async (
  userId: string,
  type: AuthTokenType,
  expiresInMinutes: number
): Promise<{ token: string } | { error: string }> => {
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + expiresInMinutes * 60 * 1000).toISOString();
  try {
    // Delete any existing token of same type for this user first
    await fetch(
      `${supabaseUrl}/rest/v1/auth_tokens?user_id=eq.${userId}&type=eq.${type}`,
      { method: 'DELETE', headers: createSupabaseHeaders() }
    );
    const res = await fetch(`${supabaseUrl}/rest/v1/auth_tokens`, {
      method: 'POST',
      headers: { ...createSupabaseHeaders(), Prefer: 'return=minimal' },
      body: JSON.stringify({ user_id: userId, token, type, expires_at: expiresAt }),
    });
    if (!res.ok) return { error: `DB error ${res.status}` };
    return { token };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'unknown' };
  }
};

const consumeAuthToken = async (
  token: string,
  type: AuthTokenType
): Promise<{ userId: string } | { error: string; expired?: boolean }> => {
  type DbAuthToken = { id: string; user_id: string; expires_at: string };
  try {
    const res = await fetch(
      `${supabaseUrl}/rest/v1/auth_tokens?token=eq.${token}&type=eq.${type}&select=id,user_id,expires_at&limit=1`,
      { headers: createSupabaseHeaders() }
    );
    const rows = (await res.json().catch(() => [])) as DbAuthToken[];
    if (!rows.length) return { error: 'Token inválido o ya utilizado' };
    const row = rows[0];
    if (new Date(row.expires_at) < new Date()) {
      await fetch(`${supabaseUrl}/rest/v1/auth_tokens?id=eq.${row.id}`, {
        method: 'DELETE', headers: createSupabaseHeaders(),
      });
      return { error: 'El enlace expiró. Solicitá uno nuevo.', expired: true };
    }
    await fetch(`${supabaseUrl}/rest/v1/auth_tokens?id=eq.${row.id}`, {
      method: 'DELETE', headers: createSupabaseHeaders(),
    });
    return { userId: row.user_id };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'unknown' };
  }
};

const sendAppointmentReminderEmail = async (params: {
  toEmail: string | null;
  subject: string;
  html: string;
  text: string;
}): Promise<{ attempted: boolean; sent: boolean; error?: string }> => {
  if (!params.toEmail) {
    return { attempted: false, sent: false, error: 'Paciente sin email' };
  }
  if (!resendApiKey) {
    return { attempted: false, sent: false, error: 'RESEND_API_KEY no configurada' };
  }

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: reminderEmailFrom,
        to: [params.toEmail],
        subject: params.subject,
        html: params.html,
        text: params.text,
      }),
    });

    if (!response.ok) {
      const payload = (await response.json().catch(() => null)) as
        | { message?: string }
        | null;
      return {
        attempted: true,
        sent: false,
        error: payload?.message || `HTTP ${response.status}`,
      };
    }

    return { attempted: true, sent: true };
  } catch (error) {
    return {
      attempted: true,
      sent: false,
      error: error instanceof Error ? error.message : 'fetch failed',
    };
  }
};

const sendAppointmentReminderWhatsApp = async (params: {
  toPhone: string | null;
  message: string;
}): Promise<{ attempted: boolean; sent: boolean; error?: string }> => {
  const normalizedPhone = normalizePhoneForWhatsApp(params.toPhone);
  if (!normalizedPhone) {
    return { attempted: false, sent: false, error: 'Paciente sin teléfono válido' };
  }
  if (!whatsappCloudAccessToken || !whatsappCloudPhoneNumberId) {
    return {
      attempted: false,
      sent: false,
      error: 'WHATSAPP_CLOUD_ACCESS_TOKEN / WHATSAPP_CLOUD_PHONE_NUMBER_ID no configurados',
    };
  }

  try {
    const response = await fetch(
      `https://graph.facebook.com/v21.0/${whatsappCloudPhoneNumberId}/messages`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${whatsappCloudAccessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          recipient_type: 'individual',
          to: normalizedPhone,
          type: 'text',
          text: {
            body: params.message,
            preview_url: false,
          },
        }),
      }
    );

    if (!response.ok) {
      const payload = (await response.json().catch(() => null)) as
        | { error?: { message?: string } }
        | null;
      return {
        attempted: true,
        sent: false,
        error: payload?.error?.message || `HTTP ${response.status}`,
      };
    }

    return { attempted: true, sent: true };
  } catch (error) {
    return {
      attempted: true,
      sent: false,
      error: error instanceof Error ? error.message : 'fetch failed',
    };
  }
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
  const nutritionistSpecialties = String(nutritionist.specialty || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
  const specialtyMatch =
    patient.search_goal && nutritionistSpecialties.length > 0
      ? nutritionistSpecialties.includes(patient.search_goal)
      : false;
  const specialtyScore = specialtyMatch ? 100 : nutritionistSpecialties.length > 0 ? 45 : 20;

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

  const patientGoal = patient.treatment_goal;
  const nutritionistGoals = Array.isArray(nutritionist.nutritionist_goals) ? nutritionist.nutritionist_goals : [];
  const goalMatch = patientGoal && nutritionistGoals.length > 0 ? nutritionistGoals.includes(patientGoal) : null;
  const goalScore = goalMatch === true ? 100 : goalMatch === false ? 30 : 55;

  const weightedScore = specialtyScore * 0.35 + goalScore * 0.15 + distanceScore * 0.30 + insuranceScore * 0.20;
  const compatibility = Math.max(0, Math.min(100, Math.round(weightedScore)));

  return {
    compatibility,
    distanceKm: distanceKm !== null ? Math.round(distanceKm * 10) / 10 : null,
    factors: {
      specialtyMatch,
      goalMatch: goalMatch ?? null,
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
  treatmentGoal: dbUser.treatment_goal,
  activityLevel: dbUser.activity_level,
  degree: dbUser.degree,
  specialty: dbUser.specialty,
  servicesOffered: dbUser.services_offered,
  nutritionistGoals: dbUser.nutritionist_goals,
  acceptsInsurance: dbUser.accepts_insurance,
  insuranceOptions: dbUser.insurance_options,
  consultationPrice: dbUser.consultation_price,
  latitude: dbUser.latitude,
  longitude: dbUser.longitude,
  emailVerified: dbUser.email_verified ?? false,
  isPregnant: dbUser.is_pregnant ?? false,
  lmpDate: dbUser.lmp_date,
  preGestationalWeightKg: dbUser.pre_gestational_weight_kg,
  heightCm: dbUser.height_cm,
});

const createSupabaseAuthUser = async (
  email: string,
  password: string,
  userMetadata: Record<string, unknown> = {}
): Promise<{ id: string } | { error: string; status?: number }> => {
  if (!hasSupabaseConfig) {
    return { error: 'Supabase no configurado' };
  }

  try {
    const response = await fetch(`${supabaseUrl}/auth/v1/admin/users`, {
      method: 'POST',
      headers: createSupabaseHeaders(),
      body: JSON.stringify({
        email,
        password,
        email_confirm: true,
        user_metadata: userMetadata,
      }),
    });

    const payload = (await response.json().catch(() => null)) as
      | { id?: string; user?: { id?: string }; msg?: string; message?: string }
      | null;

    if (!response.ok) {
      return {
        error: payload?.msg || payload?.message || 'No se pudo crear auth user',
        status: response.status,
      };
    }

    const id = String(payload?.id || payload?.user?.id || '');
    if (!id) return { error: 'Auth user sin id', status: 500 };
    return { id };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : 'fetch failed',
      status: 500,
    };
  }
};

const deleteSupabaseAuthUser = async (authUserId: string): Promise<void> => {
  if (!hasSupabaseConfig || !authUserId) return;
  await fetch(`${supabaseUrl}/auth/v1/admin/users/${authUserId}`, {
    method: 'DELETE',
    headers: createSupabaseHeaders(),
  }).catch(() => null);
};

const signInSupabaseAuth = async (
  email: string,
  password: string
): Promise<
  | {
      accessToken: string;
      refreshToken: string;
      expiresIn: number;
      tokenType: string;
      userId: string;
    }
  | { error: string; status?: number }
> => {
  if (!hasSupabaseAuthConfig) {
    return { error: 'SUPABASE_ANON_KEY no configurada' };
  }

  try {
    const response = await fetch(`${supabaseUrl}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: createSupabaseAuthHeaders(),
      body: JSON.stringify({
        email,
        password,
      }),
    });

    const payload = (await response.json().catch(() => null)) as
      | {
          access_token?: string;
          refresh_token?: string;
          expires_in?: number;
          token_type?: string;
          user?: { id?: string };
          msg?: string;
          message?: string;
        }
      | null;

    if (!response.ok) {
      return {
        error: payload?.msg || payload?.message || 'Credenciales inválidas',
        status: response.status,
      };
    }

    const accessToken = String(payload?.access_token || '');
    const refreshToken = String(payload?.refresh_token || '');
    const userId = String(payload?.user?.id || '');
    if (!accessToken || !refreshToken || !userId) {
      return { error: 'Respuesta auth incompleta', status: 500 };
    }

    return {
      accessToken,
      refreshToken,
      expiresIn: Number(payload?.expires_in || 0),
      tokenType: String(payload?.token_type || 'bearer'),
      userId,
    };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : 'fetch failed',
      status: 500,
    };
  }
};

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
  treatment_goal: normalizeOptionalString(body.treatmentGoal),
  activity_level: normalizeOptionalString(body.activityLevel),
  phone: normalizeOptionalString(body.phone),
  patient_insurance: normalizeOptionalString(body.patientInsurance),
  diseases: normalizeOptionalString(body.diseases),
  degree: null,
  specialty: null,
  accepts_insurance: null,
  insurance_options: null,
  consultation_price: null,
  nutritionist_goals: null,
});

const buildNutritionistPayload = (body: Record<string, unknown>) => {
  const consultationPrice = parseOptionalNumber(body.consultationPrice);
  if (consultationPrice === 'invalid') {
    return { error: 'consultationPrice debe ser un numero valido' };
  }

  const specialty = parseEnumArray(body.specialty, SPECIALTY_OPTIONS);
  if (specialty === 'invalid') {
    return {
      error: 'specialty invalida. Usa una opción soportada',
    };
  }

  const insuranceOptions = parseInsuranceOptions(body.insuranceOptions);
  if (insuranceOptions === 'invalid') {
    return {
      error:
        'insuranceOptions debe ser una lista de textos válidos (máximo 80 caracteres por opción)',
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
      treatment_goal: null,
      activity_level: null,
      degree: normalizeOptionalString(body.degree),
      specialty: specialty && specialty.length > 0 ? specialty.join(', ') : null,
      services_offered: servicesOffered,
      nutritionist_goals: Array.isArray(body.nutritionistGoals) ? body.nutritionistGoals as string[] : null,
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
    if (rolePayload.dietary_preferences === 'invalid') {
      return 'dietaryPreferences contiene valores no permitidos';
    }
    if (rolePayload.search_goal === 'invalid') {
      return 'searchGoal contiene un valor no permitido';
    }
    if (
      !rolePayload.phone ||
      !rolePayload.dietary_preferences ||
      !rolePayload.diseases ||
      !rolePayload.search_goal
    ) {
      return 'Para paciente son obligatorios: phone, dietaryPreferences, diseases, searchGoal';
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

const isSubscriptionPlanKey = (value: unknown): value is SubscriptionPlanKey =>
  typeof value === 'string' &&
  (SUBSCRIPTION_PLAN_KEYS as readonly string[]).includes(value);

const isReminderChannel = (value: unknown): value is ReminderChannel =>
  typeof value === 'string' && (REMINDER_CHANNELS as readonly string[]).includes(value);

const isReminderTemplateKey = (value: unknown): value is ReminderTemplateKey =>
  typeof value === 'string' && (REMINDER_TEMPLATE_KEYS as readonly string[]).includes(value);

const isMissingReminderSettingsTableError = (error?: string): boolean =>
  Boolean(
    error &&
      /nutritionist_reminder_settings/i.test(error) &&
      /(does not exist|relation|not found)/i.test(error)
  );

const buildReminderSettingsWithDefaults = (
  nutritionistId: string,
  settings?: DbNutritionistReminderSettings | null
) => {
  const templateKey = isReminderTemplateKey(settings?.template_key)
    ? settings.template_key
    : 'classic';
  const template = REMINDER_TEMPLATE_CATALOG[templateKey];
  const deliveryChannel = isReminderChannel(settings?.delivery_channel)
    ? settings.delivery_channel
    : 'both';

  return {
    nutritionist_id: nutritionistId,
    delivery_channel: deliveryChannel,
    template_key: templateKey,
    accent_color: settings?.accent_color || template.accent_color,
    background_color: settings?.background_color || template.background_color,
    text_color: settings?.text_color || template.text_color,
    cancellation_notice:
      normalizeOptionalString(settings?.cancellation_notice) ||
      DEFAULT_REMINDER_CANCELLATION_NOTICE,
    matricula: normalizeOptionalString(settings?.matricula) || null,
    logo_option: settings?.logo_option || null,
    logo_data: normalizeOptionalString(settings?.logo_data) || null,
    logo_size: settings?.logo_size || null,
    logo_position: settings?.logo_position || null,
    updated_at: settings?.updated_at || null,
  };
};

const fetchNutritionistReminderSettings = async (
  nutritionistId: string
): Promise<{ settings: DbNutritionistReminderSettings | null; error?: string }> => {
  try {
    const query = new URLSearchParams({
      select:
        'id,nutritionist_id,delivery_channel,template_key,accent_color,background_color,text_color,cancellation_notice,matricula,logo_option,logo_data,logo_size,logo_position,created_at,updated_at',
      nutritionist_id: `eq.${nutritionistId}`,
      limit: '1',
    });
    const response = await fetch(
      `${supabaseUrl}/rest/v1/nutritionist_reminder_settings?${query.toString()}`,
      {
        method: 'GET',
        headers: createSupabaseHeaders(),
      }
    );

    if (!response.ok) {
      const errorPayload = (await response.json().catch(() => null)) as
        | SupabaseErrorPayload
        | null;
      return { settings: null, error: errorPayload?.message || 'Unknown error' };
    }

    const rows = (await response.json()) as DbNutritionistReminderSettings[];
    return { settings: rows[0] || null };
  } catch (error) {
    return {
      settings: null,
      error: error instanceof Error ? error.message : 'fetch failed',
    };
  }
};

const upsertNutritionistReminderSettings = async (
  nutritionistId: string,
  patch: Partial<{
    delivery_channel: ReminderChannel;
    template_key: ReminderTemplateKey;
    accent_color: string;
    background_color: string;
    text_color: string;
    cancellation_notice: string;
    matricula: string;
    logo_option: 'none' | 'mascot' | 'custom';
    logo_data: string;
    logo_size: 'sm' | 'md' | 'lg';
    logo_position: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
  }>
): Promise<{ settings: DbNutritionistReminderSettings | null; error?: string }> => {
  const existingResult = await fetchNutritionistReminderSettings(nutritionistId);
  if (existingResult.error) {
    return { settings: null, error: existingResult.error };
  }

  const baseline = buildReminderSettingsWithDefaults(nutritionistId, existingResult.settings);
  const nextPayload = {
    nutritionist_id: nutritionistId,
    delivery_channel: patch.delivery_channel || baseline.delivery_channel,
    template_key: patch.template_key || baseline.template_key,
    accent_color: patch.accent_color || baseline.accent_color,
    background_color: patch.background_color || baseline.background_color,
    text_color: patch.text_color || baseline.text_color,
    cancellation_notice: patch.cancellation_notice || baseline.cancellation_notice,
    matricula: patch.matricula !== undefined ? patch.matricula : (baseline.matricula || null),
    logo_option: patch.logo_option !== undefined ? patch.logo_option : (baseline.logo_option || null),
    logo_data: patch.logo_data !== undefined ? patch.logo_data : (baseline.logo_data || null),
    logo_size: patch.logo_size !== undefined ? patch.logo_size : (baseline.logo_size || null),
    logo_position: patch.logo_position !== undefined ? patch.logo_position : (baseline.logo_position || null),
    updated_at: new Date().toISOString(),
  };

  try {
    const response = await fetch(`${supabaseUrl}/rest/v1/nutritionist_reminder_settings`, {
      method: 'POST',
      headers: {
        ...createSupabaseHeaders('return=representation,resolution=merge-duplicates'),
        Prefer: 'resolution=merge-duplicates,return=representation',
      },
      body: JSON.stringify(nextPayload),
    });
    if (!response.ok) {
      const errorPayload = (await response.json().catch(() => null)) as
        | SupabaseErrorPayload
        | null;
      return { settings: null, error: errorPayload?.message || 'Unknown error' };
    }

    const rows = (await response.json()) as DbNutritionistReminderSettings[];
    return { settings: rows[0] || null };
  } catch (error) {
    return {
      settings: null,
      error: error instanceof Error ? error.message : 'fetch failed',
    };
  }
};

const fetchAcceptedPatientIdsForNutritionist = async (
  nutritionistId: string
): Promise<{ patientIds: string[]; error?: string }> => {
  try {
    const query = new URLSearchParams({
      select: 'patient_id',
      nutritionist_id: `eq.${nutritionistId}`,
      status: 'eq.accepted',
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
      return { patientIds: [], error: errorPayload?.message || 'Unknown error' };
    }

    const rows = (await response.json()) as Array<{ patient_id: string }>;
    return { patientIds: Array.from(new Set(rows.map((row) => row.patient_id).filter(Boolean))) };
  } catch (error) {
    return {
      patientIds: [],
      error: error instanceof Error ? error.message : 'fetch failed',
    };
  }
};

const fetchNutritionistSubscription = async (
  nutritionistId: string
): Promise<{ subscription: DbNutritionistSubscription | null; error?: string }> => {
  try {
    const query = new URLSearchParams({
      select:
        'id,nutritionist_id,plan_key,status,billing_cycle,patient_limit_override,started_at,renews_at,canceled_at,notes,created_at,updated_at',
      nutritionist_id: `eq.${nutritionistId}`,
      limit: '1',
    });
    const response = await fetch(
      `${supabaseUrl}/rest/v1/nutritionist_subscriptions?${query.toString()}`,
      {
        method: 'GET',
        headers: createSupabaseHeaders(),
      }
    );

    if (!response.ok) {
      const errorPayload = (await response.json().catch(() => null)) as
        | SupabaseErrorPayload
        | null;
      return { subscription: null, error: errorPayload?.message || 'Unknown error' };
    }

    const rows = (await response.json()) as DbNutritionistSubscription[];
    return { subscription: rows[0] || null };
  } catch (error) {
    return {
      subscription: null,
      error: error instanceof Error ? error.message : 'fetch failed',
    };
  }
};

const upsertNutritionistSubscription = async (
  nutritionistId: string,
  planKey: SubscriptionPlanKey,
  billingCycle: 'monthly' | 'yearly' = 'monthly'
): Promise<{ subscription: DbNutritionistSubscription | null; error?: string }> => {
  try {
    const payload = {
      nutritionist_id: nutritionistId,
      plan_key: planKey,
      status: 'active',
      billing_cycle: billingCycle,
      started_at: new Date().toISOString(),
      canceled_at: null,
    };
    const response = await fetch(`${supabaseUrl}/rest/v1/nutritionist_subscriptions?on_conflict=nutritionist_id`, {
      method: 'POST',
      headers: {
        ...createSupabaseHeaders('return=representation,resolution=merge-duplicates'),
        Prefer: 'resolution=merge-duplicates,return=representation',
      },
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      const errorPayload = (await response.json().catch(() => null)) as
        | SupabaseErrorPayload
        | null;
      return { subscription: null, error: errorPayload?.message || 'Unknown error' };
    }
    const rows = (await response.json()) as DbNutritionistSubscription[];
    return { subscription: rows[0] || null };
  } catch (error) {
    return {
      subscription: null,
      error: error instanceof Error ? error.message : 'fetch failed',
    };
  }
};

const getSubscriptionSnapshotForNutritionist = async (
  nutritionistId: string
): Promise<{
  snapshot: {
    plan: {
      key: SubscriptionPlanKey;
      name: string;
      monthly_price_ars: number;
      patient_limit: number | null;
      max_locations: number | null;
      features: string[];
    };
    status: 'active' | 'past_due' | 'canceled' | 'trialing';
    billing_cycle: 'monthly' | 'yearly';
    started_at: string | null;
    renews_at: string | null;
    usage: {
      patients_active: number;
      patient_limit: number | null;
      patients_remaining: number | null;
      usage_pct: number | null;
      over_limit: boolean;
    };
  } | null;
  error?: string;
}> => {
  const [subscriptionResult, acceptedPatientsResult] = await Promise.all([
    fetchNutritionistSubscription(nutritionistId),
    fetchAcceptedPatientIdsForNutritionist(nutritionistId),
  ]);

  if (subscriptionResult.error) {
    return { snapshot: null, error: subscriptionResult.error };
  }
  if (acceptedPatientsResult.error) {
    return { snapshot: null, error: acceptedPatientsResult.error };
  }

  const storedPlanKey = subscriptionResult.subscription?.plan_key;
  const planKey = isSubscriptionPlanKey(storedPlanKey) ? storedPlanKey : 'free';
  const plan = SUBSCRIPTION_PLAN_CATALOG[planKey];
  const patientLimit =
    Number.isFinite(Number(subscriptionResult.subscription?.patient_limit_override)) &&
    Number(subscriptionResult.subscription?.patient_limit_override) > 0
      ? Number(subscriptionResult.subscription?.patient_limit_override)
      : plan.patient_limit;
  const patientsActive = acceptedPatientsResult.patientIds.length;
  const patientsRemaining =
    patientLimit === null ? null : Math.max(patientLimit - patientsActive, 0);
  const usagePct =
    patientLimit === null || patientLimit <= 0
      ? null
      : Math.min(100, Math.round((patientsActive / patientLimit) * 100));

  return {
    snapshot: {
      plan,
      status:
        subscriptionResult.subscription?.status &&
        (SUBSCRIPTION_STATUS_OPTIONS as readonly string[]).includes(
          subscriptionResult.subscription.status
        )
          ? subscriptionResult.subscription.status
          : 'active',
      billing_cycle:
        subscriptionResult.subscription?.billing_cycle &&
        (SUBSCRIPTION_BILLING_CYCLES as readonly string[]).includes(
          subscriptionResult.subscription.billing_cycle
        )
          ? subscriptionResult.subscription.billing_cycle
          : 'monthly',
      started_at: subscriptionResult.subscription?.started_at || null,
      renews_at: subscriptionResult.subscription?.renews_at || null,
      usage: {
        patients_active: patientsActive,
        patient_limit: patientLimit,
        patients_remaining: patientsRemaining,
        usage_pct: usagePct,
        over_limit: patientLimit === null ? false : patientsActive > patientLimit,
      },
    },
  };
};

const fetchNutritionistRatingRows = async (
  nutritionistIds: string[]
): Promise<{ ratings: DbNutritionistRating[]; error?: string }> => {
  if (nutritionistIds.length === 0) {
    return { ratings: [] };
  }

  try {
    const inClause = `(${nutritionistIds.join(',')})`;
    const query = new URLSearchParams({
      select: 'id,nutritionist_id,patient_id,score,comment,created_at,updated_at',
      nutritionist_id: `in.${inClause}`,
    });
    const response = await fetch(
      `${supabaseUrl}/rest/v1/nutritionist_ratings?${query.toString()}`,
      {
        method: 'GET',
        headers: createSupabaseHeaders(),
      }
    );

    if (!response.ok) {
      const errorPayload = (await response.json().catch(() => null)) as
        | SupabaseErrorPayload
        | null;
      return { ratings: [], error: errorPayload?.message || 'Unknown error' };
    }

    const rows = (await response.json()) as DbNutritionistRating[];
    return { ratings: rows };
  } catch (error) {
    return { ratings: [], error: error instanceof Error ? error.message : 'fetch failed' };
  }
};

const buildNutritionistRatingSummaryMap = (
  ratings: DbNutritionistRating[]
): Map<string, { averageRating: number | null; totalRatings: number }> => {
  const accumulator = new Map<string, { total: number; count: number }>();
  ratings.forEach((rating) => {
    const current = accumulator.get(rating.nutritionist_id) || { total: 0, count: 0 };
    current.total += Number(rating.score || 0);
    current.count += 1;
    accumulator.set(rating.nutritionist_id, current);
  });

  const summary = new Map<string, { averageRating: number | null; totalRatings: number }>();
  accumulator.forEach((value, nutritionistId) => {
    const average = value.count > 0 ? Number((value.total / value.count).toFixed(2)) : null;
    summary.set(nutritionistId, {
      averageRating: average,
      totalRatings: value.count,
    });
  });
  return summary;
};

const fetchCompletedAppointmentNutritionistIdsForPatient = async (
  patientId: string,
  nutritionistIds: string[]
): Promise<{ nutritionistIds: Set<string>; error?: string }> => {
  if (!patientId || nutritionistIds.length === 0) {
    return { nutritionistIds: new Set() };
  }

  try {
    const inClause = `(${nutritionistIds.join(',')})`;
    const query = new URLSearchParams({
      select: 'nutritionist_id',
      patient_id: `eq.${patientId}`,
      nutritionist_id: `in.${inClause}`,
      status: 'eq.completed',
    });
    const response = await fetch(`${supabaseUrl}/rest/v1/appointments?${query.toString()}`, {
      method: 'GET',
      headers: createSupabaseHeaders(),
    });
    if (!response.ok) {
      const errorPayload = (await response.json().catch(() => null)) as
        | SupabaseErrorPayload
        | null;
      return { nutritionistIds: new Set(), error: errorPayload?.message || 'Unknown error' };
    }
    const rows = (await response.json()) as Array<{ nutritionist_id: string }>;
    return { nutritionistIds: new Set(rows.map((row) => row.nutritionist_id)) };
  } catch (error) {
    return {
      nutritionistIds: new Set(),
      error: error instanceof Error ? error.message : 'fetch failed',
    };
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

const fetchLatestAppointmentPaymentByAppointmentId = async (
  appointmentId: string
): Promise<{ payment: DbAppointmentPayment | null; error?: string }> => {
  try {
    const query = new URLSearchParams({
      select:
        'id,appointment_id,patient_id,nutritionist_id,amount,provider,external_preference_id,external_payment_id,checkout_url,status,created_at,updated_at',
      appointment_id: `eq.${appointmentId}`,
      order: 'updated_at.desc',
      limit: '1',
    });
    const response = await fetch(`${supabaseUrl}/rest/v1/appointment_payments?${query.toString()}`, {
      method: 'GET',
      headers: createSupabaseHeaders(),
    });
    if (!response.ok) {
      const errorPayload = (await response.json().catch(() => null)) as
        | SupabaseErrorPayload
        | null;
      return { payment: null, error: errorPayload?.message || 'Unknown error' };
    }
    const rows = (await response.json()) as DbAppointmentPayment[];
    return { payment: rows[0] || null };
  } catch (error) {
    return { payment: null, error: error instanceof Error ? error.message : 'fetch failed' };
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

const isExpoPushToken = (token: string): boolean =>
  /^ExponentPushToken\[[^\]]+\]$/.test(token) || /^ExpoPushToken\[[^\]]+\]$/.test(token);

const clearPushTokenForUser = async (userId: string): Promise<void> => {
  await fetch(`${supabaseUrl}/rest/v1/app_users?id=eq.${userId}`, {
    method: 'PATCH',
    headers: createSupabaseHeaders(),
    body: JSON.stringify({ push_token: null }),
  }).catch(() => null);
};

const sendPushNotificationToUser = async (
  userId: string,
  payload: {
    title: string;
    body: string;
    data?: Record<string, unknown>;
  }
): Promise<void> => {
  if (!hasSupabaseConfig || !userId) {
    return;
  }

  const userResult = await fetchUserById(userId);
  const pushToken = (userResult.user?.push_token || '').trim();
  if (!pushToken || !isExpoPushToken(pushToken)) {
    return;
  }

  try {
    const response = await fetch(expoPushApiUrl, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        to: pushToken,
        sound: 'default',
        title: payload.title,
        body: payload.body,
        data: payload.data || {},
      }),
    });

    if (!response.ok) {
      return;
    }

    const responsePayload = (await response.json().catch(() => null)) as
      | {
          data?:
            | {
                status?: 'ok' | 'error';
                details?: { error?: string };
              }
            | Array<{
                status?: 'ok' | 'error';
                details?: { error?: string };
              }>;
        }
      | null;

    const firstTicket = Array.isArray(responsePayload?.data)
      ? responsePayload?.data[0]
      : responsePayload?.data;

    if (firstTicket?.status === 'error' && firstTicket.details?.error === 'DeviceNotRegistered') {
      await clearPushTokenForUser(userId);
    }
  } catch (error) {
    // Non-critical: push failures should not break request flow.
  }
};

const isDevRequestAuthorized = (req: express.Request): boolean => {
  if (!isDevelopment || process.env.ENABLE_DEV_ROUTES !== 'true') {
    return false;
  }
  if (!devSeedToken) {
    return false;
  }
  return req.header('x-dev-token') === devSeedToken;
};

const getBearerToken = (req: express.Request): string | null => {
  const raw = req.header('authorization') || req.header('Authorization');
  if (!raw) return null;
  const parts = raw.split(' ');
  if (parts.length !== 2 || parts[0].toLowerCase() !== 'bearer') return null;
  const token = parts[1].trim();
  return token || null;
};

const setReqAuth = (req: express.Request, auth: AuthContext) => {
  (req as express.Request & { authContext?: AuthContext }).authContext = auth;
};

const getReqAuth = (req: express.Request): AuthContext | null =>
  (req as express.Request & { authContext?: AuthContext }).authContext || null;

const resolveAuthContext = async (
  req: express.Request
): Promise<{ auth: AuthContext } | { error: string; status: number }> => {
  const cached = getReqAuth(req);
  if (cached) return { auth: cached };

  if (!hasSupabaseAuthConfig) {
    return { error: 'SUPABASE_ANON_KEY no configurada', status: 500 };
  }

  const accessToken = getBearerToken(req);
  if (!accessToken) {
    return { error: 'Authorization Bearer token requerido', status: 401 };
  }

  const authResponse = await fetch(`${supabaseUrl}/auth/v1/user`, {
    method: 'GET',
    headers: {
      ...createSupabaseAuthHeaders(),
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!authResponse.ok) {
    return { error: 'Token inválido o expirado', status: 401 };
  }

  const authPayload = (await authResponse.json().catch(() => null)) as
    | { id?: string; email?: string }
    | null;
  const supabaseUserId = String(authPayload?.id || '');
  if (!supabaseUserId) {
    return { error: 'No se pudo identificar usuario autenticado', status: 401 };
  }

  const byAuthQuery = new URLSearchParams({
    select: selectColumns,
    auth_user_id: `eq.${supabaseUserId}`,
    limit: '1',
  });
  const byAuthResponse = await fetch(`${supabaseUrl}/rest/v1/app_users?${byAuthQuery.toString()}`, {
    method: 'GET',
    headers: createSupabaseHeaders(),
  });
  if (!byAuthResponse.ok) {
    const errorPayload = (await byAuthResponse.json().catch(() => null)) as SupabaseErrorPayload | null;
    return {
      error: `No se pudo resolver perfil app_users: ${errorPayload?.message || 'Unknown error'}`,
      status: 500,
    };
  }
  const byAuthRows = (await byAuthResponse.json()) as DbUserRow[];
  let dbUser = byAuthRows[0] || null;

  if (!dbUser) {
    const byIdQuery = new URLSearchParams({
      select: selectColumns,
      id: `eq.${supabaseUserId}`,
      limit: '1',
    });
    const byIdResponse = await fetch(`${supabaseUrl}/rest/v1/app_users?${byIdQuery.toString()}`, {
      method: 'GET',
      headers: createSupabaseHeaders(),
    });
    if (!byIdResponse.ok) {
      const errorPayload = (await byIdResponse.json().catch(() => null)) as SupabaseErrorPayload | null;
      return {
        error: `No se pudo resolver perfil app_users: ${errorPayload?.message || 'Unknown error'}`,
        status: 500,
      };
    }
    const byIdRows = (await byIdResponse.json()) as DbUserRow[];
    dbUser = byIdRows[0] || null;
  }

  if (!dbUser) {
    return { error: 'Usuario autenticado sin perfil app_users', status: 403 };
  }

  const auth: AuthContext = {
    supabaseUserId,
    appUserId: dbUser.id,
    userType: dbUser.user_type,
    accessToken,
    email: authPayload?.email || null,
  };
  setReqAuth(req, auth);
  return { auth };
};

const requireAuth = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
  const resolved = await resolveAuthContext(req);
  if ('error' in resolved) {
    return res.status(resolved.status).json({ message: resolved.error });
  }
  return next();
};

const requireAuthParamMatch = (
  paramName: 'id' | 'userId' | 'patientId' | 'nutritionistId'
) => async (req: express.Request, res: express.Response, next: express.NextFunction) => {
  const resolved = await resolveAuthContext(req);
  if ('error' in resolved) {
    return res.status(resolved.status).json({ message: resolved.error });
  }
  const rawParam = String(req.params?.[paramName] || '');
  if (!rawParam) {
    return res.status(400).json({ message: `${paramName} es obligatorio` });
  }
  if (rawParam !== resolved.auth.appUserId) {
    return res.status(403).json({ message: 'No tienes permiso para acceder a este recurso' });
  }
  return next();
};

// Configurar CORS para Expo
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      if (allowedCorsOrigins.includes(origin)) return callback(null, true);
      return callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
  })
);

app.use(express.json());
app.use(generalLimiter);

// Ruta de prueba
app.get('/', (req, res) => {
  res.json({
    message: 'API de Nutricion funcionando 🚀',
    version: '1.0.0',
  });
});

// ── Open Food Facts proxy (avoids CORS on web) ────────────────────────────────
app.get('/proxy/openfoodfacts', requireAuth, async (req, res) => {
  const q = req.query.q;
  if (!q || typeof q !== 'string') return res.status(400).json({ products: [] });
  try {
    const url = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(q)}&json=1&page_size=6&lc=es&fields=code,product_name,brands,nutriments,serving_size`;
    const r = await fetch(url);
    if (!r.ok) return res.json({ products: [] });
    const data = await r.json();
    res.json(data);
  } catch {
    res.json({ products: [] });
  }
});

app.post('/auth/register', authLimiter, async (req, res) => {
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

  let authUserId: string | null = null;
  if (hasSupabaseAuthConfig) {
    const authCreate = await createSupabaseAuthUser(email, password, {
      role: userType,
      display_name: name,
    });
    if ('error' in authCreate) {
      if (authCreate.status === 422 || authCreate.status === 409) {
        return res.status(409).json({
          message: 'Ya existe una cuenta con ese correo',
        });
      }
      return res.status(authCreate.status || 500).json({
        message: 'No se pudo crear usuario auth en Supabase',
        supabaseError: authCreate.error,
      });
    }
    authUserId = authCreate.id;
  }

  const userToInsert = {
    id: authUserId || undefined,
    auth_user_id: authUserId,
    name,
    email,
    password_hash: hasSupabaseAuthConfig
      ? null
      : crypto.createHash('sha256').update(password).digest('hex'),
    user_type: userType,
    email_verified: true, // TODO(prod): set to false and enable email verification flow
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
        if (authUserId) await deleteSupabaseAuthUser(authUserId);
        return res.status(409).json({
          message: 'Ya existe una cuenta con ese correo',
        });
      }

      if (authUserId) await deleteSupabaseAuthUser(authUserId);
      return res.status(500).json({
        message: 'No se pudo guardar el usuario en Supabase',
        supabaseError: errorPayload?.message || 'Unknown error',
      });
    }

    const insertedRows = (await response.json()) as DbUserRow[];
    const insertedUser = insertedRows[0];

    if (!insertedUser) {
      if (authUserId) await deleteSupabaseAuthUser(authUserId);
      return res.status(500).json({
        message: 'Supabase no devolvio el usuario creado',
      });
    }

    // Send email verification
    const appBaseUrl = process.env.APP_BASE_URL || 'http://localhost:3001';
    const tokenResult = await createAuthToken(insertedUser.id, 'email_verification', 60 * 24);
    if ('token' in tokenResult) {
      const verifyUrl = `${appBaseUrl}/auth/verify-email?token=${tokenResult.token}`;
      await sendTransactionalEmail({
        to: email,
        subject: 'Verificá tu cuenta en NutriMatch',
        html: `<p>Hola ${name},</p><p>Hacé clic en el enlace para verificar tu cuenta:</p><p><a href="${verifyUrl}">${verifyUrl}</a></p><p>El enlace expira en 24 horas.</p>`,
        text: `Hola ${name},\n\nVerificá tu cuenta: ${verifyUrl}\n\nExpira en 24 horas.`,
      });
    }

    return res.status(201).json({
      message: 'Cuenta creada exitosamente. Revisá tu email para verificar tu cuenta.',
      user: mapDbUserToUser(insertedUser),
      geocodingWarning: geoData.warning,
    });
  } catch (error) {
    if (authUserId) await deleteSupabaseAuthUser(authUserId);
    const errorMessage = error instanceof Error ? error.message : 'fetch failed';
    return res.status(500).json({
      message: 'Error de red conectando con Supabase',
      supabaseError: errorMessage,
    });
  }
});

app.post('/auth/login', authLimiter, async (req, res) => {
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

  try {
    if (hasSupabaseAuthConfig) {
      let signInResult = await signInSupabaseAuth(email, password);
      if ('error' in signInResult && (signInResult.status === 400 || signInResult.status === 401)) {
        // Dev/backward-compat path:
        // if the user exists with legacy password_hash, migrate to Supabase Auth on login.
        const legacyQuery = new URLSearchParams({
          select: selectColumns,
          email: `eq.${email}`,
          limit: '1',
        });
        const legacyResponse = await fetch(
          `${supabaseUrl}/rest/v1/app_users?${legacyQuery.toString()}`,
          {
            method: 'GET',
            headers: createSupabaseHeaders(),
          }
        );

        if (legacyResponse.ok) {
          const legacyRows = (await legacyResponse.json()) as DbUserRow[];
          const legacyUser = legacyRows[0] || null;
          const passwordHash = crypto.createHash('sha256').update(password).digest('hex');

          if (legacyUser && legacyUser.password_hash && legacyUser.password_hash === passwordHash) {
            const authCreate = await createSupabaseAuthUser(email, password, {
              role: legacyUser.user_type,
              display_name: legacyUser.name,
            });

            if (!('error' in authCreate)) {
              await fetch(`${supabaseUrl}/rest/v1/app_users?id=eq.${legacyUser.id}`, {
                method: 'PATCH',
                headers: createSupabaseHeaders(),
                body: JSON.stringify({
                  auth_user_id: authCreate.id,
                  password_hash: null,
                }),
              }).catch(() => null);

              signInResult = await signInSupabaseAuth(email, password);
            }
          }
        }
      }

      if ('error' in signInResult) {
        if (signInResult.status === 400 || signInResult.status === 401) {
          return res.status(401).json({
            message: 'Credenciales invalidas',
          });
        }
        return res.status(signInResult.status || 500).json({
          message: 'No se pudo autenticar en Supabase Auth',
          supabaseError: signInResult.error,
        });
      }

      const selectByAuthIdQuery = new URLSearchParams({
        select: selectColumns,
        id: `eq.${signInResult.userId}`,
        limit: '1',
      });

      const byAuthIdResponse = await fetch(
        `${supabaseUrl}/rest/v1/app_users?${selectByAuthIdQuery.toString()}`,
        {
          method: 'GET',
          headers: createSupabaseHeaders(),
        }
      );

      if (!byAuthIdResponse.ok) {
        const errorPayload = (await byAuthIdResponse.json().catch(() => null)) as
          | SupabaseErrorPayload
          | null;
        return res.status(500).json({
          message: 'No se pudo obtener perfil en Supabase',
          supabaseError: errorPayload?.message || 'Unknown error',
        });
      }

      const rowsByAuthId = (await byAuthIdResponse.json()) as DbUserRow[];
      let dbUser = rowsByAuthId[0] || null;

      if (!dbUser) {
        const fallbackByEmailQuery = new URLSearchParams({
          select: selectColumns,
          email: `eq.${email}`,
          limit: '1',
        });
        const byEmailResponse = await fetch(
          `${supabaseUrl}/rest/v1/app_users?${fallbackByEmailQuery.toString()}`,
          {
            method: 'GET',
            headers: createSupabaseHeaders(),
          }
        );
        if (!byEmailResponse.ok) {
          const errorPayload = (await byEmailResponse.json().catch(() => null)) as
            | SupabaseErrorPayload
            | null;
          return res.status(500).json({
            message: 'No se pudo obtener perfil en Supabase',
            supabaseError: errorPayload?.message || 'Unknown error',
          });
        }
        const rowsByEmail = (await byEmailResponse.json()) as DbUserRow[];
        dbUser = rowsByEmail[0] || null;
      }

      if (!dbUser) {
        return res.status(404).json({
          message: 'Usuario autenticado sin perfil app_users',
        });
      }

      if (!dbUser.email_verified) {
        return res.status(403).json({
          message: 'Debés verificar tu email antes de iniciar sesión. Revisá tu bandeja de entrada.',
          code: 'EMAIL_NOT_VERIFIED',
        });
      }

      return res.status(200).json({
        message: 'Login exitoso',
        user: mapDbUserToUser(dbUser),
        session: {
          accessToken: signInResult.accessToken,
          refreshToken: signInResult.refreshToken,
          expiresIn: signInResult.expiresIn,
          tokenType: signInResult.tokenType,
        },
      });
    }

    const passwordHash = crypto.createHash('sha256').update(password).digest('hex');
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

    if (!dbUser || !dbUser.password_hash || dbUser.password_hash !== passwordHash) {
      return res.status(401).json({
        message: 'Credenciales invalidas',
      });
    }

    if (!dbUser.email_verified) {
      return res.status(403).json({
        message: 'Debés verificar tu email antes de iniciar sesión. Revisá tu bandeja de entrada.',
        code: 'EMAIL_NOT_VERIFIED',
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

app.post('/auth/refresh', async (req, res) => {
  if (!hasSupabaseAuthConfig) {
    return res.status(500).json({ message: 'SUPABASE_ANON_KEY no configurada' });
  }
  const body = req.body as Record<string, unknown>;
  const refreshToken = normalizeOptionalString(body.refreshToken);
  if (!refreshToken) {
    return res.status(400).json({ message: 'refreshToken es obligatorio' });
  }
  try {
    const response = await fetch(`${supabaseUrl}/auth/v1/token?grant_type=refresh_token`, {
      method: 'POST',
      headers: createSupabaseAuthHeaders(),
      body: JSON.stringify({ refresh_token: refreshToken }),
    });
    const payload = (await response.json().catch(() => null)) as {
      access_token?: string;
      refresh_token?: string;
      expires_in?: number;
    } | null;
    if (!response.ok || !payload?.access_token) {
      return res.status(401).json({ message: 'Sesión expirada. Por favor iniciá sesión nuevamente.' });
    }
    return res.status(200).json({
      accessToken: payload.access_token,
      refreshToken: payload.refresh_token || refreshToken,
      expiresIn: payload.expires_in || 3600,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Error al refrescar sesión', supabaseError: error instanceof Error ? error.message : 'fetch failed' });
  }
});

app.get('/users/:id', requireAuthParamMatch('id'), async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }

  const { id } = req.params;
  if (!id) {
    return res.status(400).json({ message: 'id es obligatorio' });
  }

  const result = await fetchUserById(String(id));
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

app.post('/users/:id/push-token', requireAuthParamMatch('id'), async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }

  const { id } = req.params;
  const body = req.body as Record<string, unknown>;
  const rawPushToken = typeof body.pushToken === 'string' ? body.pushToken.trim() : '';
  const auth = getReqAuth(req);

  if (!id) {
    return res.status(400).json({ message: 'id es obligatorio' });
  }
  if (!auth || auth.appUserId !== id) {
    return res.status(403).json({ message: 'No tienes permiso para actualizar este push token' });
  }
  if (rawPushToken && !isExpoPushToken(rawPushToken)) {
    return res.status(400).json({ message: 'pushToken invalido' });
  }

  try {
    const updateResponse = await fetch(`${supabaseUrl}/rest/v1/app_users?id=eq.${id}`, {
      method: 'PATCH',
      headers: createSupabaseHeaders('return=representation', auth.accessToken),
      body: JSON.stringify({
        push_token: rawPushToken || null,
      }),
    });

    if (!updateResponse.ok) {
      const errorPayload = (await updateResponse.json().catch(() => null)) as
        | SupabaseErrorPayload
        | null;
      return res.status(500).json({
        message: 'No se pudo guardar push token',
        supabaseError: errorPayload?.message || 'Unknown error',
      });
    }

    return res.status(200).json({
      message: rawPushToken ? 'Push token guardado' : 'Push token eliminado',
    });
  } catch (error) {
    return res.status(500).json({
      message: 'No se pudo guardar push token',
      supabaseError: error instanceof Error ? error.message : 'fetch failed',
    });
  }
});

app.post('/users/:id/photo/upload', requireAuthParamMatch('id'), async (req, res) => {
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

app.put('/users/:id', requireAuthParamMatch('id'), async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }

  const { id } = req.params;
  if (!id) {
    return res.status(400).json({ message: 'id es obligatorio' });
  }

  const existingResult = await fetchUserById(String(id));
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

  if (body.heightCm !== undefined) {
    const hcm = parseOptionalNumber(body.heightCm);
    if (hcm === 'invalid') return res.status(400).json({ message: 'heightCm debe ser un número válido' });
    updatePayload.height_cm = hcm;
  }

  if (body.isPregnant !== undefined) {
    updatePayload.is_pregnant = body.isPregnant === true || body.isPregnant === 'true';
  }
  if (body.lmpDate !== undefined) {
    const d = normalizeOptionalString(body.lmpDate);
    updatePayload.lmp_date = d && /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : null;
  }
  if (body.preGestationalWeightKg !== undefined) {
    const pgw = parseOptionalNumber(body.preGestationalWeightKg);
    if (pgw === 'invalid') return res.status(400).json({ message: 'preGestationalWeightKg debe ser un número válido' });
    updatePayload.pre_gestational_weight_kg = pgw;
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
    if (hasSupabaseAuthConfig) {
      const authUserId = existingUser.auth_user_id || existingUser.id;
      const authUpdateResponse = await fetch(`${supabaseUrl}/auth/v1/admin/users/${authUserId}`, {
        method: 'PUT',
        headers: createSupabaseHeaders(),
        body: JSON.stringify({
          password,
        }),
      });
      if (!authUpdateResponse.ok) {
        const errorPayload = (await authUpdateResponse.json().catch(() => null)) as
          | SupabaseErrorPayload
          | null;
        return res.status(authUpdateResponse.status || 500).json({
          message: 'No se pudo actualizar la contraseña en Supabase Auth',
          supabaseError: errorPayload?.message || 'Unknown error',
        });
      }
      updatePayload.password_hash = null;
    } else {
      updatePayload.password_hash = crypto
        .createHash('sha256')
        .update(password)
        .digest('hex');
    }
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
    if (body.treatmentGoal !== undefined) {
      updatePayload.treatment_goal = normalizeOptionalString(body.treatmentGoal);
    }
    if (body.activityLevel !== undefined) {
      updatePayload.activity_level = normalizeOptionalString(body.activityLevel);
    }
    if (body.patientInsurance !== undefined) {
      updatePayload.patient_insurance = normalizeOptionalString(body.patientInsurance);
    }
  }

  if (existingUser.user_type === 'nutritionist') {
    if (body.degree !== undefined) {
      updatePayload.degree = normalizeOptionalString(body.degree);
    }
    if (body.specialty !== undefined) {
      const specialty = parseEnumArray(body.specialty, SPECIALTY_OPTIONS);
      if (specialty === 'invalid') {
        return res.status(400).json({
          message: 'specialty invalida, debe ser una opción soportada',
        });
      }
      updatePayload.specialty = specialty && specialty.length > 0 ? specialty.join(', ') : null;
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
            'insuranceOptions debe ser una lista de textos válidos (máximo 80 caracteres por opción)',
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
    if (body.nutritionistGoals !== undefined) {
      updatePayload.nutritionist_goals = Array.isArray(body.nutritionistGoals) ? body.nutritionistGoals as string[] : null;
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
  const sortBy =
    typeof req.query.sortBy === 'string' ? req.query.sortBy.trim() : 'price_asc';
  const patientId =
    typeof req.query.patientId === 'string' ? req.query.patientId.trim() : undefined;

  try {
    const dbOrder = sortBy === 'price_desc' ? 'consultation_price.desc' : 'consultation_price.asc';
    const query = new URLSearchParams({
      select: selectColumns,
      user_type: 'eq.nutritionist',
      order: dbOrder,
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

    // Apply post-query sorting
    if (sortBy === 'compatibility') {
      nutritionists.sort((a, b) => ((b as any).compatibilityScore ?? -1) - ((a as any).compatibilityScore ?? -1));
    } else if (sortBy === 'distance') {
      nutritionists.sort((a, b) => {
        const da = (a as any).distanceKm;
        const db = (b as any).distanceKm;
        if (da == null && db == null) return 0;
        if (da == null) return 1;
        if (db == null) return -1;
        return da - db;
      });
    }

    const ratingRowsResult = await fetchNutritionistRatingRows(nutritionists.map((item) => item.id));
    const ratingSummary = buildNutritionistRatingSummaryMap(ratingRowsResult.ratings);
    nutritionists = nutritionists.map((item) => {
      const summary = ratingSummary.get(item.id) || {
        averageRating: null,
        totalRatings: 0,
      };
      return {
        ...item,
        averageRating: summary.averageRating,
        totalRatings: summary.totalRatings,
      };
    });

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

  const patientId = String(req.params.patientId || '');
  if (!patientId) {
    return res.status(400).json({ message: 'patientId es obligatorio' });
  }

  const patientResult = await fetchUserById(String(patientId));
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

app.post('/matches/invite', requireAuth, async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }

  const body = req.body as Record<string, unknown>;
  const patientId = normalizeOptionalString(body.patientId);
  const nutritionistId = normalizeOptionalString(body.nutritionistId);
  const auth = getReqAuth(req);

  if (!patientId || !nutritionistId) {
    return res.status(400).json({ message: 'patientId y nutritionistId son obligatorios' });
  }
  if (!auth || auth.appUserId !== patientId) {
    return res.status(403).json({ message: 'Solo el paciente autenticado puede enviar invitaciones' });
  }

  const patientResult = await fetchUserById(String(patientId));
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
        headers: createSupabaseHeaders('return=representation', auth.accessToken),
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
      headers: createSupabaseHeaders('return=representation', auth.accessToken),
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
    const invitation = invitationRows[0];

    // Notify the nutritionist about the new match invitation
    const patientName = patientResult.user.name || 'Un paciente';
    const notificationPayload = {
      user_id: nutritionistId,
      appointment_id: null,
      type: 'match_invitation',
      title: 'Nueva solicitud de match',
      message: `${patientName} quiere conectar contigo.`,
      scheduled_for: new Date().toISOString(),
      is_read: false,
    };
    await fetch(`${supabaseUrl}/rest/v1/notifications`, {
      method: 'POST',
      headers: createSupabaseHeaders(),
      body: JSON.stringify(notificationPayload),
    }).catch(() => null);

    sendPushNotificationToUser(nutritionistId, {
      title: 'Nueva solicitud de match',
      body: `${patientName} quiere conectar contigo.`,
      data: { screen: 'Invitations' },
    });

    return res.status(201).json({
      message: 'Invitación enviada',
      invitation,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'fetch failed';
    return res.status(500).json({
      message: 'Error de red conectando con Supabase',
      supabaseError: errorMessage,
    });
  }
});

app.get('/matches/received/:nutritionistId', requireAuthParamMatch('nutritionistId'), async (req, res) => {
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

app.post('/matches/:invitationId/respond', requireAuth, async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }

  const { invitationId } = req.params;
  const body = req.body as Record<string, unknown>;
  const nutritionistId = normalizeOptionalString(body.nutritionistId);
  const action = normalizeOptionalString(body.action);
  const auth = getReqAuth(req);

  if (!invitationId || !nutritionistId || !action) {
    return res
      .status(400)
      .json({ message: 'invitationId, nutritionistId y action son obligatorios' });
  }
  if (action !== 'accept' && action !== 'reject') {
    return res.status(400).json({ message: "action debe ser 'accept' o 'reject'" });
  }
  if (!auth || auth.appUserId !== nutritionistId) {
    return res.status(403).json({ message: 'Solo el nutricionista autenticado puede responder invitaciones' });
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
        headers: createSupabaseHeaders('return=representation', auth.accessToken),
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
        headers: createSupabaseHeaders('return=representation', auth.accessToken),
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

      const nutritionistResult = await fetchUserById(invitation.nutritionist_id);
      const nutritionistName = nutritionistResult.user?.name || 'Tu nutricionista';
      // In-app notification for patient
      await fetch(`${supabaseUrl}/rest/v1/notifications`, {
        method: 'POST',
        headers: createSupabaseHeaders(),
        body: JSON.stringify({
          user_id: invitation.patient_id,
          appointment_id: null,
          type: 'match_accepted',
          title: nutritionistName,
          message: `${nutritionistName} aceptó tu invitación. Ya pueden chatear.`,
          scheduled_for: new Date().toISOString(),
          is_read: false,
        }),
      }).catch(() => null);
      await sendPushNotificationToUser(invitation.patient_id, {
        title: 'Match aceptado',
        body: `${nutritionistName} aceptó tu invitación.`,
        data: { screen: 'MyNutritionists' },
      });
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

app.get('/conversations/:userId', requireAuthParamMatch('userId'), async (req, res) => {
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

app.get('/patients/:patientId/nutritionists', requireAuthParamMatch('patientId'), async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }

  const patientId = String(req.params.patientId || '');
  if (!patientId) {
    return res.status(400).json({ message: 'patientId es obligatorio' });
  }

  const patientResult = await fetchUserById(String(patientId));
  if (!patientResult.user || patientResult.user.user_type !== 'patient') {
    return res.status(404).json({ message: 'Paciente no encontrado' });
  }

  const matchResult = await fetchMatchedNutritionistIdsForPatient(String(patientId));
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
    const ratingRowsResult = await fetchNutritionistRatingRows(nutritionistIds);
    const ratingSummaryByNutritionist = buildNutritionistRatingSummaryMap(
      ratingRowsResult.ratings
    );
    const myRatingByNutritionist = new Map<string, DbNutritionistRating>();
    ratingRowsResult.ratings
      .filter((row) => row.patient_id === patientId)
      .forEach((row) => myRatingByNutritionist.set(row.nutritionist_id, row));

    const completedAppointmentResult =
      await fetchCompletedAppointmentNutritionistIdsForPatient(
        patientId,
        nutritionistIds
      );
    const completedAppointmentNutritionistIds = completedAppointmentResult.nutritionistIds;

    return res.status(200).json({
      message: 'Nutricionistas obtenidos',
      nutritionists: usersResult.users
        .filter((item) => item.user_type === 'nutritionist')
        .map((item) => {
          const ratingSummary = ratingSummaryByNutritionist.get(item.id) || {
            averageRating: null,
            totalRatings: 0,
          };
          const myRating = myRatingByNutritionist.get(item.id) || null;
          const allAppointments = appointmentsByNutritionist.get(item.id) || [];
          const upcomingAppointments = allAppointments.filter(
            (appointment) =>
              appointment.status !== 'cancelled' &&
              new Date(appointment.start_time).getTime() >= nowTs
          );
          const sortedByDateDesc = [...allAppointments].sort(
            (a, b) =>
              new Date(b.start_time).getTime() - new Date(a.start_time).getTime()
          );
          const lastAppointmentDate = sortedByDateDesc[0]?.start_time || null;
          const hasCompletedAppointment = completedAppointmentNutritionistIds.has(item.id);

          return {
            nutritionist: {
              ...mapDbUserToUser(item),
              isMatched: true,
              averageRating: ratingSummary.averageRating,
              totalRatings: ratingSummary.totalRatings,
              hasCompletedAppointment,
            },
            conversation: conversationByNutritionist.get(item.id) || null,
            appointments: allAppointments,
            upcomingAppointments,
            lastAppointmentDate,
            myRating: myRating
              ? {
                  score: myRating.score,
                  comment: myRating.comment,
                }
              : null,
            hasCompletedAppointment,
            canRate: hasCompletedAppointment,
            anamnesisStatus: hasCompletedAppointment ? 'completed' : 'pending',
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

app.get('/nutritionists/:nutritionistId/rating', requireAuth, async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }

  const nutritionistId = String(req.params.nutritionistId || '');
  const auth = getReqAuth(req);
  if (!nutritionistId) {
    return res.status(400).json({ message: 'nutritionistId es obligatorio' });
  }

  const nutritionistResult = await fetchUserById(String(nutritionistId));
  if (!nutritionistResult.user || nutritionistResult.user.user_type !== 'nutritionist') {
    return res.status(404).json({ message: 'Nutricionista no encontrado' });
  }

  try {
    const query = new URLSearchParams({
      select: 'id,nutritionist_id,patient_id,score,comment,created_at,updated_at',
      nutritionist_id: `eq.${nutritionistId}`,
      order: 'updated_at.desc',
    });
    const response = await fetch(
      `${supabaseUrl}/rest/v1/nutritionist_ratings?${query.toString()}`,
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
        message: 'No se pudo obtener calificaciones',
        supabaseError: errorPayload?.message || 'Unknown error',
      });
    }

    const rows = (await response.json()) as DbNutritionistRating[];
    const totalRatings = rows.length;
    const averageRating =
      totalRatings > 0
        ? Number(
            (
              rows.reduce((sum, item) => sum + Number(item.score || 0), 0) / totalRatings
            ).toFixed(2)
          )
        : null;

    const userRating =
      auth?.userType === 'patient' && auth.appUserId
        ? rows.find((row) => row.patient_id === auth.appUserId) || null
        : null;

    return res.status(200).json({
      message: 'Calificaciones obtenidas',
      nutritionistId,
      averageRating,
      totalRatings,
      userRating: userRating
        ? {
            id: userRating.id,
            score: userRating.score,
            comment: userRating.comment,
            updatedAt: userRating.updated_at,
          }
        : null,
    });
  } catch (error) {
    return res.status(500).json({
      message: 'No se pudo obtener calificaciones',
      supabaseError: error instanceof Error ? error.message : 'fetch failed',
    });
  }
});

app.get('/subscription/plans', requireAuth, async (_req, res) => {
  const plans = SUBSCRIPTION_PLAN_KEYS.map((planKey) => SUBSCRIPTION_PLAN_CATALOG[planKey]);
  return res.status(200).json({
    message: 'Planes de suscripción',
    plans,
  });
});

app.get(
  '/nutritionists/:nutritionistId/subscription',
  requireAuthParamMatch('nutritionistId'),
  async (req, res) => {
    if (!hasSupabaseConfig) {
      return res.status(500).json(missingConfigResponse);
    }

    const nutritionistId = String(req.params.nutritionistId || '');
    if (!nutritionistId) {
      return res.status(400).json({ message: 'nutritionistId es obligatorio' });
    }

    const nutritionistResult = await fetchUserById(String(nutritionistId));
    if (!nutritionistResult.user || nutritionistResult.user.user_type !== 'nutritionist') {
      return res.status(404).json({ message: 'Nutricionista no encontrado' });
    }

    const snapshotResult = await getSubscriptionSnapshotForNutritionist(nutritionistId);
    if (snapshotResult.error || !snapshotResult.snapshot) {
      return res.status(500).json({
        message: 'No se pudo obtener la suscripción',
        supabaseError: snapshotResult.error || 'Unknown error',
      });
    }

    const plans = SUBSCRIPTION_PLAN_KEYS.map((planKey) => SUBSCRIPTION_PLAN_CATALOG[planKey]);
    return res.status(200).json({
      message: 'Suscripción obtenida',
      subscription: snapshotResult.snapshot,
      plans,
    });
  }
);

app.patch(
  '/nutritionists/:nutritionistId/subscription',
  requireAuthParamMatch('nutritionistId'),
  async (req, res) => {
    if (!hasSupabaseConfig) {
      return res.status(500).json(missingConfigResponse);
    }

    const nutritionistId = String(req.params.nutritionistId || '');
    const body = req.body as Record<string, unknown>;
    const planKeyRaw = normalizeOptionalString(body.planKey);
    const billingCycleRaw = normalizeOptionalString(body.billingCycle);

    if (!nutritionistId || !planKeyRaw) {
      return res.status(400).json({ message: 'nutritionistId y planKey son obligatorios' });
    }
    if (!isSubscriptionPlanKey(planKeyRaw)) {
      return res.status(400).json({ message: 'planKey inválido' });
    }
    if (
      billingCycleRaw &&
      !(SUBSCRIPTION_BILLING_CYCLES as readonly string[]).includes(billingCycleRaw)
    ) {
      return res.status(400).json({ message: 'billingCycle inválido' });
    }

    const nutritionistResult = await fetchUserById(String(nutritionistId));
    if (!nutritionistResult.user || nutritionistResult.user.user_type !== 'nutritionist') {
      return res.status(404).json({ message: 'Nutricionista no encontrado' });
    }

    const upsertResult = await upsertNutritionistSubscription(
      nutritionistId,
      planKeyRaw,
      billingCycleRaw === 'yearly' ? 'yearly' : 'monthly'
    );
    if (upsertResult.error || !upsertResult.subscription) {
      return res.status(500).json({
        message: 'No se pudo actualizar la suscripción',
        supabaseError: upsertResult.error || 'Unknown error',
      });
    }

    const snapshotResult = await getSubscriptionSnapshotForNutritionist(nutritionistId);
    if (snapshotResult.error || !snapshotResult.snapshot) {
      return res.status(500).json({
        message: 'Suscripción actualizada pero no se pudo recalcular el resumen',
        supabaseError: snapshotResult.error || 'Unknown error',
      });
    }

    return res.status(200).json({
      message: 'Suscripción actualizada',
      subscription: snapshotResult.snapshot,
    });
  }
);

app.get(
  '/nutritionists/:nutritionistId/reminder-settings',
  requireAuthParamMatch('nutritionistId'),
  async (req, res) => {
    if (!hasSupabaseConfig) {
      return res.status(500).json(missingConfigResponse);
    }

    const nutritionistId = String(req.params.nutritionistId || '');
    if (!nutritionistId) {
      return res.status(400).json({ message: 'nutritionistId es obligatorio' });
    }

    const nutritionistResult = await fetchUserById(String(nutritionistId));
    if (!nutritionistResult.user || nutritionistResult.user.user_type !== 'nutritionist') {
      return res.status(404).json({ message: 'Nutricionista no encontrado' });
    }

    const settingsResult = await fetchNutritionistReminderSettings(nutritionistId);
    if (settingsResult.error && !isMissingReminderSettingsTableError(settingsResult.error)) {
      return res.status(500).json({
        message: 'No se pudo obtener la configuración de recordatorios',
        supabaseError: settingsResult.error,
      });
    }

    return res.status(200).json({
      message: 'Configuración de recordatorios obtenida',
      settings: buildReminderSettingsWithDefaults(nutritionistId, settingsResult.settings),
      templates: REMINDER_TEMPLATE_KEYS.map((templateKey) => REMINDER_TEMPLATE_CATALOG[templateKey]),
      channels: REMINDER_CHANNELS,
      persistenceAvailable: !isMissingReminderSettingsTableError(settingsResult.error),
    });
  }
);

app.patch(
  '/nutritionists/:nutritionistId/reminder-settings',
  requireAuthParamMatch('nutritionistId'),
  async (req, res) => {
    if (!hasSupabaseConfig) {
      return res.status(500).json(missingConfigResponse);
    }

    const nutritionistId = String(req.params.nutritionistId || '');
    const body = req.body as Record<string, unknown>;
    if (!nutritionistId) {
      return res.status(400).json({ message: 'nutritionistId es obligatorio' });
    }

    const nutritionistResult = await fetchUserById(String(nutritionistId));
    if (!nutritionistResult.user || nutritionistResult.user.user_type !== 'nutritionist') {
      return res.status(404).json({ message: 'Nutricionista no encontrado' });
    }

    const hasDeliveryChannel = Object.prototype.hasOwnProperty.call(body, 'deliveryChannel');
    const hasTemplateKey = Object.prototype.hasOwnProperty.call(body, 'templateKey');
    const hasAccentColor = Object.prototype.hasOwnProperty.call(body, 'accentColor');
    const hasBackgroundColor = Object.prototype.hasOwnProperty.call(body, 'backgroundColor');
    const hasTextColor = Object.prototype.hasOwnProperty.call(body, 'textColor');
    const hasCancellationNotice = Object.prototype.hasOwnProperty.call(
      body,
      'cancellationNotice'
    );
    const hasMatricula = Object.prototype.hasOwnProperty.call(body, 'matricula');
    const hasLogoOption = Object.prototype.hasOwnProperty.call(body, 'logoOption');
    const hasLogoData = Object.prototype.hasOwnProperty.call(body, 'logoData');
    const hasLogoSize = Object.prototype.hasOwnProperty.call(body, 'logoSize');
    const hasLogoPosition = Object.prototype.hasOwnProperty.call(body, 'logoPosition');
    if (
      !hasDeliveryChannel &&
      !hasTemplateKey &&
      !hasAccentColor &&
      !hasBackgroundColor &&
      !hasTextColor &&
      !hasCancellationNotice &&
      !hasMatricula &&
      !hasLogoOption &&
      !hasLogoData &&
      !hasLogoSize &&
      !hasLogoPosition
    ) {
      return res.status(400).json({
        message:
          'Enviá al menos un campo para actualizar (deliveryChannel, templateKey, accentColor, backgroundColor, textColor, cancellationNotice o matricula)',
      });
    }

    const deliveryChannelRaw = hasDeliveryChannel
      ? normalizeOptionalString(body.deliveryChannel)
      : null;
    const templateKeyRaw = hasTemplateKey ? normalizeOptionalString(body.templateKey) : null;
    const accentColor = hasAccentColor ? parseOptionalHexColor(body.accentColor) : null;
    const backgroundColor = hasBackgroundColor
      ? parseOptionalHexColor(body.backgroundColor)
      : null;
    const textColor = hasTextColor ? parseOptionalHexColor(body.textColor) : null;
    const cancellationNotice = hasCancellationNotice
      ? normalizeOptionalString(body.cancellationNotice)
      : null;
    const matriculaRaw = hasMatricula ? normalizeOptionalString(body.matricula) : undefined;
    const logoOptionRaw = hasLogoOption ? normalizeOptionalString(body.logoOption) : undefined;
    const logoDataRaw = hasLogoData ? normalizeOptionalString(body.logoData) : undefined;
    const logoSizeRaw = hasLogoSize ? normalizeOptionalString(body.logoSize) : undefined;
    const logoPositionRaw = hasLogoPosition ? normalizeOptionalString(body.logoPosition) : undefined;

    if (hasLogoOption && logoOptionRaw && !['none', 'mascot', 'custom'].includes(logoOptionRaw)) {
      return res.status(400).json({ message: 'logoOption inválido. Valores: none, mascot, custom' });
    }
    if (hasLogoSize && logoSizeRaw && !['sm', 'md', 'lg'].includes(logoSizeRaw)) {
      return res.status(400).json({ message: 'logoSize inválido. Valores: sm, md, lg' });
    }
    if (hasLogoPosition && logoPositionRaw && !['bottom-right', 'bottom-left', 'top-right', 'top-left'].includes(logoPositionRaw)) {
      return res.status(400).json({ message: 'logoPosition inválido. Valores: bottom-right, bottom-left, top-right, top-left' });
    }
    if (logoDataRaw && logoDataRaw.length > 200_000) {
      return res.status(400).json({ message: 'logoData supera el tamaño máximo permitido' });
    }

    if (hasDeliveryChannel && (!deliveryChannelRaw || !isReminderChannel(deliveryChannelRaw))) {
      return res.status(400).json({
        message: 'deliveryChannel inválido. Valores permitidos: none, email, whatsapp, both',
      });
    }
    if (hasTemplateKey && (!templateKeyRaw || !isReminderTemplateKey(templateKeyRaw))) {
      return res.status(400).json({
        message: 'templateKey inválido. Valores permitidos: classic, vino, midnight',
      });
    }
    if (accentColor === 'invalid' || backgroundColor === 'invalid' || textColor === 'invalid') {
      return res
        .status(400)
        .json({ message: 'Los colores deben estar en formato HEX #RRGGBB' });
    }
    if (hasCancellationNotice && !cancellationNotice) {
      return res.status(400).json({
        message: 'cancellationNotice no puede quedar vacío',
      });
    }
    if (cancellationNotice && cancellationNotice.length > 220) {
      return res.status(400).json({
        message: 'cancellationNotice no puede superar 220 caracteres',
      });
    }

    const upsertResult = await upsertNutritionistReminderSettings(nutritionistId, {
      delivery_channel: deliveryChannelRaw && isReminderChannel(deliveryChannelRaw) ? deliveryChannelRaw : undefined,
      template_key: templateKeyRaw && isReminderTemplateKey(templateKeyRaw) ? templateKeyRaw : undefined,
      accent_color: accentColor || undefined,
      background_color: backgroundColor || undefined,
      text_color: textColor || undefined,
      cancellation_notice: cancellationNotice || undefined,
      ...(matriculaRaw !== undefined ? { matricula: matriculaRaw || '' } : {}),
      ...(logoOptionRaw !== undefined ? { logo_option: logoOptionRaw as 'none' | 'mascot' | 'custom' } : {}),
      ...(logoDataRaw !== undefined ? { logo_data: logoDataRaw || '' } : {}),
      ...(logoSizeRaw !== undefined ? { logo_size: logoSizeRaw as 'sm' | 'md' | 'lg' } : {}),
      ...(logoPositionRaw !== undefined ? { logo_position: logoPositionRaw as 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left' } : {}),
    });

    if (upsertResult.error || !upsertResult.settings) {
      return res.status(500).json({
        message: 'No se pudo guardar la configuración de recordatorios',
        supabaseError: upsertResult.error || 'Unknown error',
      });
    }

    return res.status(200).json({
      message: 'Configuración de recordatorios actualizada',
      settings: buildReminderSettingsWithDefaults(nutritionistId, upsertResult.settings),
      templates: REMINDER_TEMPLATE_KEYS.map((templateKey) => REMINDER_TEMPLATE_CATALOG[templateKey]),
      channels: REMINDER_CHANNELS,
      persistenceAvailable: true,
    });
  }
);

app.post('/nutritionists/:nutritionistId/rating', requireAuth, async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }

  const nutritionistId = String(req.params.nutritionistId || '');
  const body = req.body as Record<string, unknown>;
  const patientId = normalizeOptionalString(body.patientId);
  const score = parseOptionalNumber(body.score);
  const comment = normalizeOptionalString(body.comment);
  const auth = getReqAuth(req);

  if (!nutritionistId || !patientId || score === null || score === 'invalid') {
    return res.status(400).json({ message: 'nutritionistId, patientId y score son obligatorios' });
  }
  if (!Number.isInteger(score) || score < 1 || score > 5) {
    return res.status(400).json({ message: 'score debe ser entero entre 1 y 5' });
  }
  if (!auth || auth.appUserId !== patientId || auth.userType !== 'patient') {
    return res.status(403).json({ message: 'Solo el paciente autenticado puede calificar' });
  }
  if (comment && comment.length > 1000) {
    return res.status(400).json({ message: 'comment no puede superar 1000 caracteres' });
  }

  const nutritionistResult = await fetchUserById(String(nutritionistId));
  if (!nutritionistResult.user || nutritionistResult.user.user_type !== 'nutritionist') {
    return res.status(404).json({ message: 'Nutricionista no encontrado' });
  }

  try {
    const acceptedMatchQuery = new URLSearchParams({
      select: 'id',
      patient_id: `eq.${patientId}`,
      nutritionist_id: `eq.${nutritionistId}`,
      status: 'eq.accepted',
      limit: '1',
    });
    const acceptedMatchResponse = await fetch(
      `${supabaseUrl}/rest/v1/match_invitations?${acceptedMatchQuery.toString()}`,
      {
        method: 'GET',
        headers: createSupabaseHeaders('return=representation', auth.accessToken),
      }
    );
    if (!acceptedMatchResponse.ok) {
      const errorPayload = (await acceptedMatchResponse.json().catch(() => null)) as
        | SupabaseErrorPayload
        | null;
      return res.status(500).json({
        message: 'No se pudo validar el match',
        supabaseError: errorPayload?.message || 'Unknown error',
      });
    }
    const acceptedMatchRows = (await acceptedMatchResponse.json()) as Array<{ id: string }>;
    if (acceptedMatchRows.length === 0) {
      return res.status(400).json({
        message: 'Solo podés calificar nutricionistas con match aceptado',
      });
    }

    const completedQuery = new URLSearchParams({
      select: 'id',
      patient_id: `eq.${patientId}`,
      nutritionist_id: `eq.${nutritionistId}`,
      status: 'eq.completed',
      limit: '1',
    });
    const completedResponse = await fetch(
      `${supabaseUrl}/rest/v1/appointments?${completedQuery.toString()}`,
      {
        method: 'GET',
        headers: createSupabaseHeaders('return=representation', auth.accessToken),
      }
    );
    if (!completedResponse.ok) {
      const errorPayload = (await completedResponse.json().catch(() => null)) as
        | SupabaseErrorPayload
        | null;
      return res.status(500).json({
        message: 'No se pudo validar turnos completados',
        supabaseError: errorPayload?.message || 'Unknown error',
      });
    }
    const completedRows = (await completedResponse.json()) as Array<{ id: string }>;
    if (completedRows.length === 0) {
      return res.status(400).json({
        message: 'Necesitás al menos un turno completado para calificar',
      });
    }

    const existingQuery = new URLSearchParams({
      select: 'id,nutritionist_id,patient_id,score,comment,created_at,updated_at',
      patient_id: `eq.${patientId}`,
      nutritionist_id: `eq.${nutritionistId}`,
      limit: '1',
    });
    const existingResponse = await fetch(
      `${supabaseUrl}/rest/v1/nutritionist_ratings?${existingQuery.toString()}`,
      {
        method: 'GET',
        headers: createSupabaseHeaders('return=representation', auth.accessToken),
      }
    );
    if (!existingResponse.ok) {
      const errorPayload = (await existingResponse.json().catch(() => null)) as
        | SupabaseErrorPayload
        | null;
      return res.status(500).json({
        message: 'No se pudo validar calificación previa',
        supabaseError: errorPayload?.message || 'Unknown error',
      });
    }
    const existingRows = (await existingResponse.json()) as DbNutritionistRating[];
    const existing = existingRows[0] || null;

    const writeResponse = await fetch(
      existing
        ? `${supabaseUrl}/rest/v1/nutritionist_ratings?id=eq.${existing.id}`
        : `${supabaseUrl}/rest/v1/nutritionist_ratings`,
      {
        method: existing ? 'PATCH' : 'POST',
        headers: createSupabaseHeaders('return=representation', auth.accessToken),
        body: JSON.stringify({
          nutritionist_id: nutritionistId,
          patient_id: patientId,
          score,
          comment: comment || null,
          updated_at: new Date().toISOString(),
        }),
      }
    );
    if (!writeResponse.ok) {
      const errorPayload = (await writeResponse.json().catch(() => null)) as
        | SupabaseErrorPayload
        | null;
      return res.status(500).json({
        message: 'No se pudo guardar la calificación',
        supabaseError: errorPayload?.message || 'Unknown error',
      });
    }

    const writtenRows = (await writeResponse.json()) as DbNutritionistRating[];
    const currentUserRating = writtenRows[0] || null;
    const allRatingsResult = await fetchNutritionistRatingRows([nutritionistId]);
    const summary = buildNutritionistRatingSummaryMap(allRatingsResult.ratings).get(
      nutritionistId
    ) || { averageRating: null, totalRatings: 0 };

    return res.status(200).json({
      message: existing ? 'Calificación actualizada' : 'Calificación creada',
      rating: currentUserRating,
      averageRating: summary.averageRating,
      totalRatings: summary.totalRatings,
      userRating: currentUserRating
        ? {
            id: currentUserRating.id,
            score: currentUserRating.score,
            comment: currentUserRating.comment,
            updatedAt: currentUserRating.updated_at,
          }
        : null,
    });
  } catch (error) {
    return res.status(500).json({
      message: 'No se pudo guardar la calificación',
      supabaseError: error instanceof Error ? error.message : 'fetch failed',
    });
  }
});

app.get('/nutritionists/:nutritionistId/product-feedback', requireAuthParamMatch('nutritionistId'), async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }

  const nutritionistId = String(req.params.nutritionistId || '');
  const queryText = normalizeOptionalString(
    typeof req.query.q === 'string' ? req.query.q : ''
  )?.toLowerCase();
  const categoryFilter = normalizeOptionalString(
    typeof req.query.category === 'string' ? req.query.category : ''
  )?.toLowerCase();
  const statusFilter = normalizeOptionalString(
    typeof req.query.status === 'string' ? req.query.status : ''
  )?.toLowerCase();

  if (!nutritionistId) {
    return res.status(400).json({ message: 'nutritionistId es obligatorio' });
  }

  const allowedCategories = new Set(['improvement', 'bug', 'feature']);
  if (categoryFilter && !allowedCategories.has(categoryFilter)) {
    return res.status(400).json({ message: 'category inválida' });
  }
  const allowedStatuses = new Set(['open', 'reviewed', 'planned', 'closed']);
  if (statusFilter && !allowedStatuses.has(statusFilter)) {
    return res.status(400).json({ message: 'status inválido' });
  }

  const nutritionistResult = await fetchUserById(nutritionistId);
  if (!nutritionistResult.user || nutritionistResult.user.user_type !== 'nutritionist') {
    return res.status(403).json({ message: 'Solo un nutricionista puede consultar feedback de producto' });
  }

  try {
    const query = new URLSearchParams({
      select: productFeedbackSelectColumns,
      nutritionist_id: `eq.${nutritionistId}`,
      order: 'created_at.desc',
      limit: '100',
    });
    if (categoryFilter) {
      query.set('category', `eq.${categoryFilter}`);
    }
    if (statusFilter) {
      query.set('status', `eq.${statusFilter}`);
    }

    const response = await fetch(
      `${supabaseUrl}/rest/v1/product_feedback_reports?${query.toString()}`,
      {
        method: 'GET',
        headers: createSupabaseHeaders(),
      }
    );
    if (!response.ok) {
      const errorPayload = (await response.json().catch(() => null)) as SupabaseErrorPayload | null;
      return res.status(500).json({
        message: 'No se pudo obtener feedback de producto',
        supabaseError: errorPayload?.message || 'Unknown error',
      });
    }

    const rows = (await response.json()) as DbProductFeedbackReport[];
    const filteredRows = queryText
      ? rows.filter((item) =>
          `${item.title || ''} ${item.description || ''} ${item.app_section || ''}`
            .toLowerCase()
            .includes(queryText)
        )
      : rows;

    return res.status(200).json({
      message: 'Feedback de producto obtenido',
      reports: filteredRows,
    });
  } catch (error) {
    return res.status(500).json({
      message: 'No se pudo obtener feedback de producto',
      supabaseError: error instanceof Error ? error.message : 'fetch failed',
    });
  }
});

app.post('/nutritionists/:nutritionistId/product-feedback', requireAuthParamMatch('nutritionistId'), async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }

  const { nutritionistId } = req.params;
  const body = req.body as Record<string, unknown>;
  const requesterId = normalizeOptionalString(body.requesterId);
  const category = normalizeOptionalString(body.category)?.toLowerCase();
  const title = normalizeOptionalString(body.title);
  const description = normalizeOptionalString(body.description);
  const appSection = normalizeOptionalString(body.appSection);

  if (!nutritionistId || !requesterId || !category || !title || !description) {
    return res.status(400).json({
      message: 'nutritionistId, requesterId, category, title y description son obligatorios',
    });
  }
  if (requesterId !== nutritionistId) {
    return res.status(403).json({ message: 'Solo el nutricionista puede enviar feedback de producto' });
  }
  if (!['improvement', 'bug', 'feature'].includes(category)) {
    return res.status(400).json({ message: 'category inválida' });
  }

  const nutritionistResult = await fetchUserById(String(nutritionistId));
  if (!nutritionistResult.user || nutritionistResult.user.user_type !== 'nutritionist') {
    return res.status(403).json({ message: 'Solo un nutricionista puede enviar feedback de producto' });
  }

  const nowIso = new Date().toISOString();
  const payload = {
    nutritionist_id: nutritionistId,
    category,
    title,
    description,
    app_section: appSection,
    status: 'open',
    created_at: nowIso,
    updated_at: nowIso,
  };

  try {
    const response = await fetch(`${supabaseUrl}/rest/v1/product_feedback_reports`, {
      method: 'POST',
      headers: createSupabaseHeaders('return=representation'),
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      const errorPayload = (await response.json().catch(() => null)) as SupabaseErrorPayload | null;
      return res.status(500).json({
        message: 'No se pudo guardar feedback de producto',
        supabaseError: errorPayload?.message || 'Unknown error',
      });
    }
    const rows = (await response.json()) as DbProductFeedbackReport[];
    return res.status(201).json({
      message: 'Feedback enviado',
      report: rows[0] || null,
    });
  } catch (error) {
    return res.status(500).json({
      message: 'No se pudo guardar feedback de producto',
      supabaseError: error instanceof Error ? error.message : 'fetch failed',
    });
  }
});

app.get('/nutritionists/:nutritionistId/patients', requireAuthParamMatch('nutritionistId'), async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }

  const nutritionistId = String(req.params.nutritionistId || '');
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

  const nutritionistResult = await fetchUserById(String(nutritionistId));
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

app.get('/nutritionists/:nutritionistId/patients/:patientId/clinical-record', requireAuthParamMatch('nutritionistId'), async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }

  const { nutritionistId, patientId } = req.params;
  if (!nutritionistId || !patientId) {
    return res.status(400).json({ message: 'nutritionistId y patientId son obligatorios' });
  }

  const allowedResult = await canPatientAndNutritionistWorkTogether(String(patientId), String(nutritionistId));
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

app.put('/nutritionists/:nutritionistId/patients/:patientId/clinical-record', requireAuthParamMatch('nutritionistId'), async (req, res) => {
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

  const allowedResult = await canPatientAndNutritionistWorkTogether(String(patientId), String(nutritionistId));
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

app.get('/nutritionists/:nutritionistId/patients/:patientId/anamnesis', requireAuthParamMatch('nutritionistId'), async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }

  const { nutritionistId, patientId } = req.params;
  if (!nutritionistId || !patientId) {
    return res.status(400).json({ message: 'nutritionistId y patientId son obligatorios' });
  }

  const allowedResult = await canPatientAndNutritionistWorkTogether(String(patientId), String(nutritionistId));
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
      select: anamnesisSelectColumns,
      patient_id: `eq.${patientId}`,
      nutritionist_id: `eq.${nutritionistId}`,
      limit: '1',
    });
    const response = await fetch(`${supabaseUrl}/rest/v1/patient_anamnesis?${query.toString()}`, {
      method: 'GET',
      headers: createSupabaseHeaders(),
    });
    if (!response.ok) {
      const errorPayload = (await response.json().catch(() => null)) as SupabaseErrorPayload | null;
      return res.status(500).json({
        message: 'No se pudo obtener anamnesis',
        supabaseError: errorPayload?.message || 'Unknown error',
      });
    }
    const rows = (await response.json()) as DbPatientAnamnesis[];
    return res.status(200).json({
      message: 'Anamnesis obtenida',
      anamnesis: rows[0] || null,
    });
  } catch (error) {
    return res.status(500).json({
      message: 'No se pudo obtener anamnesis',
      supabaseError: error instanceof Error ? error.message : 'fetch failed',
    });
  }
});

app.post('/nutritionists/:nutritionistId/patients/:patientId/anamnesis', requireAuthParamMatch('nutritionistId'), async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }

  const { nutritionistId, patientId } = req.params;
  const body = req.body as Record<string, unknown>;
  const requesterId = normalizeOptionalString(body.requesterId);

  if (!nutritionistId || !patientId || !requesterId) {
    return res.status(400).json({
      message: 'nutritionistId, patientId y requesterId son obligatorios',
    });
  }
  if (requesterId !== nutritionistId) {
    return res.status(403).json({ message: 'Solo el nutricionista puede solicitar anamnesis' });
  }

  const allowedResult = await canPatientAndNutritionistWorkTogether(String(patientId), String(nutritionistId));
  if (allowedResult.error) {
    return res.status(500).json({
      message: 'No se pudo validar relación paciente/nutricionista',
      supabaseError: allowedResult.error,
    });
  }
  if (!allowedResult.allowed) {
    return res.status(403).json({ message: 'No hay match aceptado entre paciente y nutricionista' });
  }

  const nowIso = new Date().toISOString();
  const payload = {
    patient_id: patientId,
    nutritionist_id: nutritionistId,
    status: 'pending',
    motivo_consulta: null,
    antecedentes_personales: null,
    medicamentos: null,
    antecedentes_familiares: null,
    alergias_intolerancias: null,
    restricciones_alimentarias: null,
    comidas_por_dia: null,
    consume_agua: null,
    consume_alcohol: null,
    consume_tabaco: null,
    actividad_fisica: null,
    horas_sueno: null,
    nivel_estres: null,
    peso_actual: null,
    talla: null,
    peso_deseado: null,
    objetivo_tratamiento: null,
    observaciones_paciente: null,
    requested_at: nowIso,
    completed_at: null,
    updated_at: nowIso,
  };

  try {
    const response = await fetch(`${supabaseUrl}/rest/v1/patient_anamnesis`, {
      method: 'POST',
      headers: createSupabaseHeaders('resolution=merge-duplicates,return=representation'),
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      const errorPayload = (await response.json().catch(() => null)) as SupabaseErrorPayload | null;
      return res.status(500).json({
        message: 'No se pudo enviar solicitud de anamnesis',
        supabaseError: errorPayload?.message || 'Unknown error',
      });
    }
    const rows = (await response.json()) as DbPatientAnamnesis[];
    return res.status(200).json({
      message: 'Solicitud de anamnesis enviada',
      anamnesis: rows[0] || null,
    });
  } catch (error) {
    return res.status(500).json({
      message: 'No se pudo enviar solicitud de anamnesis',
      supabaseError: error instanceof Error ? error.message : 'fetch failed',
    });
  }
});

app.get('/patients/:patientId/anamnesis', requireAuthParamMatch('patientId'), async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }

  const { patientId } = req.params;
  if (!patientId) {
    return res.status(400).json({ message: 'patientId es obligatorio' });
  }

  try {
    const query = new URLSearchParams({
      select: anamnesisSelectColumns,
      patient_id: `eq.${patientId}`,
      order: 'requested_at.desc,updated_at.desc',
      limit: '1',
    });
    const response = await fetch(`${supabaseUrl}/rest/v1/patient_anamnesis?${query.toString()}`, {
      method: 'GET',
      headers: createSupabaseHeaders(),
    });
    if (!response.ok) {
      const errorPayload = (await response.json().catch(() => null)) as SupabaseErrorPayload | null;
      return res.status(500).json({
        message: 'No se pudo obtener anamnesis del paciente',
        supabaseError: errorPayload?.message || 'Unknown error',
      });
    }
    const rows = (await response.json()) as DbPatientAnamnesis[];
    return res.status(200).json({
      message: 'Anamnesis obtenida',
      anamnesis: rows[0] || null,
    });
  } catch (error) {
    return res.status(500).json({
      message: 'No se pudo obtener anamnesis del paciente',
      supabaseError: error instanceof Error ? error.message : 'fetch failed',
    });
  }
});

app.put('/patients/:patientId/anamnesis/:anamnesisId', requireAuthParamMatch('patientId'), async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }

  const { patientId, anamnesisId } = req.params;
  if (!patientId || !anamnesisId) {
    return res.status(400).json({ message: 'patientId y anamnesisId son obligatorios' });
  }

  const body = req.body as Record<string, unknown>;
  const pesoActual = parseOptionalNumber(body.peso_actual);
  const talla = parseOptionalNumber(body.talla);
  const pesoDeseado = parseOptionalNumber(body.peso_deseado);

  if (pesoActual === 'invalid' || talla === 'invalid' || pesoDeseado === 'invalid') {
    return res.status(400).json({ message: 'Peso/talla inválidos' });
  }

  try {
    const existingQuery = new URLSearchParams({
      select: anamnesisSelectColumns,
      id: `eq.${anamnesisId}`,
      patient_id: `eq.${patientId}`,
      limit: '1',
    });
    const existingResponse = await fetch(
      `${supabaseUrl}/rest/v1/patient_anamnesis?${existingQuery.toString()}`,
      {
        method: 'GET',
        headers: createSupabaseHeaders(),
      }
    );
    if (!existingResponse.ok) {
      const errorPayload = (await existingResponse.json().catch(() => null)) as
        | SupabaseErrorPayload
        | null;
      return res.status(500).json({
        message: 'No se pudo validar anamnesis',
        supabaseError: errorPayload?.message || 'Unknown error',
      });
    }
    const existingRows = (await existingResponse.json()) as DbPatientAnamnesis[];
    const existing = existingRows[0] || null;
    if (!existing) {
      return res.status(404).json({ message: 'Anamnesis no encontrada' });
    }

    const allowedResult = await canPatientAndNutritionistWorkTogether(
      String(patientId),
      String(existing.nutritionist_id)
    );
    if (allowedResult.error) {
      return res.status(500).json({
        message: 'No se pudo validar relación paciente/nutricionista',
        supabaseError: allowedResult.error,
      });
    }
    if (!allowedResult.allowed) {
      return res.status(403).json({ message: 'No hay match aceptado con el nutricionista' });
    }

    const nowIso = new Date().toISOString();
    const payload = {
      status: 'completed',
      motivo_consulta: normalizeOptionalString(body.motivo_consulta),
      antecedentes_personales: normalizeOptionalString(body.antecedentes_personales),
      medicamentos: normalizeOptionalString(body.medicamentos),
      antecedentes_familiares: normalizeOptionalString(body.antecedentes_familiares),
      alergias_intolerancias: normalizeOptionalString(body.alergias_intolerancias),
      restricciones_alimentarias: normalizeOptionalString(body.restricciones_alimentarias),
      comidas_por_dia: normalizeOptionalString(body.comidas_por_dia),
      consume_agua: normalizeOptionalString(body.consume_agua),
      consume_alcohol: normalizeOptionalString(body.consume_alcohol),
      consume_tabaco: normalizeOptionalString(body.consume_tabaco),
      actividad_fisica: normalizeOptionalString(body.actividad_fisica),
      horas_sueno: normalizeOptionalString(body.horas_sueno),
      nivel_estres: normalizeOptionalString(body.nivel_estres),
      peso_actual: pesoActual,
      talla,
      peso_deseado: pesoDeseado,
      objetivo_tratamiento: normalizeOptionalString(body.objetivo_tratamiento),
      observaciones_paciente: normalizeOptionalString(body.observaciones_paciente),
      completed_at: nowIso,
      updated_at: nowIso,
    };

    const updateQuery = new URLSearchParams({
      id: `eq.${anamnesisId}`,
      patient_id: `eq.${patientId}`,
    });
    const updateResponse = await fetch(
      `${supabaseUrl}/rest/v1/patient_anamnesis?${updateQuery.toString()}`,
      {
        method: 'PATCH',
        headers: createSupabaseHeaders('return=representation'),
        body: JSON.stringify(payload),
      }
    );
    if (!updateResponse.ok) {
      const errorPayload = (await updateResponse.json().catch(() => null)) as
        | SupabaseErrorPayload
        | null;
      return res.status(500).json({
        message: 'No se pudo guardar anamnesis',
        supabaseError: errorPayload?.message || 'Unknown error',
      });
    }
    const rows = (await updateResponse.json()) as DbPatientAnamnesis[];
    return res.status(200).json({
      message: 'Anamnesis guardada',
      anamnesis: rows[0] || null,
    });
  } catch (error) {
    return res.status(500).json({
      message: 'No se pudo guardar anamnesis',
      supabaseError: error instanceof Error ? error.message : 'fetch failed',
    });
  }
});

app.get('/nutritionists/:nutritionistId/patients/:patientId/plans', requireAuthParamMatch('nutritionistId'), async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }
  const { nutritionistId, patientId } = req.params;
  if (!nutritionistId || !patientId) {
    return res.status(400).json({ message: 'nutritionistId y patientId son obligatorios' });
  }
  const allowedResult = await canPatientAndNutritionistWorkTogether(String(patientId), String(nutritionistId));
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

app.post('/nutritionists/:nutritionistId/patients/:patientId/plans', requireAuthParamMatch('nutritionistId'), async (req, res) => {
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

  const allowedResult = await canPatientAndNutritionistWorkTogether(String(patientId), String(nutritionistId));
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

app.patch('/nutritionists/:nutritionistId/patients/:patientId/plans/:planId', requireAuthParamMatch('nutritionistId'), async (req, res) => {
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

  const planResult = await fetchNutritionPlanById(String(planId));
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

app.get('/nutritionists/:nutritionistId/patients/:patientId/recipes', requireAuthParamMatch('nutritionistId'), async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }
  const { nutritionistId, patientId } = req.params;
  if (!nutritionistId || !patientId) {
    return res.status(400).json({ message: 'nutritionistId y patientId son obligatorios' });
  }
  const allowedResult = await canPatientAndNutritionistWorkTogether(String(patientId), String(nutritionistId));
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

app.post('/nutritionists/:nutritionistId/patients/:patientId/recipes', requireAuthParamMatch('nutritionistId'), async (req, res) => {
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

  const allowedResult = await canPatientAndNutritionistWorkTogether(String(patientId), String(nutritionistId));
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

app.get('/nutritionists/:nutritionistId/inventory', requireAuthParamMatch('nutritionistId'), async (req, res) => {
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
    await syncInventoryExpiryNotificationsForNutritionist(String(nutritionistId)).catch(() => null);

    return res.status(200).json({ message: 'Insumos obtenidos', items: filtered, summary });
  } catch (error) {
    return res.status(500).json({
      message: 'No se pudieron obtener insumos',
      supabaseError: error instanceof Error ? error.message : 'fetch failed',
    });
  }
});

app.post('/nutritionists/:nutritionistId/inventory', requireAuthParamMatch('nutritionistId'), async (req, res) => {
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

app.patch('/nutritionists/:nutritionistId/inventory/:itemId', requireAuthParamMatch('nutritionistId'), async (req, res) => {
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

  const existingResult = await fetchInventoryItemById(String(itemId), String(nutritionistId));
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

app.delete('/nutritionists/:nutritionistId/inventory/:itemId', requireAuthParamMatch('nutritionistId'), async (req, res) => {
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

app.post('/nutritionists/:nutritionistId/inventory/:itemId/movements', requireAuthParamMatch('nutritionistId'), async (req, res) => {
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

  const itemResult = await fetchInventoryItemById(String(itemId), String(nutritionistId));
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

app.get('/nutritionists/:nutritionistId/inventory/:itemId/movements', requireAuthParamMatch('nutritionistId'), async (req, res) => {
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

app.get('/patients/:patientId/plans', requireAuthParamMatch('patientId'), async (req, res) => {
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

app.get('/patients/:patientId/recipes', requireAuthParamMatch('patientId'), async (req, res) => {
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

app.post('/payments/mercadopago/preference', requireAuth, async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }
  const body = req.body as Record<string, unknown>;
  const appointmentId = normalizeOptionalString(body.appointmentId);
  const payerId = normalizeOptionalString(body.payerId);
  const auth = getReqAuth(req);

  if (!appointmentId || !payerId) {
    return res.status(400).json({ message: 'appointmentId y payerId son obligatorios' });
  }
  if (!auth || auth.appUserId !== payerId) {
    return res.status(403).json({ message: 'El payerId debe coincidir con el usuario autenticado' });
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
      headers: createSupabaseHeaders('return=representation', auth.accessToken),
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

app.get('/nutritionists/:nutritionistId/finance/summary', requireAuthParamMatch('nutritionistId'), async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }

  const { nutritionistId } = req.params;
  if (!nutritionistId) {
    return res.status(400).json({ message: 'nutritionistId es obligatorio' });
  }

  const range = parseDateRangeQuery(req.query);
  if (range.error) {
    return res.status(400).json({ message: range.error });
  }

  try {
    const appointmentsQuery = new URLSearchParams({
      select:
        'id,patient_id,nutritionist_id,slot_id,start_time,end_time,status,cancelled_at,created_at,updated_at',
      nutritionist_id: `eq.${nutritionistId}`,
      order: 'start_time.desc',
      limit: '250',
    });
    if (range.fromDateTime) {
      appointmentsQuery.append('start_time', `gte.${range.fromDateTime}`);
    }
    if (range.toDateTime) {
      appointmentsQuery.append('start_time', `lte.${range.toDateTime}`);
    }

    const appointmentsResponse = await fetch(
      `${supabaseUrl}/rest/v1/appointments?${appointmentsQuery.toString()}`,
      {
        method: 'GET',
        headers: createSupabaseHeaders(),
      }
    );
    if (!appointmentsResponse.ok) {
      return res.status(500).json({ message: 'No se pudieron obtener turnos para el resumen financiero' });
    }
    const appointments = (await appointmentsResponse.json()) as DbAppointment[];

    const paymentsQuery = new URLSearchParams({
      select:
        'id,appointment_id,patient_id,nutritionist_id,amount,provider,external_preference_id,external_payment_id,checkout_url,status,created_at,updated_at',
      nutritionist_id: `eq.${nutritionistId}`,
      order: 'updated_at.desc',
      limit: '400',
    });
    if (range.fromDateTime) {
      paymentsQuery.append('updated_at', `gte.${range.fromDateTime}`);
    }
    if (range.toDateTime) {
      paymentsQuery.append('updated_at', `lte.${range.toDateTime}`);
    }
    const paymentsResponse = await fetch(
      `${supabaseUrl}/rest/v1/appointment_payments?${paymentsQuery.toString()}`,
      {
        method: 'GET',
        headers: createSupabaseHeaders(),
      }
    );
    if (!paymentsResponse.ok) {
      return res.status(500).json({ message: 'No se pudieron obtener pagos para el resumen financiero' });
    }
    const payments = (await paymentsResponse.json()) as DbAppointmentPayment[];

    const expensesQuery = new URLSearchParams({
      select:
        'id,nutritionist_id,title,category,amount,expense_date,payment_method,notes,created_at,updated_at',
      nutritionist_id: `eq.${nutritionistId}`,
      order: 'expense_date.desc,created_at.desc',
      limit: '400',
    });
    if (range.fromDate) {
      expensesQuery.append('expense_date', `gte.${range.fromDate}`);
    }
    if (range.toDate) {
      expensesQuery.append('expense_date', `lte.${range.toDate}`);
    }
    const expensesResponse = await fetch(
      `${supabaseUrl}/rest/v1/nutritionist_expenses?${expensesQuery.toString()}`,
      {
        method: 'GET',
        headers: createSupabaseHeaders(),
      }
    );
    if (!expensesResponse.ok) {
      return res.status(500).json({ message: 'No se pudieron obtener gastos para el resumen financiero' });
    }
    const expenses = (await expensesResponse.json()) as DbNutritionistExpense[];

    let appointmentPayments: DbAppointmentPayment[] = [];
    if (appointments.length > 0) {
      const appointmentIds = Array.from(new Set(appointments.map((item) => item.id)));
      const paymentByAppointmentQuery = new URLSearchParams({
        select:
          'id,appointment_id,patient_id,nutritionist_id,amount,provider,external_preference_id,external_payment_id,checkout_url,status,created_at,updated_at',
        appointment_id: `in.(${appointmentIds.join(',')})`,
        order: 'updated_at.desc',
        limit: '500',
      });
      const paymentByAppointmentResponse = await fetch(
        `${supabaseUrl}/rest/v1/appointment_payments?${paymentByAppointmentQuery.toString()}`,
        {
          method: 'GET',
          headers: createSupabaseHeaders(),
        }
      );
      if (!paymentByAppointmentResponse.ok) {
        return res.status(500).json({
          message: 'No se pudo obtener el estado de pago por turno',
        });
      }
      appointmentPayments = (await paymentByAppointmentResponse.json()) as DbAppointmentPayment[];
    }

    const latestPaymentByAppointment = new Map<string, DbAppointmentPayment>();
    appointmentPayments.forEach((payment) => {
      if (!latestPaymentByAppointment.has(payment.appointment_id)) {
        latestPaymentByAppointment.set(payment.appointment_id, payment);
      }
    });

    const patientIds = Array.from(
      new Set([
        ...appointments.map((item) => item.patient_id),
        ...payments.map((item) => item.patient_id),
      ])
    );
    const usersResult = await fetchUsersByIds(patientIds);
    const patientById = new Map<string, DbUserRow>();
    usersResult.users.forEach((userRow) => patientById.set(userRow.id, userRow));

    const appointmentTracking = appointments.map((appointment) => {
      const latest = latestPaymentByAppointment.get(appointment.id);
      const patient = patientById.get(appointment.patient_id);
      return {
        appointment_id: appointment.id,
        appointment_status: appointment.status,
        start_time: appointment.start_time,
        end_time: appointment.end_time,
        patient_id: appointment.patient_id,
        patient_name: patient?.name || null,
        patient_email: patient?.email || null,
        payment_id: latest?.id || null,
        payment_status: latest?.status || 'untracked',
        amount: Number(latest?.amount || 0),
        provider: latest?.provider || null,
        payment_updated_at: latest?.updated_at || null,
      };
    });

    const normalizedPayments = payments.map((payment) => {
      const patient = patientById.get(payment.patient_id);
      return {
        ...payment,
        amount: Number(payment.amount || 0),
        patient_name: patient?.name || null,
        patient_email: patient?.email || null,
      };
    });

    const normalizedExpenses = expenses.map((expense) => ({
      ...expense,
      amount: Number(expense.amount || 0),
    }));

    // Fetch manual incomes
    const manualIncomesQuery = new URLSearchParams({
      select: 'id,nutritionist_id,title,category,amount,income_date,notes,created_at,updated_at',
      nutritionist_id: `eq.${nutritionistId}`,
      order: 'income_date.desc,created_at.desc',
      limit: '400',
    });
    if (range.fromDate) manualIncomesQuery.append('income_date', `gte.${range.fromDate}`);
    if (range.toDate) manualIncomesQuery.append('income_date', `lte.${range.toDate}`);
    const manualIncomesResponse = await fetch(
      `${supabaseUrl}/rest/v1/nutritionist_manual_incomes?${manualIncomesQuery.toString()}`,
      { method: 'GET', headers: createSupabaseHeaders() }
    );
    const rawManualIncomes = manualIncomesResponse.ok
      ? ((await manualIncomesResponse.json()) as DbNutritionistManualIncome[])
      : [];
    const manualIncomes = rawManualIncomes.map((i) => ({ ...i, amount: Number(i.amount || 0) }));

    const appointmentPaidIncome = normalizedPayments
      .filter((item) => item.status === 'paid')
      .reduce((sum, item) => sum + Number(item.amount || 0), 0);
    const manualIncomeTotal = manualIncomes.reduce((sum, item) => sum + Number(item.amount || 0), 0);
    const paidIncome = appointmentPaidIncome + manualIncomeTotal;
    const pendingIncome = normalizedPayments
      .filter((item) => item.status === 'pending')
      .reduce((sum, item) => sum + Number(item.amount || 0), 0);
    const expensesTotal = normalizedExpenses.reduce((sum, item) => sum + Number(item.amount || 0), 0);
    const net = paidIncome - expensesTotal;

    const paidAppointments = appointmentTracking.filter((item) => item.payment_status === 'paid').length;
    const pendingAppointments = appointmentTracking.filter(
      (item) => item.payment_status === 'pending' || item.payment_status === 'untracked'
    ).length;

    return res.status(200).json({
      message: 'Resumen financiero obtenido',
      range: {
        from: range.fromDate,
        to: range.toDate,
      },
      totals: {
        paidIncome,
        pendingIncome,
        expenses: expensesTotal,
        net,
        appointmentPaidIncome,
        manualIncomeTotal,
        paidAppointments,
        pendingAppointments,
        appointmentsTracked: appointmentTracking.length,
      },
      appointmentPayments: appointmentTracking,
      payments: normalizedPayments,
      expenses: normalizedExpenses,
      manualIncomes,
    });
  } catch (error) {
    return res.status(500).json({
      message: 'No se pudo obtener el resumen financiero',
      supabaseError: error instanceof Error ? error.message : 'fetch failed',
    });
  }
});

app.get('/nutritionists/:nutritionistId/finance/expenses', requireAuthParamMatch('nutritionistId'), async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }
  const { nutritionistId } = req.params;
  if (!nutritionistId) {
    return res.status(400).json({ message: 'nutritionistId es obligatorio' });
  }

  const range = parseDateRangeQuery(req.query);
  if (range.error) {
    return res.status(400).json({ message: range.error });
  }

  const queryText = normalizeOptionalString(req.query.q);
  const categoryFilter = normalizeOptionalString(req.query.category);

  try {
    const query = new URLSearchParams({
      select:
        'id,nutritionist_id,title,category,amount,expense_date,payment_method,notes,created_at,updated_at',
      nutritionist_id: `eq.${nutritionistId}`,
      order: 'expense_date.desc,created_at.desc',
      limit: '400',
    });
    if (range.fromDate) {
      query.append('expense_date', `gte.${range.fromDate}`);
    }
    if (range.toDate) {
      query.append('expense_date', `lte.${range.toDate}`);
    }
    const response = await fetch(`${supabaseUrl}/rest/v1/nutritionist_expenses?${query.toString()}`, {
      method: 'GET',
      headers: createSupabaseHeaders(),
    });
    if (!response.ok) {
      return res.status(500).json({ message: 'No se pudieron obtener gastos' });
    }
    const rows = (await response.json()) as DbNutritionistExpense[];
    const filtered = rows.filter((item) => {
      if (
        queryText &&
        !`${item.title || ''} ${item.category || ''} ${item.notes || ''}`
          .toLowerCase()
          .includes(queryText.toLowerCase())
      ) {
        return false;
      }
      if (
        categoryFilter &&
        (item.category || '').toLowerCase() !== categoryFilter.toLowerCase()
      ) {
        return false;
      }
      return true;
    });
    return res.status(200).json({
      message: 'Gastos obtenidos',
      expenses: filtered.map((item) => ({ ...item, amount: Number(item.amount || 0) })),
    });
  } catch (error) {
    return res.status(500).json({
      message: 'No se pudieron obtener gastos',
      supabaseError: error instanceof Error ? error.message : 'fetch failed',
    });
  }
});

app.post('/nutritionists/:nutritionistId/finance/expenses', requireAuthParamMatch('nutritionistId'), async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }
  const { nutritionistId } = req.params;
  const body = req.body as Record<string, unknown>;
  const requesterId = normalizeOptionalString(body.requesterId);
  const title = normalizeOptionalString(body.title);
  const category = normalizeOptionalString(body.category);
  const amount = parseOptionalNumber(body.amount);
  const expenseDate = parseIsoDateOnly(body.expenseDate);
  const paymentMethod = normalizeOptionalString(body.paymentMethod);
  const notes = normalizeOptionalString(body.notes);

  if (!nutritionistId || !requesterId || requesterId !== nutritionistId) {
    return res.status(400).json({ message: 'requesterId inválido' });
  }
  if (!title) {
    return res.status(400).json({ message: 'title es obligatorio' });
  }
  if (amount === 'invalid' || amount === null || amount <= 0) {
    return res.status(400).json({ message: 'amount debe ser mayor que 0' });
  }
  if (expenseDate === 'invalid' || !expenseDate) {
    return res.status(400).json({ message: 'expenseDate debe tener formato YYYY-MM-DD' });
  }

  try {
    const response = await fetch(`${supabaseUrl}/rest/v1/nutritionist_expenses`, {
      method: 'POST',
      headers: createSupabaseHeaders(),
      body: JSON.stringify({
        nutritionist_id: nutritionistId,
        title,
        category,
        amount,
        expense_date: expenseDate,
        payment_method: paymentMethod,
        notes,
      }),
    });
    if (!response.ok) {
      return res.status(500).json({ message: 'No se pudo crear el gasto' });
    }
    const rows = (await response.json()) as DbNutritionistExpense[];
    return res.status(201).json({
      message: 'Gasto creado',
      expense: rows[0] || null,
    });
  } catch (error) {
    return res.status(500).json({
      message: 'No se pudo crear el gasto',
      supabaseError: error instanceof Error ? error.message : 'fetch failed',
    });
  }
});

app.patch('/nutritionists/:nutritionistId/finance/expenses/:expenseId', requireAuthParamMatch('nutritionistId'), async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }
  const { nutritionistId, expenseId } = req.params;
  const body = req.body as Record<string, unknown>;
  const requesterId = normalizeOptionalString(body.requesterId);
  if (!nutritionistId || !expenseId || !requesterId || requesterId !== nutritionistId) {
    return res.status(400).json({ message: 'Parámetros inválidos' });
  }

  const payload: Record<string, unknown> = {};
  if (body.title !== undefined) {
    const title = normalizeOptionalString(body.title);
    if (!title) {
      return res.status(400).json({ message: 'title no puede ser vacío' });
    }
    payload.title = title;
  }
  if (body.category !== undefined) payload.category = normalizeOptionalString(body.category);
  if (body.paymentMethod !== undefined) payload.payment_method = normalizeOptionalString(body.paymentMethod);
  if (body.notes !== undefined) payload.notes = normalizeOptionalString(body.notes);
  if (body.amount !== undefined) {
    const amount = parseOptionalNumber(body.amount);
    if (amount === 'invalid' || amount === null || amount <= 0) {
      return res.status(400).json({ message: 'amount debe ser mayor que 0' });
    }
    payload.amount = amount;
  }
  if (body.expenseDate !== undefined) {
    const expenseDate = parseIsoDateOnly(body.expenseDate);
    if (expenseDate === 'invalid' || !expenseDate) {
      return res.status(400).json({ message: 'expenseDate debe tener formato YYYY-MM-DD' });
    }
    payload.expense_date = expenseDate;
  }

  if (Object.keys(payload).length === 0) {
    return res.status(400).json({ message: 'No hay cambios para actualizar' });
  }
  payload.updated_at = new Date().toISOString();

  try {
    const response = await fetch(
      `${supabaseUrl}/rest/v1/nutritionist_expenses?id=eq.${expenseId}&nutritionist_id=eq.${nutritionistId}`,
      {
        method: 'PATCH',
        headers: createSupabaseHeaders(),
        body: JSON.stringify(payload),
      }
    );
    if (!response.ok) {
      return res.status(500).json({ message: 'No se pudo actualizar el gasto' });
    }
    const rows = (await response.json()) as DbNutritionistExpense[];
    if (!rows[0]) {
      return res.status(404).json({ message: 'Gasto no encontrado' });
    }
    return res.status(200).json({ message: 'Gasto actualizado', expense: rows[0] });
  } catch (error) {
    return res.status(500).json({
      message: 'No se pudo actualizar el gasto',
      supabaseError: error instanceof Error ? error.message : 'fetch failed',
    });
  }
});

app.delete('/nutritionists/:nutritionistId/finance/expenses/:expenseId', requireAuthParamMatch('nutritionistId'), async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }
  const { nutritionistId, expenseId } = req.params;
  const body = (req.body || {}) as Record<string, unknown>;
  const requesterId =
    normalizeOptionalString(body.requesterId) ||
    normalizeOptionalString(req.query.requesterId as string | undefined);

  if (!nutritionistId || !expenseId || !requesterId || requesterId !== nutritionistId) {
    return res.status(400).json({ message: 'Parámetros inválidos' });
  }

  try {
    const response = await fetch(
      `${supabaseUrl}/rest/v1/nutritionist_expenses?id=eq.${expenseId}&nutritionist_id=eq.${nutritionistId}`,
      {
        method: 'DELETE',
        headers: createSupabaseHeaders(),
      }
    );
    if (!response.ok) {
      return res.status(500).json({ message: 'No se pudo eliminar el gasto' });
    }
    return res.status(200).json({ message: 'Gasto eliminado' });
  } catch (error) {
    return res.status(500).json({
      message: 'No se pudo eliminar el gasto',
      supabaseError: error instanceof Error ? error.message : 'fetch failed',
    });
  }
});

// ─── Manual Incomes ───────────────────────────────────────────────────────────

// POST /nutritionists/:nutritionistId/finance/incomes — register a manual income
app.post('/nutritionists/:nutritionistId/finance/incomes', requireAuthParamMatch('nutritionistId'), async (req, res) => {
  if (!hasSupabaseConfig) return res.status(500).json(missingConfigResponse);
  const { nutritionistId } = req.params;
  const body = req.body as Record<string, unknown>;

  const title = normalizeOptionalString(body.title);
  const category = normalizeOptionalString(body.category);
  const amount = Number(body.amount || 0);
  const incomeDate = normalizeOptionalString(body.incomeDate);
  const notes = normalizeOptionalString(body.notes);

  if (!title) return res.status(400).json({ message: 'El título es obligatorio' });
  if (!Number.isFinite(amount) || amount <= 0) return res.status(400).json({ message: 'El monto debe ser mayor que 0' });
  if (!incomeDate || !/^\d{4}-\d{2}-\d{2}$/.test(incomeDate)) return res.status(400).json({ message: 'La fecha debe tener formato YYYY-MM-DD' });

  try {
    const response = await fetch(`${supabaseUrl}/rest/v1/nutritionist_manual_incomes`, {
      method: 'POST',
      headers: createSupabaseHeaders('return=representation'),
      body: JSON.stringify({ nutritionist_id: nutritionistId, title, category, amount, income_date: incomeDate, notes }),
    });
    const created = await response.json();
    return res.status(201).json({ message: 'Ingreso registrado', income: Array.isArray(created) ? created[0] : created });
  } catch (error) {
    return res.status(500).json({ message: 'No se pudo guardar el ingreso', supabaseError: error instanceof Error ? error.message : 'Unknown' });
  }
});

// DELETE /nutritionists/:nutritionistId/finance/incomes/:incomeId — delete manual income
app.delete('/nutritionists/:nutritionistId/finance/incomes/:incomeId', requireAuthParamMatch('nutritionistId'), async (req, res) => {
  if (!hasSupabaseConfig) return res.status(500).json(missingConfigResponse);
  const { nutritionistId, incomeId } = req.params;
  if (!incomeId) return res.status(400).json({ message: 'incomeId es obligatorio' });

  try {
    await fetch(
      `${supabaseUrl}/rest/v1/nutritionist_manual_incomes?id=eq.${incomeId}&nutritionist_id=eq.${nutritionistId}`,
      { method: 'DELETE', headers: createSupabaseHeaders() }
    );
    return res.status(200).json({ message: 'Ingreso eliminado' });
  } catch (error) {
    return res.status(500).json({ message: 'No se pudo eliminar el ingreso', supabaseError: error instanceof Error ? error.message : 'Unknown' });
  }
});

app.patch('/nutritionists/:nutritionistId/appointments/:appointmentId/payment-status', requireAuthParamMatch('nutritionistId'), async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }

  const nutritionistId = String(req.params?.nutritionistId || '');
  const appointmentId = String(req.params?.appointmentId || '');
  const body = req.body as Record<string, unknown>;
  const requesterId = normalizeOptionalString(body.requesterId);
  const nextStatus = normalizeOptionalString(body.status)?.toLowerCase();
  const amount = parseOptionalNumber(body.amount);
  const provider = normalizeOptionalString(body.provider) || 'manual';

  if (!nutritionistId || !appointmentId || !requesterId || requesterId !== nutritionistId) {
    return res.status(400).json({ message: 'Parámetros inválidos' });
  }
  if (!nextStatus || !PAYMENT_STATUS_OPTIONS.includes(nextStatus as (typeof PAYMENT_STATUS_OPTIONS)[number])) {
    return res.status(400).json({ message: 'status inválido' });
  }
  if (amount === 'invalid' || (amount !== null && amount <= 0)) {
    return res.status(400).json({ message: 'amount debe ser mayor que 0' });
  }

  const appointmentResult = await fetchAppointmentById(appointmentId);
  if (appointmentResult.error || !appointmentResult.appointment) {
    return res.status(404).json({ message: 'Turno no encontrado' });
  }
  const appointment = appointmentResult.appointment;
  if (appointment.nutritionist_id !== nutritionistId) {
    return res.status(403).json({ message: 'No tenés permiso para modificar este turno' });
  }

  const latestPaymentResult = await fetchLatestAppointmentPaymentByAppointmentId(appointmentId);
  if (latestPaymentResult.error) {
    return res.status(500).json({ message: 'No se pudo verificar pago existente' });
  }

  let resolvedAmount = amount;
  if (resolvedAmount === null) {
    if (latestPaymentResult.payment) {
      resolvedAmount = Number(latestPaymentResult.payment.amount || 0);
    } else {
      const nutritionistResult = await fetchUserById(nutritionistId);
      resolvedAmount = Number(nutritionistResult.user?.consultation_price || 0);
    }
  }

  if (!Number.isFinite(Number(resolvedAmount)) || Number(resolvedAmount) <= 0) {
    return res.status(400).json({
      message: 'No hay monto válido. Enviá amount o configurá consultationPrice',
    });
  }

  try {
    if (latestPaymentResult.payment) {
      const payload: Record<string, unknown> = {
        status: nextStatus,
        updated_at: new Date().toISOString(),
      };
      payload.provider = provider;
      if (resolvedAmount !== null) {
        payload.amount = resolvedAmount;
      }

      const response = await fetch(
        `${supabaseUrl}/rest/v1/appointment_payments?id=eq.${latestPaymentResult.payment.id}&nutritionist_id=eq.${nutritionistId}`,
        {
          method: 'PATCH',
          headers: createSupabaseHeaders(),
          body: JSON.stringify(payload),
        }
      );
      if (!response.ok) {
        return res.status(500).json({ message: 'No se pudo actualizar estado de pago' });
      }
      const rows = (await response.json()) as DbAppointmentPayment[];
      return res.status(200).json({
        message: 'Estado de pago actualizado',
        payment: rows[0] || null,
      });
    }

    const createResponse = await fetch(`${supabaseUrl}/rest/v1/appointment_payments`, {
      method: 'POST',
      headers: createSupabaseHeaders(),
      body: JSON.stringify({
        appointment_id: appointment.id,
        patient_id: appointment.patient_id,
        nutritionist_id: nutritionistId,
        amount: resolvedAmount,
        provider,
        status: nextStatus,
      }),
    });
    if (!createResponse.ok) {
      return res.status(500).json({ message: 'No se pudo crear registro de pago' });
    }
    const rows = (await createResponse.json()) as DbAppointmentPayment[];
    return res.status(201).json({
      message: 'Registro de pago creado',
      payment: rows[0] || null,
    });
  } catch (error) {
    return res.status(500).json({
      message: 'No se pudo actualizar pago del turno',
      supabaseError: error instanceof Error ? error.message : 'fetch failed',
    });
  }
});

app.get('/conversations/:conversationId/messages', requireAuth, async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }

  const { conversationId } = req.params;
  const requesterId =
    typeof req.query.requesterId === 'string' ? req.query.requesterId : undefined;
  const auth = getReqAuth(req);

  if (!conversationId || !requesterId) {
    return res.status(400).json({ message: 'conversationId y requesterId son obligatorios' });
  }
  if (!auth || requesterId !== auth.appUserId) {
    return res.status(403).json({ message: 'requesterId debe coincidir con el usuario autenticado' });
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
        headers: createSupabaseHeaders('return=representation', auth.accessToken),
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
        headers: createSupabaseHeaders('return=representation', auth.accessToken),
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

app.post('/conversations/:conversationId/messages', requireAuth, async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }

  const { conversationId } = req.params;
  const body = req.body as Record<string, unknown>;
  const senderId = normalizeOptionalString(body.senderId);
  const content = normalizeOptionalString(body.content);
  const auth = getReqAuth(req);

  if (!conversationId || !senderId || !content) {
    return res.status(400).json({
      message: 'conversationId, senderId y content son obligatorios',
    });
  }
  if (!auth || senderId !== auth.appUserId) {
    return res.status(403).json({ message: 'senderId debe coincidir con el usuario autenticado' });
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
        headers: createSupabaseHeaders('return=representation', auth.accessToken),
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
      headers: createSupabaseHeaders('return=representation', auth.accessToken),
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
    const recipientId =
      conversation.patient_id === senderId
        ? conversation.nutritionist_id
        : conversation.patient_id;
    const senderResult = await fetchUserById(senderId);
    const senderName = senderResult.user?.name || 'Nuevo mensaje';
    await sendPushNotificationToUser(recipientId, {
      title: 'Nuevo mensaje',
      body: `${senderName}: ${content.slice(0, 90)}`,
      data: {
        screen: 'Chat',
        params: {
          conversationId,
          peerName: senderName,
        },
      },
    });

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

app.get('/nutritionists/:nutritionistId/availability-templates', requireAuthParamMatch('nutritionistId'), async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }

  const { nutritionistId } = req.params;
  if (!nutritionistId) {
    return res.status(400).json({ message: 'nutritionistId es obligatorio' });
  }

  const nutritionist = await fetchUserById(String(nutritionistId));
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

app.post('/nutritionists/:nutritionistId/availability-templates', requireAuthParamMatch('nutritionistId'), async (req, res) => {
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
  requireAuthParamMatch('nutritionistId'),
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

app.delete('/nutritionists/:nutritionistId/availability-templates/:templateId', requireAuthParamMatch('nutritionistId'), async (req, res) => {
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

app.get('/nutritionists/:nutritionistId/availability', requireAuth, async (req, res) => {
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

app.post('/nutritionists/:nutritionistId/availability', requireAuthParamMatch('nutritionistId'), async (req, res) => {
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

app.patch('/nutritionists/:nutritionistId/availability/:slotId', requireAuthParamMatch('nutritionistId'), async (req, res) => {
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

  const slotResult = await fetchAvailabilitySlotById(String(slotId));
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

app.delete('/nutritionists/:nutritionistId/availability/:slotId', requireAuthParamMatch('nutritionistId'), async (req, res) => {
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

  const slotResult = await fetchAvailabilitySlotById(String(slotId));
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

app.post('/appointments', requireAuth, async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }

  const body = req.body as Record<string, unknown>;
  const patientId = normalizeOptionalString(body.patientId);
  const nutritionistId = normalizeOptionalString(body.nutritionistId);
  const slotId = normalizeOptionalString(body.slotId);
  const auth = getReqAuth(req);

  if (!patientId || !nutritionistId || !slotId) {
    return res.status(400).json({
      message: 'patientId, nutritionistId y slotId son obligatorios',
    });
  }
  if (!auth || auth.appUserId !== patientId) {
    return res.status(403).json({ message: 'Solo el paciente autenticado puede reservar un turno' });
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
      headers: createSupabaseHeaders('return=representation', auth.accessToken),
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
      headers: createSupabaseHeaders('return=representation', auth.accessToken),
      body: JSON.stringify({
        is_booked: true,
        appointment_id: appointment.id,
      }),
    });

    await scheduleAppointmentReminder(patientId, appointment.id, appointment.start_time);
    const appointmentLabel = new Date(appointment.start_time).toLocaleString('es-AR');
    await Promise.all([
      sendPushNotificationToUser(nutritionistId, {
        title: 'Nuevo turno reservado',
        body: `${patient.user.name} reservó un turno para ${appointmentLabel}.`,
        data: { screen: 'Appointments' },
      }),
      sendPushNotificationToUser(patientId, {
        title: 'Turno confirmado',
        body: `Tu turno con ${nutritionist.user.name} quedó confirmado para ${appointmentLabel}.`,
        data: { screen: 'Appointments' },
      }),
    ]);

    const reminderSettingsResult = await fetchNutritionistReminderSettings(nutritionistId);
    const reminderSettings = buildReminderSettingsWithDefaults(
      nutritionistId,
      reminderSettingsResult.settings
    );
    const reminderTemplateKey = isReminderTemplateKey(reminderSettings.template_key)
      ? reminderSettings.template_key
      : 'classic';
    const reminderTemplate = REMINDER_TEMPLATE_CATALOG[reminderTemplateKey];
    const resolvedLicense =
      reminderSettings.matricula || resolveNutritionistLicense(nutritionist.user);
    const reminderText = buildAppointmentReminderText({
      nutritionistName: nutritionist.user.name,
      nutritionistLicense: resolvedLicense,
      patientName: patient.user.name,
      startIso: appointment.start_time,
      endIso: appointment.end_time,
      locationName: slot.location_name,
      locationAddress: slot.location_address,
      cancellationNotice: reminderSettings.cancellation_notice,
    });
    const reminderHtml = buildAppointmentReminderHtml({
      nutritionistName: nutritionist.user.name,
      nutritionistLicense: resolvedLicense,
      patientName: patient.user.name,
      startIso: appointment.start_time,
      endIso: appointment.end_time,
      locationName: slot.location_name,
      locationAddress: slot.location_address,
      cancellationNotice: reminderSettings.cancellation_notice,
      design: {
        accent_color: reminderSettings.accent_color || reminderTemplate.accent_color,
        background_color:
          reminderSettings.background_color || reminderTemplate.background_color,
        text_color: reminderSettings.text_color || reminderTemplate.text_color,
      },
    });
    const reminderWhatsappUrl = buildWhatsAppUrl(patient.user.phone, reminderText);
    const shouldSendEmail =
      reminderSettings.delivery_channel === 'email' ||
      reminderSettings.delivery_channel === 'both';
    const shouldSendWhatsApp =
      reminderSettings.delivery_channel === 'whatsapp' ||
      reminderSettings.delivery_channel === 'both';

    let reminderEmailResult: { attempted: boolean; sent: boolean; error?: string } = {
      attempted: false,
      sent: false,
    };
    let reminderWhatsAppResult: { attempted: boolean; sent: boolean; error?: string } = {
      attempted: false,
      sent: false,
    };
    if (shouldSendEmail) {
      reminderEmailResult = await sendAppointmentReminderEmail({
        toEmail: patient.user.email,
        subject: `Recordatorio de turno con ${nutritionist.user.name}`,
        html: reminderHtml,
        text: reminderText,
      });
    }
    if (shouldSendWhatsApp) {
      reminderWhatsAppResult = await sendAppointmentReminderWhatsApp({
        toPhone: patient.user.phone,
        message: reminderText,
      });
    }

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
      reminders: {
        settings: {
          ...reminderSettings,
          template_name: reminderTemplate.name,
        },
        dispatch: {
          email: reminderEmailResult,
          whatsapp: {
            ...reminderWhatsAppResult,
            fallbackUrl: reminderWhatsAppResult.sent ? null : reminderWhatsappUrl,
          },
        },
        warning:
          reminderSettingsResult.error &&
          !isMissingReminderSettingsTableError(reminderSettingsResult.error)
            ? reminderSettingsResult.error
            : null,
      },
    });
  } catch (error) {
    return res.status(500).json({
      message: 'No se pudo reservar turno',
      supabaseError: error instanceof Error ? error.message : 'fetch failed',
    });
  }
});

app.get('/appointments', requireAuth, async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }

  const userId = typeof req.query.userId === 'string' ? req.query.userId : '';
  const auth = getReqAuth(req);
  if (!userId) {
    return res.status(400).json({ message: 'userId es obligatorio' });
  }
  if (!auth || auth.appUserId !== userId) {
    return res.status(403).json({ message: 'Solo podés listar tus propios turnos' });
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
      headers: createSupabaseHeaders('return=representation', auth.accessToken),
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

app.post('/appointments/:appointmentId/cancel', requireAuth, async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }

  const { appointmentId } = req.params;
  const body = req.body as Record<string, unknown>;
  const userId = normalizeOptionalString(body.userId);
  const auth = getReqAuth(req);

  if (!appointmentId || !userId) {
    return res.status(400).json({ message: 'appointmentId y userId son obligatorios' });
  }
  if (!auth || auth.appUserId !== userId) {
    return res.status(403).json({ message: 'userId debe coincidir con el usuario autenticado' });
  }

  const appointmentResult = await fetchAppointmentById(String(appointmentId));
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
      headers: createSupabaseHeaders('return=representation', auth.accessToken),
      body: JSON.stringify({
        status: 'cancelled',
        cancelled_at: new Date().toISOString(),
      }),
    });

    await fetch(`${supabaseUrl}/rest/v1/nutritionist_availability?id=eq.${appointment.slot_id}`, {
      method: 'PATCH',
      headers: createSupabaseHeaders('return=representation', auth.accessToken),
      body: JSON.stringify({
        is_booked: false,
        appointment_id: null,
      }),
    });

    await fetch(
      `${supabaseUrl}/rest/v1/notifications?appointment_id=eq.${appointmentId}&type=eq.appointment_reminder`,
      {
        method: 'DELETE',
        headers: createSupabaseHeaders('return=representation', auth.accessToken),
      }
    );

    const actorResult = await fetchUserById(userId);
    const actorName = actorResult.user?.name || 'Un usuario';
    const otherUserId =
      appointment.patient_id === userId ? appointment.nutritionist_id : appointment.patient_id;
    await sendPushNotificationToUser(otherUserId, {
      title: 'Turno cancelado',
      body: `${actorName} canceló un turno.`,
      data: { screen: 'Appointments' },
    });

    return res.status(200).json({ message: 'Turno cancelado' });
  } catch (error) {
    return res.status(500).json({
      message: 'No se pudo cancelar el turno',
      supabaseError: error instanceof Error ? error.message : 'fetch failed',
    });
  }
});

app.post('/appointments/:appointmentId/confirm', requireAuth, async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }

  const { appointmentId } = req.params;
  const body = req.body as Record<string, unknown>;
  const userId = normalizeOptionalString(body.userId);
  const auth = getReqAuth(req);

  if (!appointmentId || !userId) {
    return res.status(400).json({ message: 'appointmentId y userId son obligatorios' });
  }
  if (!auth || auth.appUserId !== userId) {
    return res.status(403).json({ message: 'userId debe coincidir con el usuario autenticado' });
  }

  const appointmentResult = await fetchAppointmentById(String(appointmentId));
  if (appointmentResult.error) {
    return res.status(500).json({ message: 'No se pudo obtener el turno', supabaseError: appointmentResult.error });
  }
  const appointment = appointmentResult.appointment;
  if (!appointment) {
    return res.status(404).json({ message: 'Turno no encontrado' });
  }
  if (appointment.patient_id !== userId && appointment.nutritionist_id !== userId) {
    return res.status(403).json({ message: 'No tienes permiso para confirmar este turno' });
  }
  if (appointment.status === 'cancelled') {
    return res.status(400).json({ message: 'No se puede confirmar un turno cancelado' });
  }
  if (appointment.status === 'confirmed') {
    return res.status(400).json({ message: 'El turno ya está confirmado' });
  }

  try {
    const patchRes = await fetch(`${supabaseUrl}/rest/v1/appointments?id=eq.${appointmentId}`, {
      method: 'PATCH',
      headers: createSupabaseHeaders('return=representation'),
      body: JSON.stringify({ status: 'confirmed' }),
    });
    if (!patchRes.ok) {
      const patchErr = await patchRes.text().catch(() => '');
      return res.status(500).json({ message: 'No se pudo confirmar el turno', supabaseError: patchErr });
    }
    const updated = await patchRes.json().catch(() => []);
    if (!Array.isArray(updated) || updated.length === 0) {
      return res.status(500).json({ message: 'No se pudo confirmar el turno' });
    }

    const actorResult = await fetchUserById(userId);
    const actorName = actorResult.user?.name || 'Un usuario';
    const otherUserId = appointment.patient_id === userId ? appointment.nutritionist_id : appointment.patient_id;
    const appointmentLabel = new Date(appointment.start_time).toLocaleString('es-AR');
    await sendPushNotificationToUser(otherUserId, {
      title: 'Turno confirmado',
      body: `${actorName} confirmó el turno del ${appointmentLabel}.`,
      data: { screen: 'Appointments' },
    });

    return res.status(200).json({ message: 'Turno confirmado' });
  } catch (error) {
    return res.status(500).json({
      message: 'No se pudo confirmar el turno',
      supabaseError: error instanceof Error ? error.message : 'fetch failed',
    });
  }
});

app.post('/appointments/:appointmentId/send-reminder', requireAuth, async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }

  const { appointmentId } = req.params;
  const body = req.body as Record<string, unknown>;
  const nutritionistId = normalizeOptionalString(body.nutritionistId);
  const auth = getReqAuth(req);

  if (!appointmentId || !nutritionistId) {
    return res.status(400).json({ message: 'appointmentId y nutritionistId son obligatorios' });
  }
  if (!auth || auth.appUserId !== nutritionistId) {
    return res.status(403).json({ message: 'Solo el nutricionista autenticado puede enviar el recordatorio' });
  }

  const appointmentResult = await fetchAppointmentById(String(appointmentId));
  if (appointmentResult.error) {
    return res.status(500).json({ message: 'No se pudo obtener el turno', supabaseError: appointmentResult.error });
  }
  const appointment = appointmentResult.appointment;
  if (!appointment) {
    return res.status(404).json({ message: 'Turno no encontrado' });
  }
  if (appointment.nutritionist_id !== nutritionistId) {
    return res.status(403).json({ message: 'Este turno no pertenece al nutricionista autenticado' });
  }
  if (appointment.status === 'cancelled') {
    return res.status(400).json({ message: 'No se puede enviar recordatorio de un turno cancelado' });
  }

  const patient = await fetchUserById(appointment.patient_id);
  if (!patient.user) {
    return res.status(404).json({ message: 'Paciente no encontrado' });
  }
  const nutritionist = await fetchUserById(nutritionistId);
  if (!nutritionist.user) {
    return res.status(404).json({ message: 'Nutricionista no encontrado' });
  }

  const reminderSettingsResult = await fetchNutritionistReminderSettings(nutritionistId);
  const reminderSettings = buildReminderSettingsWithDefaults(nutritionistId, reminderSettingsResult.settings);
  const reminderTemplateKey = isReminderTemplateKey(reminderSettings.template_key) ? reminderSettings.template_key : 'classic';
  const reminderTemplate = REMINDER_TEMPLATE_CATALOG[reminderTemplateKey];
  const resolvedLicense = reminderSettings.matricula || resolveNutritionistLicense(nutritionist.user);

  const slotResult = await fetchAvailabilitySlotById(appointment.slot_id);
  const slot = slotResult.slot;

  const reminderText = buildAppointmentReminderText({
    nutritionistName: nutritionist.user.name,
    nutritionistLicense: resolvedLicense,
    patientName: patient.user.name,
    startIso: appointment.start_time,
    endIso: appointment.end_time,
    locationName: slot?.location_name ?? null,
    locationAddress: slot?.location_address ?? null,
    cancellationNotice: reminderSettings.cancellation_notice,
  });
  const reminderHtml = buildAppointmentReminderHtml({
    nutritionistName: nutritionist.user.name,
    nutritionistLicense: resolvedLicense,
    patientName: patient.user.name,
    startIso: appointment.start_time,
    endIso: appointment.end_time,
    locationName: slot?.location_name ?? null,
    locationAddress: slot?.location_address ?? null,
    cancellationNotice: reminderSettings.cancellation_notice,
    design: {
      accent_color: reminderSettings.accent_color || reminderTemplate.accent_color,
      background_color: reminderSettings.background_color || reminderTemplate.background_color,
      text_color: reminderSettings.text_color || reminderTemplate.text_color,
    },
  });

  const shouldSendEmail = reminderSettings.delivery_channel === 'email' || reminderSettings.delivery_channel === 'both';
  const shouldSendWhatsApp = reminderSettings.delivery_channel === 'whatsapp' || reminderSettings.delivery_channel === 'both';

  let emailResult: { attempted: boolean; sent: boolean; error?: string } = { attempted: false, sent: false };
  let whatsappResult: { attempted: boolean; sent: boolean; error?: string } = { attempted: false, sent: false };

  if (shouldSendEmail) {
    emailResult = await sendAppointmentReminderEmail({
      toEmail: patient.user.email,
      subject: `Recordatorio de turno con ${nutritionist.user.name}`,
      html: reminderHtml,
      text: reminderText,
    });
  }
  if (shouldSendWhatsApp) {
    whatsappResult = await sendAppointmentReminderWhatsApp({
      toPhone: patient.user.phone,
      message: reminderText,
    });
  }

  return res.status(200).json({
    message: 'Recordatorio enviado',
    email: emailResult,
    whatsapp: whatsappResult,
  });
});

// ── Unified Log (food / activity / water) ────────────────────────────────────

async function checkLogAccess(patientId: string | string[], callerId: string | string[]): Promise<boolean> {
  const pId = Array.isArray(patientId) ? patientId[0] : patientId;
  const callerIdStr = Array.isArray(callerId) ? callerId[0] : callerId;
  if (callerIdStr === pId) return true;
  const linkRes = await fetch(
    `${supabaseUrl}/rest/v1/match_invitations?patient_id=eq.${pId}&nutritionist_id=eq.${callerIdStr}&status=eq.accepted&select=id`,
    { headers: createSupabaseHeaders() }
  );
  const links = await linkRes.json().catch(() => []);
  return Array.isArray(links) && links.length > 0;
}

app.get('/patients/:patientId/log', requireAuth, async (req, res) => {
  if (!hasSupabaseConfig) return res.status(500).json(missingConfigResponse);
  const { patientId } = req.params;
  const { date, from, to, type } = req.query as { date?: string; from?: string; to?: string; type?: string };
  const auth = getReqAuth(req);
  if (!auth) return res.status(401).json({ message: 'No autorizado' });
  if (!await checkLogAccess(patientId, auth.appUserId)) {
    return res.status(403).json({ message: 'No tenés acceso a este registro' });
  }

  let url = `${supabaseUrl}/rest/v1/log_entries?patient_id=eq.${patientId}&order=entry_date.desc,created_at.desc`;
  if (date) url += `&entry_date=eq.${date}`;
  else if (from && to) url += `&entry_date=gte.${from}&entry_date=lte.${to}`;
  if (type) url += `&entry_type=eq.${type}`;

  const response = await fetch(url, { headers: createSupabaseHeaders() });
  if (!response.ok) return res.status(500).json({ message: 'No se pudo cargar el registro' });
  const entries: LogEntry[] = await response.json().catch(() => []);
  return res.status(200).json({ entries });
});

app.post('/patients/:patientId/log', requireAuth, async (req, res) => {
  if (!hasSupabaseConfig) return res.status(500).json(missingConfigResponse);
  const { patientId } = req.params;
  const auth = getReqAuth(req);
  if (!auth || auth.appUserId !== patientId) {
    return res.status(403).json({ message: 'Solo el paciente puede registrar entradas' });
  }

  const body = req.body as Record<string, unknown>;
  const entry_type = normalizeOptionalString(body.entry_type);
  const entry_date = normalizeOptionalString(body.entry_date);

  if (!entry_type || !entry_date) {
    return res.status(400).json({ message: 'entry_type y entry_date son obligatorios' });
  }
  if (!['food', 'activity', 'water', 'medication'].includes(entry_type)) {
    return res.status(400).json({ message: 'entry_type inválido' });
  }

  const payload: Record<string, unknown> = { patient_id: patientId, entry_type, entry_date };

  if (entry_type === 'food') {
    const meal_type = normalizeOptionalString(body.meal_type);
    const food_description = normalizeOptionalString(body.food_description);
    if (!meal_type || !food_description) {
      return res.status(400).json({ message: 'meal_type y food_description son obligatorios para food' });
    }
    const validMealTypes = ['desayuno', 'almuerzo', 'merienda', 'colacion', 'cena', 'snack'];
    if (!validMealTypes.includes(meal_type)) return res.status(400).json({ message: 'meal_type inválido' });
    payload.meal_type = meal_type;
    payload.food_description = food_description;
    payload.photo_url = normalizeOptionalString(body.photo_url) ?? null;
    payload.calories = typeof body.calories === 'number' ? body.calories : null;
    payload.protein_g = typeof body.protein_g === 'number' ? body.protein_g : null;
    payload.carbs_g = typeof body.carbs_g === 'number' ? body.carbs_g : null;
    payload.fat_g = typeof body.fat_g === 'number' ? body.fat_g : null;
    payload.fiber_g = typeof body.fiber_g === 'number' ? body.fiber_g : null;
    payload.serving_size = normalizeOptionalString(body.serving_size) ?? null;
    payload.off_product_id = normalizeOptionalString(body.off_product_id) ?? null;
  } else if (entry_type === 'activity') {
    const activity_type = normalizeOptionalString(body.activity_type);
    const duration_minutes = typeof body.duration_minutes === 'number' ? body.duration_minutes : null;
    const intensity = normalizeOptionalString(body.intensity);
    if (!activity_type) return res.status(400).json({ message: 'activity_type es obligatorio para activity' });
    if (intensity && !['leve', 'moderada', 'intensa'].includes(intensity)) {
      return res.status(400).json({ message: 'intensity inválido' });
    }
    payload.activity_type = activity_type;
    payload.duration_minutes = duration_minutes;
    payload.intensity = intensity ?? null;
  } else if (entry_type === 'water') {
    const amount_ml = typeof body.amount_ml === 'number' ? body.amount_ml : null;
    if (!amount_ml) return res.status(400).json({ message: 'amount_ml es obligatorio para water' });
    payload.amount_ml = amount_ml;
  } else if (entry_type === 'medication') {
    const medication_name = normalizeOptionalString(body.medication_name);
    if (!medication_name) return res.status(400).json({ message: 'medication_name es obligatorio para medication' });
    payload.medication_name = medication_name;
    payload.medication_dose = normalizeOptionalString(body.medication_dose) ?? null;
    payload.medication_time = normalizeOptionalString(body.medication_time) ?? null;
  }
  payload.notes = normalizeOptionalString(body.notes) ?? null;
  if (entry_type !== 'medication') {
    payload.entry_time = normalizeOptionalString(body.entry_time) ?? null;
  }

  const response = await fetch(`${supabaseUrl}/rest/v1/log_entries`, {
    method: 'POST',
    headers: createSupabaseHeaders('return=representation'),
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    const err = await response.text().catch(() => '');
    return res.status(500).json({ message: 'No se pudo guardar la entrada', supabaseError: err });
  }
  const created = await response.json().catch(() => []);
  return res.status(201).json({ entry: Array.isArray(created) ? created[0] : created });
});

app.patch('/patients/:patientId/log/:entryId', requireAuth, async (req, res) => {
  if (!hasSupabaseConfig) return res.status(500).json(missingConfigResponse);
  const { patientId, entryId } = req.params;
  const auth = getReqAuth(req);
  if (!auth || auth.appUserId !== patientId) {
    return res.status(403).json({ message: 'Solo el paciente puede editar sus entradas' });
  }

  const body = req.body as Record<string, unknown>;
  const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };

  const meal_type = normalizeOptionalString(body.meal_type);
  const food_description = normalizeOptionalString(body.food_description);
  const activity_type = normalizeOptionalString(body.activity_type);
  const intensity = normalizeOptionalString(body.intensity);
  const notes = normalizeOptionalString(body.notes);

  if (meal_type) {
    const validMealTypes = ['desayuno', 'almuerzo', 'merienda', 'colacion', 'cena', 'snack'];
    if (!validMealTypes.includes(meal_type)) return res.status(400).json({ message: 'meal_type inválido' });
    updates.meal_type = meal_type;
  }
  if (food_description) updates.food_description = food_description;
  if (body.photo_url !== undefined) updates.photo_url = normalizeOptionalString(body.photo_url) ?? null;
  if (body.calories !== undefined) updates.calories = typeof body.calories === 'number' ? body.calories : null;
  if (body.protein_g !== undefined) updates.protein_g = typeof body.protein_g === 'number' ? body.protein_g : null;
  if (body.carbs_g !== undefined) updates.carbs_g = typeof body.carbs_g === 'number' ? body.carbs_g : null;
  if (body.fat_g !== undefined) updates.fat_g = typeof body.fat_g === 'number' ? body.fat_g : null;
  if (body.fiber_g !== undefined) updates.fiber_g = typeof body.fiber_g === 'number' ? body.fiber_g : null;
  if (body.serving_size !== undefined) updates.serving_size = normalizeOptionalString(body.serving_size) ?? null;
  if (body.off_product_id !== undefined) updates.off_product_id = normalizeOptionalString(body.off_product_id) ?? null;
  if (activity_type) updates.activity_type = activity_type;
  if (typeof body.duration_minutes === 'number') updates.duration_minutes = body.duration_minutes;
  if (intensity) {
    if (!['leve', 'moderada', 'intensa'].includes(intensity)) return res.status(400).json({ message: 'intensity inválido' });
    updates.intensity = intensity;
  }
  if (typeof body.amount_ml === 'number') updates.amount_ml = body.amount_ml;
  const medication_name = normalizeOptionalString(body.medication_name);
  const medication_dose = normalizeOptionalString(body.medication_dose);
  const medication_time = normalizeOptionalString(body.medication_time);
  if (medication_name !== undefined) updates.medication_name = medication_name ?? null;
  if (medication_dose !== undefined) updates.medication_dose = medication_dose ?? null;
  if (medication_time !== undefined) updates.medication_time = medication_time ?? null;
  if (notes !== undefined) updates.notes = notes ?? null;
  const entry_time_patch = normalizeOptionalString(body.entry_time);
  if (body.entry_time !== undefined) updates.entry_time = entry_time_patch ?? null;

  const response = await fetch(
    `${supabaseUrl}/rest/v1/log_entries?id=eq.${entryId}&patient_id=eq.${patientId}`,
    { method: 'PATCH', headers: createSupabaseHeaders('return=representation'), body: JSON.stringify(updates) }
  );
  if (!response.ok) {
    const err = await response.text().catch(() => '');
    return res.status(500).json({ message: 'No se pudo actualizar la entrada', supabaseError: err });
  }
  const updated = await response.json().catch(() => []);
  if (!Array.isArray(updated) || updated.length === 0) return res.status(404).json({ message: 'Entrada no encontrada' });
  return res.status(200).json({ entry: updated[0] });
});

app.delete('/patients/:patientId/log/:entryId', requireAuth, async (req, res) => {
  if (!hasSupabaseConfig) return res.status(500).json(missingConfigResponse);
  const { patientId, entryId } = req.params;
  const auth = getReqAuth(req);
  if (!auth || auth.appUserId !== patientId) {
    return res.status(403).json({ message: 'Solo el paciente puede eliminar sus entradas' });
  }
  const response = await fetch(
    `${supabaseUrl}/rest/v1/log_entries?id=eq.${entryId}&patient_id=eq.${patientId}`,
    { method: 'DELETE', headers: createSupabaseHeaders() }
  );
  if (!response.ok) return res.status(500).json({ message: 'No se pudo eliminar la entrada' });
  return res.status(200).json({ message: 'Entrada eliminada' });
});

// ── Log Entry Favorites ───────────────────────────────────────────────────────

app.get('/patients/:patientId/log/favorites', requireAuth, async (req, res) => {
  if (!hasSupabaseConfig) return res.status(500).json(missingConfigResponse);
  const { patientId } = req.params;
  const auth = getReqAuth(req);
  if (!auth || auth.appUserId !== patientId) return res.status(403).json({ message: 'Sin acceso' });
  const url = `${supabaseUrl}/rest/v1/log_entries?patient_id=eq.${patientId}&is_favorite=eq.true&order=updated_at.desc`;
  const response = await fetch(url, { headers: createSupabaseHeaders() });
  if (!response.ok) return res.status(500).json({ message: 'Error al obtener favoritos' });
  const data = await response.json().catch(() => []);
  return res.status(200).json({ entries: data });
});

app.patch('/patients/:patientId/log/:entryId/favorite', requireAuth, async (req, res) => {
  if (!hasSupabaseConfig) return res.status(500).json(missingConfigResponse);
  const { patientId, entryId } = req.params;
  const auth = getReqAuth(req);
  if (!auth || auth.appUserId !== patientId) return res.status(403).json({ message: 'Solo el paciente puede gestionar sus favoritos' });
  const body = req.body as Record<string, unknown>;
  const is_favorite = typeof body.is_favorite === 'boolean' ? body.is_favorite : true;
  const response = await fetch(
    `${supabaseUrl}/rest/v1/log_entries?id=eq.${entryId}&patient_id=eq.${patientId}`,
    { method: 'PATCH', headers: createSupabaseHeaders('return=representation'), body: JSON.stringify({ is_favorite, updated_at: new Date().toISOString() }) }
  );
  if (!response.ok) return res.status(500).json({ message: 'No se pudo actualizar favorito' });
  const updated = await response.json().catch(() => []);
  if (!Array.isArray(updated) || updated.length === 0) return res.status(404).json({ message: 'Entrada no encontrada' });
  return res.status(200).json({ entry: updated[0] });
});

// ── Log Entry Comments ────────────────────────────────────────────────────────

app.get('/patients/:patientId/log-comments', requireAuth, async (req, res) => {
  if (!hasSupabaseConfig) return res.status(500).json(missingConfigResponse);
  const { patientId } = req.params;
  const auth = getReqAuth(req);
  if (!auth) return res.status(401).json({ message: 'No autorizado' });
  if (!await checkLogAccess(patientId, auth.appUserId)) {
    return res.status(403).json({ message: 'No tenés acceso a estos comentarios' });
  }

  const url = `${supabaseUrl}/rest/v1/log_entry_comments?patient_id=eq.${patientId}&order=created_at.asc`;
  const response = await fetch(url, { headers: createSupabaseHeaders() });
  if (!response.ok) return res.status(500).json({ message: 'No se pudieron cargar los comentarios' });
  const comments: LogEntryComment[] = await response.json().catch(() => []);
  return res.status(200).json({ comments });
});

app.post('/patients/:patientId/log-comments', requireAuth, async (req, res) => {
  if (!hasSupabaseConfig) return res.status(500).json(missingConfigResponse);
  const { patientId } = req.params;
  const auth = getReqAuth(req);
  if (!auth) return res.status(401).json({ message: 'No autorizado' });
  if (auth.appUserId === patientId) return res.status(403).json({ message: 'Solo los nutricionistas pueden comentar' });

  const linkRes = await fetch(
    `${supabaseUrl}/rest/v1/match_invitations?patient_id=eq.${patientId}&nutritionist_id=eq.${auth.appUserId}&status=eq.accepted&select=id`,
    { headers: createSupabaseHeaders() }
  );
  const links = await linkRes.json().catch(() => []);
  if (!Array.isArray(links) || links.length === 0) return res.status(403).json({ message: 'No estás vinculado a este paciente' });

  const body = req.body as Record<string, unknown>;
  const content = normalizeOptionalString(body.content);
  const comment_type = normalizeOptionalString(body.comment_type);
  const entry_id = normalizeOptionalString(body.entry_id) ?? null;
  const entry_date = normalizeOptionalString(body.entry_date) ?? null;

  if (!content || !comment_type) return res.status(400).json({ message: 'content y comment_type son obligatorios' });
  if (!['entry', 'day', 'general'].includes(comment_type)) return res.status(400).json({ message: 'comment_type inválido' });

  const response = await fetch(`${supabaseUrl}/rest/v1/log_entry_comments`, {
    method: 'POST',
    headers: createSupabaseHeaders('return=representation'),
    body: JSON.stringify({ patient_id: patientId, nutritionist_id: auth.appUserId, entry_id, entry_date, comment_type, content }),
  });
  if (!response.ok) {
    const err = await response.text().catch(() => '');
    return res.status(500).json({ message: 'No se pudo guardar el comentario', supabaseError: err });
  }
  const created = await response.json().catch(() => []);
  const comment = Array.isArray(created) ? created[0] : created;

  // Notify patient (non-blocking)
  const notifBody: Record<string, string> = {
    entry: '💬 Tu nutricionista comentó sobre una entrada de tu registro',
    day: '💬 Tu nutricionista dejó un comentario sobre tu registro del día',
    general: '💬 Tu nutricionista te dejó un mensaje general en tu registro',
  };
  sendPushNotificationToUser(String(patientId), {
    title: 'Nuevo comentario en tu registro',
    body: notifBody[comment_type ?? ''] ?? 'Tu nutricionista dejó un comentario',
    data: { screen: 'FoodLog' },
  });

  return res.status(201).json({ comment });
});

app.delete('/patients/:patientId/log-comments/:commentId', requireAuth, async (req, res) => {
  if (!hasSupabaseConfig) return res.status(500).json(missingConfigResponse);
  const { patientId, commentId } = req.params;
  const auth = getReqAuth(req);
  if (!auth) return res.status(401).json({ message: 'No autorizado' });
  const response = await fetch(
    `${supabaseUrl}/rest/v1/log_entry_comments?id=eq.${commentId}&patient_id=eq.${patientId}&nutritionist_id=eq.${auth.appUserId}`,
    { method: 'DELETE', headers: createSupabaseHeaders() }
  );
  if (!response.ok) return res.status(500).json({ message: 'No se pudo eliminar el comentario' });
  return res.status(200).json({ message: 'Comentario eliminado' });
});

app.post('/appointments/:appointmentId/reschedule', requireAuth, async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }

  const { appointmentId } = req.params;
  const body = req.body as Record<string, unknown>;
  const userId = normalizeOptionalString(body.userId);
  const newSlotId = normalizeOptionalString(body.newSlotId);
  const auth = getReqAuth(req);

  if (!appointmentId || !userId || !newSlotId) {
    return res.status(400).json({
      message: 'appointmentId, userId y newSlotId son obligatorios',
    });
  }
  if (!auth || auth.appUserId !== userId) {
    return res.status(403).json({ message: 'userId debe coincidir con el usuario autenticado' });
  }

  const appointmentResult = await fetchAppointmentById(String(appointmentId));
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
      headers: createSupabaseHeaders('return=representation', auth.accessToken),
      body: JSON.stringify({
        is_booked: false,
        appointment_id: null,
      }),
    });

    await fetch(`${supabaseUrl}/rest/v1/nutritionist_availability?id=eq.${newSlot.id}`, {
      method: 'PATCH',
      headers: createSupabaseHeaders('return=representation', auth.accessToken),
      body: JSON.stringify({
        is_booked: true,
        appointment_id: appointment.id,
      }),
    });

    const updateResponse = await fetch(`${supabaseUrl}/rest/v1/appointments?id=eq.${appointment.id}`, {
      method: 'PATCH',
      headers: createSupabaseHeaders('return=representation', auth.accessToken),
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
    const actorResult = await fetchUserById(userId);
    const actorName = actorResult.user?.name || 'Un usuario';
    const newSlotLabel = new Date(newSlot.start_time).toLocaleString('es-AR');
    const otherUserId =
      appointment.patient_id === userId ? appointment.nutritionist_id : appointment.patient_id;
    await Promise.all([
      sendPushNotificationToUser(otherUserId, {
        title: 'Turno reprogramado',
        body: `${actorName} reprogramó un turno para ${newSlotLabel}.`,
        data: { screen: 'Appointments' },
      }),
      sendPushNotificationToUser(userId, {
        title: 'Reprogramación confirmada',
        body: `Tu turno fue reprogramado para ${newSlotLabel}.`,
        data: { screen: 'Appointments' },
      }),
    ]);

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

app.get('/notifications/:userId', requireAuthParamMatch('userId'), async (req, res) => {
  if (!hasSupabaseConfig) {
    return res.status(500).json(missingConfigResponse);
  }

  const { userId } = req.params;
  const auth = getReqAuth(req);
  if (!userId) {
    return res.status(400).json({ message: 'userId es obligatorio' });
  }
  if (!auth) {
    return res.status(401).json({ message: 'No autenticado' });
  }

  try {
    const nowIso = new Date().toISOString();

    await fetch(
      `${supabaseUrl}/rest/v1/notifications?user_id=eq.${userId}&delivered_at=is.null&scheduled_for=lte.${encodeURIComponent(
        nowIso
      )}`,
      {
        method: 'PATCH',
        headers: createSupabaseHeaders('return=representation', auth.accessToken),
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
      headers: createSupabaseHeaders('return=representation', auth.accessToken),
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

app.post('/notifications/:notificationId/read', requireAuth, async (req, res) => {
  if (!hasSupabaseConfig) return res.status(500).json(missingConfigResponse);
  const { notificationId } = req.params;
  const auth = getReqAuth(req);
  if (!auth) return res.status(401).json({ message: 'No autenticado' });

  await fetch(
    `${supabaseUrl}/rest/v1/notifications?id=eq.${notificationId}&user_id=eq.${auth.appUserId}`,
    {
      method: 'PATCH',
      headers: createSupabaseHeaders(),
      body: JSON.stringify({ is_read: true }),
    }
  );
  return res.status(200).json({ ok: true });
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

// ─── Log Entries (unified food / activity / water) ───────────────────────────

interface LogEntry {
  id: string;
  patient_id: string;
  entry_type: 'food' | 'activity' | 'water' | 'medication';
  entry_date: string;
  meal_type: string | null;
  food_description: string | null;
  photo_url: string | null;
  activity_type: string | null;
  duration_minutes: number | null;
  intensity: string | null;
  amount_ml: number | null;
  medication_name: string | null;
  medication_dose: string | null;
  medication_time: string | null;
  entry_time: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

interface LogEntryComment {
  id: string;
  patient_id: string;
  nutritionist_id: string;
  entry_id: string | null;
  entry_date: string | null;
  comment_type: 'entry' | 'day' | 'general';
  content: string;
  created_at: string;
  updated_at: string;
}

// ─── Consultorio Rooms ───────────────────────────────────────────────────────

interface DbConsultorioRoom {
  id: string;
  nutritionist_id: string;
  title: string;
  neighborhood: string | null;
  address: string;
  description: string | null;
  price_per_module: number | null;
  price_per_day: number | null;
  price_per_week: number | null;
  price_per_month: number | null;
  modules_per_day: number | null;
  module_hours: number | null;
  available_from: string | null;
  available_to: string | null;
  photos: string[];
  amenities: string[];
  status: string;
  purpose: 'rental' | 'own_use';
  created_at: string;
  updated_at: string;
}

interface DbConsultorioReservation {
  id: string;
  room_id: string;
  renter_id: string;
  period: string;
  message: string | null;
  status: string;
  created_at: string;
  updated_at: string;
}

// GET /consultorio-rooms — browse all available rooms
app.get('/consultorio-rooms', requireAuth, async (req, res) => {
  if (!hasSupabaseConfig) return res.status(500).json(missingConfigResponse);
  try {
    const query = new URLSearchParams({
      select: '*',
      status: 'eq.available',
      purpose: 'eq.rental',
      order: 'created_at.desc',
    });
    const resp = await fetch(`${supabaseUrl}/rest/v1/consultorio_rooms?${query}`, {
      headers: createSupabaseHeaders(),
    });
    const rooms = (await resp.json()) as DbConsultorioRoom[];

    // Attach publisher info
    const nutritionistIds = [...new Set(rooms.map((r) => r.nutritionist_id))];
    const publishers: Record<string, { id: string; name: string | null }> = {};
    if (nutritionistIds.length > 0) {
      const idList = nutritionistIds.map((id) => `"${id}"`).join(',');
      const usersResp = await fetch(
        `${supabaseUrl}/rest/v1/app_users?select=id,name&id=in.(${idList})`,
        { headers: createSupabaseHeaders() }
      );
      const users = (await usersResp.json()) as Array<{ id: string; name: string | null }>;
      users.forEach((u) => { publishers[u.id] = u; });
    }

    const result = rooms.map((r) => ({ ...r, publisher: publishers[r.nutritionist_id] || null }));
    return res.status(200).json({ message: 'Consultorios obtenidos', rooms: result });
  } catch (error) {
    return res.status(500).json({ message: 'Error al obtener consultorios', supabaseError: error instanceof Error ? error.message : 'Unknown' });
  }
});

// GET /consultorio-rooms/mine — list own published rooms
app.get('/consultorio-rooms/mine', requireAuth, async (req, res) => {
  if (!hasSupabaseConfig) return res.status(500).json(missingConfigResponse);
  const nutritionistId = normalizeOptionalString(req.query.nutritionist_id);
  if (!nutritionistId) return res.status(400).json({ message: 'nutritionist_id es obligatorio' });

  // Verify requester owns the resource
  const auth = getReqAuth(req);
  if (!auth || auth.appUserId !== nutritionistId) {
    return res.status(403).json({ message: 'Solo podés ver tus propios consultorios' });
  }

  try {
    const query = new URLSearchParams({
      select: '*',
      nutritionist_id: `eq.${nutritionistId}`,
      order: 'created_at.desc',
    });
    const resp = await fetch(`${supabaseUrl}/rest/v1/consultorio_rooms?${query}`, {
      headers: createSupabaseHeaders(),
    });
    const rooms = (await resp.json()) as DbConsultorioRoom[];
    return res.status(200).json({ message: 'Consultorios propios obtenidos', rooms });
  } catch (error) {
    return res.status(500).json({ message: 'Error al obtener consultorios', supabaseError: error instanceof Error ? error.message : 'Unknown' });
  }
});

// POST /consultorio-rooms — publish a new room
app.post('/consultorio-rooms', requireAuth, async (req, res) => {
  if (!hasSupabaseConfig) return res.status(500).json(missingConfigResponse);
  const auth = getReqAuth(req);
  const body = req.body as Record<string, unknown>;

  const nutritionistId = normalizeOptionalString(body.nutritionist_id);
  const title = normalizeOptionalString(body.title);
  const address = normalizeOptionalString(body.address);

  if (!nutritionistId || !title || !address) {
    return res.status(400).json({ message: 'nutritionist_id, title y address son obligatorios' });
  }
  if (!auth || auth.appUserId !== nutritionistId) {
    return res.status(403).json({ message: 'Solo podés publicar consultorios con tu propia cuenta' });
  }

  const purpose = normalizeOptionalString(body.purpose) === 'own_use' ? 'own_use' : 'rental';

  const hasSomePrice =
    parseOptionalNumber(body.price_per_module) ||
    parseOptionalNumber(body.price_per_day) ||
    parseOptionalNumber(body.price_per_week) ||
    parseOptionalNumber(body.price_per_month);
  if (purpose === 'rental' && !hasSomePrice) {
    return res.status(400).json({ message: 'Ingresá al menos un precio (módulo, día o semana) para consultorios de alquiler' });
  }

  try {
    const resp = await fetch(`${supabaseUrl}/rest/v1/consultorio_rooms`, {
      method: 'POST',
      headers: createSupabaseHeaders('return=representation'),
      body: JSON.stringify({
        nutritionist_id: nutritionistId,
        title,
        neighborhood: normalizeOptionalString(body.neighborhood),
        address,
        description: normalizeOptionalString(body.description),
        price_per_module: parseOptionalNumber(body.price_per_module) || null,
        price_per_day: parseOptionalNumber(body.price_per_day) || null,
        price_per_week: parseOptionalNumber(body.price_per_week) || null,
        price_per_month: parseOptionalNumber(body.price_per_month) || null,
        modules_per_day: parseOptionalNumber(body.modules_per_day) || null,
        module_hours: parseOptionalNumber(body.module_hours) || null,
        available_from: normalizeOptionalString(body.available_from),
        available_to: normalizeOptionalString(body.available_to),
        photos: Array.isArray(body.photos) ? body.photos : [],
        amenities: Array.isArray(body.amenities) ? body.amenities : [],
        status: 'available',
        purpose,
      }),
    });
    const rows = (await resp.json()) as DbConsultorioRoom[];
    return res.status(201).json({ message: 'Consultorio publicado', room: rows[0] });
  } catch (error) {
    return res.status(500).json({ message: 'Error al publicar consultorio', supabaseError: error instanceof Error ? error.message : 'Unknown' });
  }
});

// PUT /consultorio-rooms/:id — update own room
app.put('/consultorio-rooms/:id', requireAuth, async (req, res) => {
  if (!hasSupabaseConfig) return res.status(500).json(missingConfigResponse);
  const { id } = req.params;
  const auth = getReqAuth(req);
  const body = req.body as Record<string, unknown>;

  // Fetch room to verify ownership
  const fetchResp = await fetch(`${supabaseUrl}/rest/v1/consultorio_rooms?id=eq.${id}&select=nutritionist_id`, {
    headers: createSupabaseHeaders(),
  });
  const existing = (await fetchResp.json()) as Array<{ nutritionist_id: string }>;
  if (!existing || existing.length === 0) return res.status(404).json({ message: 'Consultorio no encontrado' });
  if (!auth || auth.appUserId !== existing[0].nutritionist_id) {
    return res.status(403).json({ message: 'Solo el dueño puede editar este consultorio' });
  }

  try {
    const resp = await fetch(`${supabaseUrl}/rest/v1/consultorio_rooms?id=eq.${id}`, {
      method: 'PATCH',
      headers: createSupabaseHeaders('return=representation'),
      body: JSON.stringify({
        ...(normalizeOptionalString(body.title) ? { title: normalizeOptionalString(body.title) } : {}),
        ...(normalizeOptionalString(body.neighborhood) !== undefined ? { neighborhood: normalizeOptionalString(body.neighborhood) } : {}),
        ...(normalizeOptionalString(body.address) ? { address: normalizeOptionalString(body.address) } : {}),
        ...(normalizeOptionalString(body.description) !== undefined ? { description: normalizeOptionalString(body.description) } : {}),
        price_per_module: parseOptionalNumber(body.price_per_module) || null,
        price_per_day: parseOptionalNumber(body.price_per_day) || null,
        price_per_week: parseOptionalNumber(body.price_per_week) || null,
        price_per_month: parseOptionalNumber(body.price_per_month) || null,
        modules_per_day: parseOptionalNumber(body.modules_per_day) || null,
        module_hours: parseOptionalNumber(body.module_hours) || null,
        ...(normalizeOptionalString(body.available_from) !== undefined ? { available_from: normalizeOptionalString(body.available_from) } : {}),
        ...(normalizeOptionalString(body.available_to) !== undefined ? { available_to: normalizeOptionalString(body.available_to) } : {}),
        ...(Array.isArray(body.photos) ? { photos: body.photos } : {}),
        ...(Array.isArray(body.amenities) ? { amenities: body.amenities } : {}),
        ...(normalizeOptionalString(body.status) ? { status: normalizeOptionalString(body.status) } : {}),
        ...(body.purpose === 'rental' || body.purpose === 'own_use' ? { purpose: body.purpose } : {}),
        updated_at: new Date().toISOString(),
      }),
    });
    const rows = (await resp.json()) as DbConsultorioRoom[];
    return res.status(200).json({ message: 'Consultorio actualizado', room: rows[0] });
  } catch (error) {
    return res.status(500).json({ message: 'Error al actualizar consultorio', supabaseError: error instanceof Error ? error.message : 'Unknown' });
  }
});

// DELETE /consultorio-rooms/:id — delete own room
app.delete('/consultorio-rooms/:id', requireAuth, async (req, res) => {
  if (!hasSupabaseConfig) return res.status(500).json(missingConfigResponse);
  const { id } = req.params;
  const auth = getReqAuth(req);

  const fetchResp = await fetch(`${supabaseUrl}/rest/v1/consultorio_rooms?id=eq.${id}&select=nutritionist_id`, {
    headers: createSupabaseHeaders(),
  });
  const existing = (await fetchResp.json()) as Array<{ nutritionist_id: string }>;
  if (!existing || existing.length === 0) return res.status(404).json({ message: 'Consultorio no encontrado' });
  if (!auth || auth.appUserId !== existing[0].nutritionist_id) {
    return res.status(403).json({ message: 'Solo el dueño puede eliminar este consultorio' });
  }

  try {
    await fetch(`${supabaseUrl}/rest/v1/consultorio_rooms?id=eq.${id}`, {
      method: 'DELETE',
      headers: createSupabaseHeaders('return=minimal'),
    });
    return res.status(200).json({ message: 'Consultorio eliminado' });
  } catch (error) {
    return res.status(500).json({ message: 'Error al eliminar consultorio', supabaseError: error instanceof Error ? error.message : 'Unknown' });
  }
});

// POST /consultorio-rooms/:id/reserve — send a reservation request
app.post('/consultorio-rooms/:id/reserve', requireAuth, async (req, res) => {
  if (!hasSupabaseConfig) return res.status(500).json(missingConfigResponse);
  const { id } = req.params;
  const auth = getReqAuth(req);
  const body = req.body as Record<string, unknown>;
  const userId = normalizeOptionalString(body.userId);

  if (!userId) return res.status(400).json({ message: 'userId es obligatorio' });
  if (!auth || auth.appUserId !== userId) return res.status(403).json({ message: 'Solo podés enviar reservas con tu propia cuenta' });

  // Check room exists and is available
  const roomResp = await fetch(`${supabaseUrl}/rest/v1/consultorio_rooms?id=eq.${id}&select=id,status,nutritionist_id`, {
    headers: createSupabaseHeaders(),
  });
  const rooms = (await roomResp.json()) as Array<{ id: string; status: string; nutritionist_id: string }>;
  if (!rooms || rooms.length === 0) return res.status(404).json({ message: 'Consultorio no encontrado' });
  if (rooms[0].status !== 'available') return res.status(409).json({ message: 'El consultorio no está disponible' });
  if (rooms[0].nutritionist_id === userId) return res.status(400).json({ message: 'No podés reservar tu propio consultorio' });

  try {
    const resp = await fetch(`${supabaseUrl}/rest/v1/consultorio_room_reservations`, {
      method: 'POST',
      headers: createSupabaseHeaders('return=representation'),
      body: JSON.stringify({
        room_id: id,
        renter_id: userId,
        period: normalizeOptionalString(body.period) || 'day',
        message: normalizeOptionalString(body.message),
        status: 'pending',
      }),
    });
    const rows = (await resp.json()) as DbConsultorioReservation[];
    return res.status(201).json({ message: 'Solicitud de reserva enviada', reservation: rows[0] });
  } catch (error) {
    return res.status(500).json({ message: 'Error al enviar reserva', supabaseError: error instanceof Error ? error.message : 'Unknown' });
  }
});

// GET /consultorio-rooms/:id/reservations — list pending reservations for a room (owner only)
app.get('/consultorio-rooms/:id/reservations', requireAuth, async (req, res) => {
  if (!hasSupabaseConfig) return res.status(500).json(missingConfigResponse);
  const { id } = req.params;
  const auth = getReqAuth(req);

  const roomResp = await fetch(`${supabaseUrl}/rest/v1/consultorio_rooms?id=eq.${id}&select=nutritionist_id`, {
    headers: createSupabaseHeaders(),
  });
  const rooms = (await roomResp.json()) as Array<{ nutritionist_id: string }>;
  if (!rooms || rooms.length === 0) return res.status(404).json({ message: 'Consultorio no encontrado' });
  if (!auth || auth.appUserId !== rooms[0].nutritionist_id) {
    return res.status(403).json({ message: 'Solo el dueño puede ver las reservas' });
  }

  try {
    const query = new URLSearchParams({
      select: '*',
      room_id: `eq.${id}`,
      status: 'eq.pending',
      order: 'created_at.desc',
    });
    const resp = await fetch(`${supabaseUrl}/rest/v1/consultorio_room_reservations?${query}`, {
      headers: createSupabaseHeaders(),
    });
    const reservations = (await resp.json()) as DbConsultorioReservation[];

    // Attach renter info
    const renterIds = [...new Set(reservations.map((r) => r.renter_id))];
    const renters: Record<string, { id: string; name: string | null; email: string | null }> = {};
    if (renterIds.length > 0) {
      const idList = renterIds.map((rid) => `"${rid}"`).join(',');
      const usersResp = await fetch(
        `${supabaseUrl}/rest/v1/app_users?select=id,name,email&id=in.(${idList})`,
        { headers: createSupabaseHeaders() }
      );
      const users = (await usersResp.json()) as Array<{ id: string; name: string | null; email: string | null }>;
      users.forEach((u) => { renters[u.id] = u; });
    }

    const result = reservations.map((r) => ({ ...r, renter: renters[r.renter_id] || null }));
    return res.status(200).json({ message: 'Reservas obtenidas', reservations: result });
  } catch (error) {
    return res.status(500).json({ message: 'Error al obtener reservas', supabaseError: error instanceof Error ? error.message : 'Unknown' });
  }
});

// POST /consultorio-rooms/:id/reservations/:reservationId/respond — accept or reject reservation
app.post('/consultorio-rooms/:id/reservations/:reservationId/respond', requireAuth, async (req, res) => {
  if (!hasSupabaseConfig) return res.status(500).json(missingConfigResponse);
  const { id, reservationId } = req.params;
  const auth = getReqAuth(req);
  const body = req.body as Record<string, unknown>;
  const action = normalizeOptionalString(body.action);

  if (action !== 'accept' && action !== 'reject') {
    return res.status(400).json({ message: 'action debe ser "accept" o "reject"' });
  }

  // Verify owner
  const roomResp = await fetch(`${supabaseUrl}/rest/v1/consultorio_rooms?id=eq.${id}&select=nutritionist_id`, {
    headers: createSupabaseHeaders(),
  });
  const rooms = (await roomResp.json()) as Array<{ nutritionist_id: string }>;
  if (!rooms || rooms.length === 0) return res.status(404).json({ message: 'Consultorio no encontrado' });
  if (!auth || auth.appUserId !== rooms[0].nutritionist_id) {
    return res.status(403).json({ message: 'Solo el dueño puede responder reservas' });
  }

  try {
    const newStatus = action === 'accept' ? 'accepted' : 'rejected';
    await fetch(`${supabaseUrl}/rest/v1/consultorio_room_reservations?id=eq.${reservationId}`, {
      method: 'PATCH',
      headers: createSupabaseHeaders('return=minimal'),
      body: JSON.stringify({ status: newStatus, updated_at: new Date().toISOString() }),
    });

    // If accepted, mark the room as rented
    if (action === 'accept') {
      await fetch(`${supabaseUrl}/rest/v1/consultorio_rooms?id=eq.${id}`, {
        method: 'PATCH',
        headers: createSupabaseHeaders('return=minimal'),
        body: JSON.stringify({ status: 'rented', updated_at: new Date().toISOString() }),
      });
      // Reject all other pending reservations for this room
      await fetch(
        `${supabaseUrl}/rest/v1/consultorio_room_reservations?room_id=eq.${id}&status=eq.pending&id=neq.${reservationId}`,
        {
          method: 'PATCH',
          headers: createSupabaseHeaders('return=minimal'),
          body: JSON.stringify({ status: 'rejected', updated_at: new Date().toISOString() }),
        }
      );
    }

    return res.status(200).json({ message: action === 'accept' ? 'Reserva aceptada' : 'Reserva rechazada' });
  } catch (error) {
    return res.status(500).json({ message: 'Error al responder reserva', supabaseError: error instanceof Error ? error.message : 'Unknown' });
  }
});

// ─── Consultorio Favorites & Reviews ─────────────────────────────────────────

interface DbConsultorioReview {
  id: string;
  room_id: string;
  reviewer_id: string;
  rating: number;
  comment: string | null;
  created_at: string;
}

// GET /consultorio-rooms/favorites — list rooms favorited by the current user
app.get('/consultorio-rooms/favorites', requireAuth, async (req, res) => {
  if (!hasSupabaseConfig) return res.status(500).json(missingConfigResponse);
  const auth = getReqAuth(req);
  if (!auth?.appUserId) return res.status(401).json({ message: 'No autenticado' });

  try {
    const favResp = await fetch(
      `${supabaseUrl}/rest/v1/consultorio_room_favorites?user_id=eq.${auth.appUserId}&select=room_id`,
      { headers: createSupabaseHeaders() }
    );
    const favRows = (await favResp.json()) as Array<{ room_id: string }>;
    if (!favRows || favRows.length === 0) return res.status(200).json({ rooms: [] });

    const ids = favRows.map((r) => r.room_id).join(',');
    const roomsResp = await fetch(
      `${supabaseUrl}/rest/v1/consultorio_rooms?id=in.(${ids})&status=eq.available&select=*`,
      { headers: createSupabaseHeaders() }
    );
    const rooms = (await roomsResp.json()) as DbConsultorioRoom[];
    return res.status(200).json({ rooms });
  } catch (error) {
    return res.status(500).json({ message: 'Error al obtener favoritos', supabaseError: error instanceof Error ? error.message : 'Unknown' });
  }
});

// POST /consultorio-rooms/:id/favorite — toggle favorite for current user
app.post('/consultorio-rooms/:id/favorite', requireAuth, async (req, res) => {
  if (!hasSupabaseConfig) return res.status(500).json(missingConfigResponse);
  const { id } = req.params;
  const auth = getReqAuth(req);
  if (!auth?.appUserId) return res.status(401).json({ message: 'No autenticado' });

  try {
    const checkResp = await fetch(
      `${supabaseUrl}/rest/v1/consultorio_room_favorites?user_id=eq.${auth.appUserId}&room_id=eq.${id}&select=user_id`,
      { headers: createSupabaseHeaders() }
    );
    const existing = (await checkResp.json()) as Array<{ user_id: string }>;

    if (existing && existing.length > 0) {
      await fetch(
        `${supabaseUrl}/rest/v1/consultorio_room_favorites?user_id=eq.${auth.appUserId}&room_id=eq.${id}`,
        { method: 'DELETE', headers: createSupabaseHeaders() }
      );
      return res.status(200).json({ favorited: false });
    } else {
      await fetch(`${supabaseUrl}/rest/v1/consultorio_room_favorites`, {
        method: 'POST',
        headers: createSupabaseHeaders('return=minimal'),
        body: JSON.stringify({ user_id: auth.appUserId, room_id: id }),
      });
      return res.status(200).json({ favorited: true });
    }
  } catch (error) {
    return res.status(500).json({ message: 'Error al actualizar favorito', supabaseError: error instanceof Error ? error.message : 'Unknown' });
  }
});

// GET /consultorio-rooms/:id/reviews — list reviews + avg rating + userCanReview flag
app.get('/consultorio-rooms/:id/reviews', requireAuth, async (req, res) => {
  if (!hasSupabaseConfig) return res.status(500).json(missingConfigResponse);
  const { id } = req.params;
  const auth = getReqAuth(req);

  try {
    const reviewsResp = await fetch(
      `${supabaseUrl}/rest/v1/consultorio_room_reviews?room_id=eq.${id}&order=created_at.desc&select=*`,
      { headers: createSupabaseHeaders() }
    );
    const reviews = (await reviewsResp.json()) as DbConsultorioReview[];

    // Attach reviewer names
    const reviewerIds = [...new Set(reviews.map((r) => r.reviewer_id))];
    let usersMap: Record<string, { name: string; photo_url: string | null }> = {};
    if (reviewerIds.length > 0) {
      const usersResp = await fetch(
        `${supabaseUrl}/rest/v1/app_users?id=in.(${reviewerIds.join(',')})&select=id,name,photo_url`,
        { headers: createSupabaseHeaders() }
      );
      const users = (await usersResp.json()) as Array<{ id: string; name: string; photo_url: string | null }>;
      users.forEach((u) => { usersMap[u.id] = { name: u.name, photo_url: u.photo_url }; });
    }

    const enriched = reviews.map((r) => ({ ...r, reviewer: usersMap[r.reviewer_id] || null }));
    const avgRating = reviews.length > 0 ? Math.round((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length) * 10) / 10 : 0;

    // Check if current user can review (has accepted reservation, hasn't reviewed yet)
    let userCanReview = false;
    if (auth?.appUserId) {
      const resResp = await fetch(
        `${supabaseUrl}/rest/v1/consultorio_room_reservations?room_id=eq.${id}&renter_id=eq.${auth.appUserId}&status=eq.accepted&select=id`,
        { headers: createSupabaseHeaders() }
      );
      const accepted = (await resResp.json()) as Array<{ id: string }>;
      const alreadyReviewed = reviews.some((r) => r.reviewer_id === auth.appUserId);
      userCanReview = accepted.length > 0 && !alreadyReviewed;
    }

    return res.status(200).json({ reviews: enriched, avgRating, userCanReview });
  } catch (error) {
    return res.status(500).json({ message: 'Error al obtener calificaciones', supabaseError: error instanceof Error ? error.message : 'Unknown' });
  }
});

// POST /consultorio-rooms/:id/reviews — submit a review (requires accepted reservation)
app.post('/consultorio-rooms/:id/reviews', requireAuth, async (req, res) => {
  if (!hasSupabaseConfig) return res.status(500).json(missingConfigResponse);
  const { id } = req.params;
  const auth = getReqAuth(req);
  if (!auth?.appUserId) return res.status(401).json({ message: 'No autenticado' });

  const body = req.body as Record<string, unknown>;
  const rating = Number(body.rating);
  const comment = normalizeOptionalString(body.comment);

  if (!rating || rating < 1 || rating > 5) {
    return res.status(400).json({ message: 'La calificación debe ser entre 1 y 5' });
  }

  try {
    // Require accepted reservation
    const resResp = await fetch(
      `${supabaseUrl}/rest/v1/consultorio_room_reservations?room_id=eq.${id}&renter_id=eq.${auth.appUserId}&status=eq.accepted&select=id`,
      { headers: createSupabaseHeaders() }
    );
    const accepted = (await resResp.json()) as Array<{ id: string }>;
    if (!accepted || accepted.length === 0) {
      return res.status(403).json({ message: 'Solo podés calificar un consultorio que alquilaste' });
    }

    // Check duplicate
    const existResp = await fetch(
      `${supabaseUrl}/rest/v1/consultorio_room_reviews?room_id=eq.${id}&reviewer_id=eq.${auth.appUserId}&select=id`,
      { headers: createSupabaseHeaders() }
    );
    const existing = (await existResp.json()) as Array<{ id: string }>;
    if (existing && existing.length > 0) {
      return res.status(409).json({ message: 'Ya calificaste este consultorio' });
    }

    await fetch(`${supabaseUrl}/rest/v1/consultorio_room_reviews`, {
      method: 'POST',
      headers: createSupabaseHeaders('return=minimal'),
      body: JSON.stringify({ room_id: id, reviewer_id: auth.appUserId, rating, comment }),
    });

    return res.status(201).json({ message: 'Calificación enviada' });
  } catch (error) {
    return res.status(500).json({ message: 'Error al guardar calificación', supabaseError: error instanceof Error ? error.message : 'Unknown' });
  }
});

// ── Weight Logs ───────────────────────────────────────────────────────────────

app.get('/patients/:patientId/weight', requireAuth, async (req, res) => {
  if (!hasSupabaseConfig) return res.status(500).json(missingConfigResponse);
  const { patientId } = req.params;
  const auth = getReqAuth(req);
  if (!auth) return res.status(401).json({ message: 'No autorizado' });
  if (!await checkLogAccess(patientId, auth.appUserId)) {
    return res.status(403).json({ message: 'No tenés acceso a este registro' });
  }
  const response = await fetch(
    `${supabaseUrl}/rest/v1/weight_logs?patient_id=eq.${patientId}&order=date.desc`,
    { headers: createSupabaseHeaders() }
  );
  if (!response.ok) return res.status(500).json({ message: 'No se pudo obtener el registro de peso' });
  const entries = await response.json().catch(() => []);
  return res.status(200).json({ entries });
});

app.post('/patients/:patientId/weight', requireAuth, async (req, res) => {
  if (!hasSupabaseConfig) return res.status(500).json(missingConfigResponse);
  const { patientId } = req.params;
  const auth = getReqAuth(req);
  if (!auth) return res.status(401).json({ message: 'No autorizado' });
  if (auth.appUserId !== patientId) return res.status(403).json({ message: 'Solo el paciente puede registrar su peso' });
  const body = req.body as Record<string, unknown>;
  const weight_kg = typeof body.weight_kg === 'number' ? body.weight_kg : parseFloat(String(body.weight_kg));
  const date = normalizeOptionalString(body.date) || new Date().toISOString().split('T')[0];
  const notes = normalizeOptionalString(body.notes);
  if (!weight_kg || isNaN(weight_kg) || weight_kg <= 0) {
    return res.status(400).json({ message: 'Peso inválido' });
  }
  const response = await fetch(`${supabaseUrl}/rest/v1/weight_logs`, {
    method: 'POST',
    headers: createSupabaseHeaders('return=representation'),
    body: JSON.stringify({ patient_id: patientId, weight_kg, date, notes }),
  });
  if (!response.ok) {
    const err = await response.text().catch(() => '');
    return res.status(500).json({ message: 'No se pudo guardar el peso', supabaseError: err });
  }
  const rows = await response.json().catch(() => []);
  return res.status(201).json({ entry: rows[0] || null });
});

app.delete('/patients/:patientId/weight/:entryId', requireAuth, async (req, res) => {
  if (!hasSupabaseConfig) return res.status(500).json(missingConfigResponse);
  const { patientId, entryId } = req.params;
  const auth = getReqAuth(req);
  if (!auth) return res.status(401).json({ message: 'No autorizado' });
  if (auth.appUserId !== patientId) return res.status(403).json({ message: 'Solo el paciente puede eliminar su peso' });
  await fetch(`${supabaseUrl}/rest/v1/weight_logs?id=eq.${entryId}&patient_id=eq.${patientId}`, {
    method: 'DELETE',
    headers: createSupabaseHeaders(),
  });
  return res.status(200).json({ message: 'Registro eliminado' });
});

// ── Patient Stats ─────────────────────────────────────────────────────────────

app.get('/patients/:patientId/stats', requireAuth, async (req, res) => {
  if (!hasSupabaseConfig) return res.status(500).json(missingConfigResponse);
  const { patientId } = req.params;
  const auth = getReqAuth(req);
  if (!auth) return res.status(401).json({ message: 'No autorizado' });
  if (!await checkLogAccess(patientId, auth.appUserId)) {
    return res.status(403).json({ message: 'No tenés acceso a este registro' });
  }
  const { period = 'week', date } = req.query as { period?: string; date?: string };
  const refDate = date ? new Date(date + 'T12:00:00') : new Date();
  let fromDate: Date;
  let toDate: Date;
  if (period === 'month') {
    fromDate = new Date(refDate.getFullYear(), refDate.getMonth(), 1);
    toDate = new Date(refDate.getFullYear(), refDate.getMonth() + 1, 0);
  } else {
    // week: Mon–Sun of the refDate's week
    const day = refDate.getDay(); // 0=Sun
    const diff = (day === 0 ? -6 : 1 - day);
    fromDate = new Date(refDate);
    fromDate.setDate(refDate.getDate() + diff);
    toDate = new Date(fromDate);
    toDate.setDate(fromDate.getDate() + 6);
  }
  const fromStr = fromDate.toISOString().split('T')[0];
  const toStr = toDate.toISOString().split('T')[0];

  const response = await fetch(
    `${supabaseUrl}/rest/v1/log_entries?patient_id=eq.${patientId}&entry_date=gte.${fromStr}&entry_date=lte.${toStr}&order=entry_date.asc`,
    { headers: createSupabaseHeaders() }
  );
  if (!response.ok) return res.status(500).json({ message: 'No se pudieron obtener estadísticas' });
  const entries = await response.json().catch(() => []) as Array<{
    entry_type: string;
    entry_date: string;
    quantity?: number;
    unit?: string;
    amount_ml?: number;
    medication_taken?: boolean;
    calories?: number;
  }>;

  // Group by date
  const dayMap: Record<string, { water_ml: number; activity_count: number; food_count: number; medication_taken: number; medication_total: number; calories_total: number }> = {};
  for (let d = new Date(fromDate); d <= toDate; d.setDate(d.getDate() + 1)) {
    dayMap[d.toISOString().split('T')[0]] = { water_ml: 0, activity_count: 0, food_count: 0, medication_taken: 0, medication_total: 0, calories_total: 0 };
  }
  for (const e of entries) {
    const bucket = dayMap[e.entry_date];
    if (!bucket) continue;
    if (e.entry_type === 'water') {
      const ml = e.amount_ml || (e.unit === 'ml' ? (e.quantity || 0) : (e.quantity || 0) * 250);
      bucket.water_ml += ml;
    } else if (e.entry_type === 'activity') {
      bucket.activity_count += 1;
    } else if (e.entry_type === 'food') {
      bucket.food_count += 1;
      bucket.calories_total += e.calories || 0;
    } else if (e.entry_type === 'medication') {
      bucket.medication_total += 1;
      if (e.medication_taken) bucket.medication_taken += 1;
    }
  }

  const days = Object.entries(dayMap).map(([date, s]) => ({
    date,
    water_ml: s.water_ml,
    activity_count: s.activity_count,
    food_count: s.food_count,
    calories_total: Math.round(s.calories_total),
    medication_adherence: s.medication_total > 0 ? Math.round((s.medication_taken / s.medication_total) * 100) : null,
    medication_taken: s.medication_taken,
    medication_total: s.medication_total,
  }));

  return res.status(200).json({ days, from: fromStr, to: toStr });
});

// ── Meal Plan Items (nutritionist → patient reference) ────────────────────────

app.get('/nutritionists/:nutritionistId/patients/:patientId/meal-plan-items', requireAuth, async (req, res) => {
  if (!hasSupabaseConfig) return res.status(500).json(missingConfigResponse);
  const { nutritionistId, patientId } = req.params;
  const auth = getReqAuth(req);
  if (!auth) return res.status(401).json({ message: 'No autorizado' });
  if (auth.appUserId !== nutritionistId && auth.appUserId !== patientId) {
    return res.status(403).json({ message: 'Acceso no permitido' });
  }
  const response = await fetch(
    `${supabaseUrl}/rest/v1/meal_plan_items?nutritionist_id=eq.${nutritionistId}&patient_id=eq.${patientId}&order=sort_order.asc,created_at.asc`,
    { headers: createSupabaseHeaders() }
  );
  if (!response.ok) return res.status(500).json({ message: 'No se pudo obtener el plan' });
  const items = await response.json().catch(() => []);
  return res.status(200).json({ items });
});

app.post('/nutritionists/:nutritionistId/patients/:patientId/meal-plan-items', requireAuth, async (req, res) => {
  if (!hasSupabaseConfig) return res.status(500).json(missingConfigResponse);
  const { nutritionistId, patientId } = req.params;
  const auth = getReqAuth(req);
  if (!auth) return res.status(401).json({ message: 'No autorizado' });
  if (auth.appUserId !== nutritionistId) return res.status(403).json({ message: 'Solo el nutricionista puede crear items del plan' });
  const body = req.body as Record<string, unknown>;
  const meal_type = normalizeOptionalString(body.meal_type);
  const description = normalizeOptionalString(body.description);
  const suggestions = normalizeOptionalString(body.suggestions);
  const sort_order = typeof body.sort_order === 'number' ? body.sort_order : 0;
  if (!meal_type || !description) return res.status(400).json({ message: 'meal_type y description son obligatorios' });
  const response = await fetch(`${supabaseUrl}/rest/v1/meal_plan_items`, {
    method: 'POST',
    headers: createSupabaseHeaders('return=representation'),
    body: JSON.stringify({ nutritionist_id: nutritionistId, patient_id: patientId, meal_type, description, suggestions, sort_order }),
  });
  if (!response.ok) return res.status(500).json({ message: 'No se pudo crear el item' });
  const rows = await response.json().catch(() => []);
  return res.status(201).json({ item: rows[0] || null });
});

app.patch('/nutritionists/:nutritionistId/patients/:patientId/meal-plan-items/:itemId', requireAuth, async (req, res) => {
  if (!hasSupabaseConfig) return res.status(500).json(missingConfigResponse);
  const { nutritionistId, patientId, itemId } = req.params;
  const auth = getReqAuth(req);
  if (!auth) return res.status(401).json({ message: 'No autorizado' });
  if (auth.appUserId !== nutritionistId) return res.status(403).json({ message: 'Solo el nutricionista puede editar el plan' });
  const body = req.body as Record<string, unknown>;
  const updates: Record<string, unknown> = {};
  if (body.description !== undefined) updates.description = normalizeOptionalString(body.description);
  if (body.suggestions !== undefined) updates.suggestions = normalizeOptionalString(body.suggestions);
  if (body.meal_type !== undefined) updates.meal_type = normalizeOptionalString(body.meal_type);
  if (body.sort_order !== undefined) updates.sort_order = Number(body.sort_order);
  const response = await fetch(
    `${supabaseUrl}/rest/v1/meal_plan_items?id=eq.${itemId}&nutritionist_id=eq.${nutritionistId}&patient_id=eq.${patientId}`,
    { method: 'PATCH', headers: createSupabaseHeaders('return=representation'), body: JSON.stringify(updates) }
  );
  if (!response.ok) return res.status(500).json({ message: 'No se pudo actualizar el item' });
  const rows = await response.json().catch(() => []);
  return res.status(200).json({ item: rows[0] || null });
});

app.delete('/nutritionists/:nutritionistId/patients/:patientId/meal-plan-items/:itemId', requireAuth, async (req, res) => {
  if (!hasSupabaseConfig) return res.status(500).json(missingConfigResponse);
  const { nutritionistId, patientId, itemId } = req.params;
  const auth = getReqAuth(req);
  if (!auth) return res.status(401).json({ message: 'No autorizado' });
  if (auth.appUserId !== nutritionistId) return res.status(403).json({ message: 'Solo el nutricionista puede eliminar items del plan' });
  await fetch(
    `${supabaseUrl}/rest/v1/meal_plan_items?id=eq.${itemId}&nutritionist_id=eq.${nutritionistId}&patient_id=eq.${patientId}`,
    { method: 'DELETE', headers: createSupabaseHeaders() }
  );
  return res.status(200).json({ message: 'Item eliminado' });
});

// GET all meal plan items for a patient (across all matched nutritionists)
app.get('/patients/:patientId/meal-plan-items', requireAuth, async (req, res) => {
  if (!hasSupabaseConfig) return res.status(500).json(missingConfigResponse);
  const { patientId } = req.params;
  const auth = getReqAuth(req);
  if (!auth) return res.status(401).json({ message: 'No autorizado' });
  if (auth.appUserId !== patientId) return res.status(403).json({ message: 'Acceso no permitido' });
  const response = await fetch(
    `${supabaseUrl}/rest/v1/meal_plan_items?patient_id=eq.${patientId}&order=sort_order.asc,created_at.asc`,
    { headers: createSupabaseHeaders() }
  );
  if (!response.ok) return res.status(500).json({ message: 'No se pudo obtener el plan' });
  const items = await response.json().catch(() => []);
  return res.status(200).json({ items });
});

// ── Patient Reminders ─────────────────────────────────────────────────────────

app.get('/patients/:patientId/reminders', requireAuth, async (req, res) => {
  if (!hasSupabaseConfig) return res.status(500).json(missingConfigResponse);
  const { patientId } = req.params;
  const auth = getReqAuth(req);
  if (!auth) return res.status(401).json({ message: 'No autorizado' });
  if (!await checkLogAccess(patientId, auth.appUserId)) {
    return res.status(403).json({ message: 'Acceso no permitido' });
  }
  const response = await fetch(
    `${supabaseUrl}/rest/v1/patient_reminders?patient_id=eq.${patientId}&order=hour.asc,minute.asc`,
    { headers: createSupabaseHeaders() }
  );
  if (!response.ok) return res.status(500).json({ message: 'No se pudieron obtener recordatorios' });
  const reminders = await response.json().catch(() => []);
  return res.status(200).json({ reminders });
});

app.post('/patients/:patientId/reminders', requireAuth, async (req, res) => {
  if (!hasSupabaseConfig) return res.status(500).json(missingConfigResponse);
  const { patientId } = req.params;
  const auth = getReqAuth(req);
  if (!auth) return res.status(401).json({ message: 'No autorizado' });
  if (!await checkLogAccess(patientId, auth.appUserId)) {
    return res.status(403).json({ message: 'Acceso no permitido' });
  }
  const body = req.body as Record<string, unknown>;
  const label = normalizeOptionalString(body.label);
  const entry_type = normalizeOptionalString(body.entry_type) || 'custom';
  const hour = typeof body.hour === 'number' ? body.hour : parseInt(String(body.hour), 10);
  const minute = typeof body.minute === 'number' ? body.minute : parseInt(String(body.minute), 10);
  const days_of_week = Array.isArray(body.days_of_week) ? body.days_of_week : [0,1,2,3,4,5,6];
  if (!label || isNaN(hour) || isNaN(minute)) return res.status(400).json({ message: 'label, hour y minute son obligatorios' });
  const response = await fetch(`${supabaseUrl}/rest/v1/patient_reminders`, {
    method: 'POST',
    headers: createSupabaseHeaders('return=representation'),
    body: JSON.stringify({ patient_id: patientId, label, entry_type, hour, minute, days_of_week, is_active: true }),
  });
  if (!response.ok) return res.status(500).json({ message: 'No se pudo crear el recordatorio' });
  const rows = await response.json().catch(() => []);
  return res.status(201).json({ reminder: rows[0] || null });
});

app.patch('/patients/:patientId/reminders/:reminderId', requireAuth, async (req, res) => {
  if (!hasSupabaseConfig) return res.status(500).json(missingConfigResponse);
  const { patientId, reminderId } = req.params;
  const auth = getReqAuth(req);
  if (!auth) return res.status(401).json({ message: 'No autorizado' });
  if (auth.appUserId !== patientId) return res.status(403).json({ message: 'Solo el paciente puede editar sus recordatorios' });
  const body = req.body as Record<string, unknown>;
  const updates: Record<string, unknown> = {};
  if (body.label !== undefined) updates.label = normalizeOptionalString(body.label);
  if (body.hour !== undefined) updates.hour = Number(body.hour);
  if (body.minute !== undefined) updates.minute = Number(body.minute);
  if (body.is_active !== undefined) updates.is_active = Boolean(body.is_active);
  if (body.days_of_week !== undefined) updates.days_of_week = body.days_of_week;
  if (body.entry_type !== undefined) updates.entry_type = normalizeOptionalString(body.entry_type);
  const response = await fetch(
    `${supabaseUrl}/rest/v1/patient_reminders?id=eq.${reminderId}&patient_id=eq.${patientId}`,
    { method: 'PATCH', headers: createSupabaseHeaders('return=representation'), body: JSON.stringify(updates) }
  );
  if (!response.ok) return res.status(500).json({ message: 'No se pudo actualizar el recordatorio' });
  const rows = await response.json().catch(() => []);
  return res.status(200).json({ reminder: rows[0] || null });
});

app.delete('/patients/:patientId/reminders/:reminderId', requireAuth, async (req, res) => {
  if (!hasSupabaseConfig) return res.status(500).json(missingConfigResponse);
  const { patientId, reminderId } = req.params;
  const auth = getReqAuth(req);
  if (!auth) return res.status(401).json({ message: 'No autorizado' });
  if (auth.appUserId !== patientId) return res.status(403).json({ message: 'Solo el paciente puede eliminar sus recordatorios' });
  await fetch(
    `${supabaseUrl}/rest/v1/patient_reminders?id=eq.${reminderId}&patient_id=eq.${patientId}`,
    { method: 'DELETE', headers: createSupabaseHeaders() }
  );
  return res.status(200).json({ message: 'Recordatorio eliminado' });
});

// ── Lab Results ───────────────────────────────────────────────────────────────

app.get('/patients/:patientId/lab-results', requireAuth, async (req, res) => {
  if (!hasSupabaseConfig) return res.status(500).json(missingConfigResponse);
  const { patientId } = req.params;
  const auth = getReqAuth(req);
  if (!auth) return res.status(401).json({ message: 'No autorizado' });
  if (!await checkLogAccess(patientId, auth.appUserId)) {
    return res.status(403).json({ message: 'No tenés acceso' });
  }
  const response = await fetch(
    `${supabaseUrl}/rest/v1/lab_results?patient_id=eq.${patientId}&order=date.desc,created_at.desc`,
    { headers: createSupabaseHeaders() }
  );
  if (!response.ok) {
    const supabaseError = await response.json().catch(() => ({}));
    return res.status(500).json({ message: 'No se pudieron obtener los análisis', supabaseError });
  }
  const results = await response.json().catch(() => []);
  return res.status(200).json({ results });
});

app.post('/patients/:patientId/lab-results', requireAuth, async (req, res) => {
  if (!hasSupabaseConfig) return res.status(500).json(missingConfigResponse);
  const { patientId } = req.params;
  const auth = getReqAuth(req);
  if (!auth || auth.appUserId !== patientId) {
    return res.status(403).json({ message: 'Solo el paciente puede cargar análisis' });
  }
  const body = req.body as Record<string, unknown>;
  const title = normalizeOptionalString(body.title);
  if (!title) return res.status(400).json({ message: 'title es obligatorio' });
  const date = normalizeOptionalString(body.date) || new Date().toISOString().split('T')[0];
  const notes = normalizeOptionalString(body.notes) ?? null;
  const photo_url = normalizeOptionalString(body.photo_url) ?? null;
  const lab_values = Array.isArray(body.lab_values) ? body.lab_values : [];
  const response = await fetch(`${supabaseUrl}/rest/v1/lab_results`, {
    method: 'POST',
    headers: createSupabaseHeaders('return=representation'),
    body: JSON.stringify({ patient_id: patientId, title, date, notes, photo_url, lab_values }),
  });
  if (!response.ok) return res.status(500).json({ message: 'No se pudo guardar el análisis' });
  const rows = await response.json().catch(() => []);
  const result = rows[0] || null;
  // Notify linked nutritionists
  try {
    const [linkRes, patientRes] = await Promise.all([
      fetch(`${supabaseUrl}/rest/v1/match_invitations?patient_id=eq.${patientId}&status=eq.accepted&select=nutritionist_id`, { headers: createSupabaseHeaders() }),
      fetch(`${supabaseUrl}/rest/v1/app_users?id=eq.${patientId}&select=name`, { headers: createSupabaseHeaders() }),
    ]);
    const links = await linkRes.json().catch(() => []) as Array<{ nutritionist_id: string }>;
    const patientData = await patientRes.json().catch(() => []);
    const patientName = patientData[0]?.name || 'Tu paciente';
    await Promise.all(links.map((link) =>
      sendPushNotificationToUser(link.nutritionist_id, {
        title: '📋 Nuevo análisis clínico',
        body: `${patientName} subió un nuevo análisis: ${title}`,
        data: { screen: 'LabResults', params: { patientId, isNutritionist: true } },
      })
    ));
  } catch { /* non-critical */ }
  return res.status(201).json({ result });
});

app.patch('/patients/:patientId/lab-results/:resultId', requireAuth, async (req, res) => {
  if (!hasSupabaseConfig) return res.status(500).json(missingConfigResponse);
  const { patientId, resultId } = req.params;
  const auth = getReqAuth(req);
  if (!auth || auth.appUserId !== patientId) {
    return res.status(403).json({ message: 'Solo el paciente puede editar sus análisis' });
  }
  const body = req.body as Record<string, unknown>;
  const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (body.title !== undefined) updates.title = normalizeOptionalString(body.title);
  if (body.date !== undefined) updates.date = normalizeOptionalString(body.date);
  if (body.notes !== undefined) updates.notes = normalizeOptionalString(body.notes) ?? null;
  if (body.photo_url !== undefined) updates.photo_url = normalizeOptionalString(body.photo_url) ?? null;
  if (body.lab_values !== undefined) updates.lab_values = Array.isArray(body.lab_values) ? body.lab_values : [];
  const response = await fetch(
    `${supabaseUrl}/rest/v1/lab_results?id=eq.${resultId}&patient_id=eq.${patientId}`,
    { method: 'PATCH', headers: createSupabaseHeaders('return=representation'), body: JSON.stringify(updates) }
  );
  if (!response.ok) return res.status(500).json({ message: 'No se pudo actualizar el análisis' });
  const rows = await response.json().catch(() => []);
  if (!Array.isArray(rows) || rows.length === 0) return res.status(404).json({ message: 'Análisis no encontrado' });
  return res.status(200).json({ result: rows[0] });
});

app.delete('/patients/:patientId/lab-results/:resultId', requireAuth, async (req, res) => {
  if (!hasSupabaseConfig) return res.status(500).json(missingConfigResponse);
  const { patientId, resultId } = req.params;
  const auth = getReqAuth(req);
  if (!auth || auth.appUserId !== patientId) {
    return res.status(403).json({ message: 'Solo el paciente puede eliminar sus análisis' });
  }
  await fetch(
    `${supabaseUrl}/rest/v1/lab_results?id=eq.${resultId}&patient_id=eq.${patientId}`,
    { method: 'DELETE', headers: createSupabaseHeaders() }
  );
  return res.status(200).json({ message: 'Análisis eliminado' });
});

// ── Nutrition Goals ───────────────────────────────────────────────────────────

app.get('/patients/:patientId/nutrition-goals', requireAuth, async (req, res) => {
  if (!hasSupabaseConfig) return res.status(500).json(missingConfigResponse);
  const { patientId } = req.params;
  const auth = getReqAuth(req);
  if (!auth) return res.status(401).json({ message: 'No autorizado' });
  try {
    if (!await checkLogAccess(patientId, auth.appUserId)) {
      return res.status(403).json({ message: 'No tenés acceso' });
    }
    const response = await fetch(
      `${supabaseUrl}/rest/v1/nutrition_goals?patient_id=eq.${patientId}&is_active=eq.true&order=created_at.desc&limit=1`,
      { headers: createSupabaseHeaders() }
    );
    if (!response.ok) return res.status(200).json({ goal: null });
    const goals = await response.json().catch(() => []);
    return res.status(200).json({ goal: goals[0] || null });
  } catch {
    return res.status(200).json({ goal: null });
  }
});

app.post('/patients/:patientId/nutrition-goals', requireAuth, async (req, res) => {
  if (!hasSupabaseConfig) return res.status(500).json(missingConfigResponse);
  const { patientId } = req.params;
  const auth = getReqAuth(req);
  if (!auth) return res.status(401).json({ message: 'No autorizado' });
  const isPatient = auth.appUserId === patientId;
  if (!isPatient) {
    const linkRes = await fetch(
      `${supabaseUrl}/rest/v1/match_invitations?patient_id=eq.${patientId}&nutritionist_id=eq.${auth.appUserId}&status=eq.accepted&select=id`,
      { headers: createSupabaseHeaders() }
    );
    const links = await linkRes.json().catch(() => []);
    if (!links.length) return res.status(403).json({ message: 'No tenés acceso a este paciente' });
  }
  const body = req.body as Record<string, unknown>;
  const toNum = (v: unknown) => (typeof v === 'number' ? v : (v != null && v !== '' ? parseFloat(String(v)) : null));
  const notes = normalizeOptionalString(body.notes) ?? null;
  const nutritionist_id = isPatient ? null : auth.appUserId;
  // Deactivate existing active goals
  await fetch(
    `${supabaseUrl}/rest/v1/nutrition_goals?patient_id=eq.${patientId}&is_active=eq.true`,
    { method: 'PATCH', headers: createSupabaseHeaders(), body: JSON.stringify({ is_active: false }) }
  );
  const response = await fetch(`${supabaseUrl}/rest/v1/nutrition_goals`, {
    method: 'POST',
    headers: createSupabaseHeaders('return=representation'),
    body: JSON.stringify({
      patient_id: patientId,
      nutritionist_id,
      calories_goal: toNum(body.calories_goal),
      protein_g_goal: toNum(body.protein_g_goal),
      carbs_g_goal: toNum(body.carbs_g_goal),
      fat_g_goal: toNum(body.fat_g_goal),
      fiber_g_goal: toNum(body.fiber_g_goal),
      notes,
      is_active: true,
    }),
  });
  if (!response.ok) return res.status(500).json({ message: 'No se pudo guardar la meta' });
  const rows = await response.json().catch(() => []);
  const goal = rows[0] || null;
  if (!isPatient && goal) {
    await sendPushNotificationToUser(String(patientId), {
      title: '🎯 Nueva meta nutricional',
      body: 'Tu nutricionista configuró tus metas nutricionales diarias.',
      data: { screen: 'FoodLog' },
    }).catch(() => null);
  }
  return res.status(201).json({ goal });
});

// ── Clinical Notes ──────────────────────────────────────────────────────────
// Nutritionist writes free-text clinical notes per patient

app.get('/patients/:patientId/clinical-notes', requireAuth, async (req, res) => {
  const patientId = String(req.params.patientId);
  const callerId = (req as any).userId as string;
  await checkLogAccess(patientId, callerId);
  const resp = await fetch(
    `${supabaseUrl}/rest/v1/clinical_notes?patient_id=eq.${patientId}&order=created_at.desc`,
    { headers: createSupabaseHeaders() }
  );
  const notes = await resp.json();
  return res.json({ notes: Array.isArray(notes) ? notes : [] });
});

app.post('/patients/:patientId/clinical-notes', requireAuth, async (req, res) => {
  const patientId = String(req.params.patientId);
  const callerId = (req as any).userId as string;
  // Only nutritionists can write clinical notes
  const callerResp = await fetch(`${supabaseUrl}/rest/v1/app_users?id=eq.${callerId}&select=user_type,name`, { headers: createSupabaseHeaders() });
  const callers = await callerResp.json();
  const caller = Array.isArray(callers) ? callers[0] : null;
  if (!caller || caller.user_type !== 'nutritionist') {
    return res.status(403).json({ message: 'Solo los nutricionistas pueden escribir notas clínicas' });
  }
  await checkLogAccess(patientId, callerId);
  const { content } = req.body as { content: string };
  if (!content?.trim()) return res.status(400).json({ message: 'El contenido es obligatorio' });
  const noteResp = await fetch(`${supabaseUrl}/rest/v1/clinical_notes`, {
    method: 'POST',
    headers: createSupabaseHeaders('return=representation'),
    body: JSON.stringify({ patient_id: patientId, nutritionist_id: callerId, content: content.trim() }),
  });
  const notes = await noteResp.json();
  const note = Array.isArray(notes) ? notes[0] : notes;
  return res.json({ note });
});

app.patch('/patients/:patientId/clinical-notes/:noteId', requireAuth, async (req, res) => {
  const patientId = String(req.params.patientId);
  const noteId = String(req.params.noteId);
  const callerId = (req as any).userId as string;
  await checkLogAccess(patientId, callerId);
  const { content } = req.body as { content: string };
  if (!content?.trim()) return res.status(400).json({ message: 'El contenido es obligatorio' });
  const resp = await fetch(
    `${supabaseUrl}/rest/v1/clinical_notes?id=eq.${noteId}&nutritionist_id=eq.${callerId}&patient_id=eq.${patientId}`,
    { method: 'PATCH', headers: createSupabaseHeaders('return=representation'), body: JSON.stringify({ content: content.trim(), updated_at: new Date().toISOString() }) }
  );
  const notes = await resp.json();
  const note = Array.isArray(notes) ? notes[0] : notes;
  return res.json({ note });
});

app.delete('/patients/:patientId/clinical-notes/:noteId', requireAuth, async (req, res) => {
  const patientId = String(req.params.patientId);
  const noteId = String(req.params.noteId);
  const callerId = (req as any).userId as string;
  await checkLogAccess(patientId, callerId);
  await fetch(
    `${supabaseUrl}/rest/v1/clinical_notes?id=eq.${noteId}&nutritionist_id=eq.${callerId}&patient_id=eq.${patientId}`,
    { method: 'DELETE', headers: createSupabaseHeaders() }
  );
  return res.json({ ok: true });
});

// ── Weekly Summary Push ──────────────────────────────────────────────────────
// Sends weekly summary notification to a patient (can be called manually or by scheduler)

app.post('/patients/:patientId/weekly-summary-push', requireAuth, async (req, res) => {
  const patientId = String(req.params.patientId);
  const auth = getReqAuth(req);
  // Only the patient themselves can trigger this
  if (!auth || auth.appUserId !== patientId) return res.status(403).json({ message: 'Acceso denegado' });

  // Get last 7 days of entries
  const today = new Date();
  const from = new Date(today);
  from.setDate(from.getDate() - 6);
  const fromStr = from.toISOString().split('T')[0];
  const toStr = today.toISOString().split('T')[0];

  const logResp = await fetch(
    `${supabaseUrl}/rest/v1/log_entries?patient_id=eq.${patientId}&entry_date=gte.${fromStr}&entry_date=lte.${toStr}&select=entry_type,entry_date,calories`,
    { headers: createSupabaseHeaders() }
  );
  const entries = await logResp.json();

  const days = new Set((Array.isArray(entries) ? entries : []).map((e: any) => e.entry_date));
  const foodEntries = (Array.isArray(entries) ? entries : []).filter((e: any) => e.entry_type === 'food');
  const totalCal = foodEntries.reduce((s: number, e: any) => s + (e.calories || 0), 0);
  const avgCal = foodEntries.length > 0 ? Math.round(totalCal / days.size) : null;

  const notifBody = avgCal
    ? `Registraste ${days.size} días esta semana · Promedio: ${avgCal} kcal/día`
    : `Registraste ${days.size} de 7 días esta semana. ¡Seguí así!`;

  await sendPushNotificationToUser(patientId, {
    title: '📊 Tu resumen semanal',
    body: notifBody,
    data: { screen: 'FoodLog' },
  }).catch(() => null);

  return res.json({ ok: true, days: days.size, avgCal });
});

// ── Achievements / Gamification ───────────────────────────────────────────────

const ACHIEVEMENT_DEFS = [
  // Registros alimentarios
  { id: 'first_log', title: 'Primer registro', description: 'Registraste tu primera comida', icon: 'nutrition-outline', xp: 10, hidden: false, color: '#10B981', max: 1 },
  { id: 'logs_10', title: '10 registros', description: 'Registraste 10 comidas en total', icon: 'list-outline', xp: 20, hidden: false, color: '#10B981', max: 10 },
  { id: 'logs_50', title: '50 registros', description: 'Registraste 50 comidas en total', icon: 'trophy-outline', xp: 50, hidden: false, color: '#F59E0B', max: 50 },
  { id: 'logs_100', title: '100 registros', description: '¡100 registros de comida!', icon: 'medal-outline', xp: 100, hidden: false, color: '#EF4444', max: 100 },
  // Streaks
  { id: 'streak_3', title: '3 días seguidos', description: 'Registraste 3 días consecutivos', icon: 'flame-outline', xp: 30, hidden: false, color: '#F59E0B', max: 3 },
  { id: 'streak_7', title: 'Una semana', description: '7 días consecutivos de registro', icon: 'flame-outline', xp: 70, hidden: false, color: '#F59E0B', max: 7 },
  { id: 'streak_14', title: 'Dos semanas', description: '14 días consecutivos de registro', icon: 'flash-outline', xp: 150, hidden: false, color: '#7C3AED', max: 14 },
  { id: 'streak_30', title: 'Un mes', description: '30 días consecutivos de registro', icon: 'star-outline', xp: 300, hidden: false, color: '#7C3AED', max: 30 },
  // Metas nutricionales
  { id: 'goals_3', title: '3 días con meta', description: 'Cumpliste tu meta calórica 3 días seguidos', icon: 'checkmark-circle-outline', xp: 50, hidden: false, color: '#10B981', max: 3 },
  { id: 'goals_7', title: 'Semana perfecta', description: 'Cumpliste tu meta calórica 7 días seguidos', icon: 'star-half-outline', xp: 120, hidden: false, color: '#F59E0B', max: 7 },
  // Turnos
  { id: 'appt_first', title: 'Primera consulta', description: 'Asististe a tu primera consulta', icon: 'medical-outline', xp: 30, hidden: false, color: '#3B82F6', max: 1 },
  { id: 'appt_5', title: '5 consultas', description: 'Asististe a 5 consultas con tu nutricionista', icon: 'heart-outline', xp: 75, hidden: false, color: '#3B82F6', max: 5 },
  { id: 'appt_10', title: '10 consultas', description: 'Asististe a 10 consultas — ¡comprometido!', icon: 'ribbon-outline', xp: 150, hidden: false, color: '#3B82F6', max: 10 },
  // Peso
  { id: 'weight_first', title: 'Primer pesaje', description: 'Registraste tu primer peso', icon: 'scale-outline', xp: 15, hidden: false, color: '#06B6D4', max: 1 },
  { id: 'weight_10', title: '10 pesajes', description: 'Registraste tu peso 10 veces', icon: 'trending-down-outline', xp: 50, hidden: false, color: '#06B6D4', max: 10 },
  // Análisis
  { id: 'lab_first', title: 'Primer análisis', description: 'Cargaste tu primer análisis clínico', icon: 'flask-outline', xp: 30, hidden: false, color: '#8B5CF6', max: 1 },
  { id: 'lab_3', title: 'Seguimiento clínico', description: 'Cargaste 3 análisis clínicos', icon: 'document-text-outline', xp: 60, hidden: false, color: '#8B5CF6', max: 3 },
  // Ocultos
  { id: 'night_owl', title: 'Búho nocturno', description: 'Registraste una comida después de las 22hs', icon: 'moon-outline', xp: 20, hidden: true, color: '#6366F1', max: null },
  { id: 'early_bird', title: 'Madrugador', description: 'Registraste antes de las 7hs', icon: 'sunny-outline', xp: 20, hidden: true, color: '#F59E0B', max: null },
  { id: 'all_meals', title: 'Día completo', description: 'Registraste los 4 tiempos de comida en un día', icon: 'restaurant-outline', xp: 40, hidden: true, color: '#10B981', max: null },
  { id: 'comeback', title: 'De vuelta', description: 'Retomaste el registro después de 7 días sin hacerlo', icon: 'refresh-outline', xp: 25, hidden: true, color: '#EC4899', max: null },
];

const LEVELS = [
  { level: 1, name: 'Iniciando', minXp: 0 },
  { level: 2, name: 'Comprometido', minXp: 100 },
  { level: 3, name: 'Constante', minXp: 250 },
  { level: 4, name: 'Dedicado', minXp: 500 },
  { level: 5, name: 'Experto', minXp: 900 },
  { level: 6, name: 'Campeón', minXp: 1400 },
];

function computeStreak(sortedDates: string[]): { current: number; best: number } {
  if (sortedDates.length === 0) return { current: 0, best: 0 };
  const today = new Date();
  today.setHours(12, 0, 0, 0);
  const todayStr = today.toISOString().split('T')[0];
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = yesterday.toISOString().split('T')[0];
  const dateSet = new Set(sortedDates);
  let current = 0;
  const startFrom = dateSet.has(todayStr) ? todayStr : dateSet.has(yesterdayStr) ? yesterdayStr : null;
  if (startFrom) {
    const d = new Date(startFrom + 'T12:00:00');
    while (dateSet.has(d.toISOString().split('T')[0])) {
      current++;
      d.setDate(d.getDate() - 1);
    }
  }
  let best = current;
  let run = 1;
  for (let i = 1; i < sortedDates.length; i++) {
    const prev = new Date(sortedDates[i - 1] + 'T12:00:00');
    const curr = new Date(sortedDates[i] + 'T12:00:00');
    const diffDays = Math.round((curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays === 1) {
      run++;
    } else {
      best = Math.max(best, run);
      run = 1;
    }
  }
  best = Math.max(best, run);
  return { current, best };
}

app.get('/patients/:patientId/achievements', requireAuth, async (req, res) => {
  const patientId = String(req.params.patientId);
  const callerId = (req as any).userId as string;
  try { await checkLogAccess(patientId, callerId); } catch { return res.status(403).json({ message: 'No tenés acceso' }); }

  // knownIds sent by client (comma-separated) — used to detect newly unlocked and send push
  const knownIdsRaw = String(req.query.knownIds || '');
  const knownIds = new Set<string>(knownIdsRaw.split(',').filter(Boolean));

  const [logResp, weightResp, labResp, apptResp, goalResp] = await Promise.all([
    fetch(`${supabaseUrl}/rest/v1/log_entries?patient_id=eq.${patientId}&select=entry_date,entry_type,entry_time,meal_type,calories&order=entry_date.asc`, { headers: createSupabaseHeaders() }),
    fetch(`${supabaseUrl}/rest/v1/weight_logs?patient_id=eq.${patientId}&select=date&order=date.asc`, { headers: createSupabaseHeaders() }),
    fetch(`${supabaseUrl}/rest/v1/lab_results?patient_id=eq.${patientId}&select=id`, { headers: createSupabaseHeaders() }),
    fetch(`${supabaseUrl}/rest/v1/appointments?patient_id=eq.${patientId}&status=eq.completed&select=id`, { headers: createSupabaseHeaders() }),
    fetch(`${supabaseUrl}/rest/v1/nutrition_goals?patient_id=eq.${patientId}&is_active=eq.true&order=created_at.desc&limit=1`, { headers: createSupabaseHeaders() }),
  ]);

  const [rawLog, rawWeight, rawLab, rawAppt, rawGoal] = await Promise.all([
    logResp.json(), weightResp.json(), labResp.json(), apptResp.json(), goalResp.json().catch(() => []),
  ]);

  const logEntries: any[] = Array.isArray(rawLog) ? rawLog : [];
  const weightLogs: any[] = Array.isArray(rawWeight) ? rawWeight : [];
  const labResults: any[] = Array.isArray(rawLab) ? rawLab : [];
  const completedAppts: any[] = Array.isArray(rawAppt) ? rawAppt : [];
  const activeGoal = Array.isArray(rawGoal) ? rawGoal[0] : null;

  // Food-only entries sorted by date
  const foodEntries = logEntries.filter((e) => e.entry_type === 'food');
  const logDates = [...new Set(foodEntries.map((e) => e.entry_date as string))].sort();
  const totalFoodLogs = foodEntries.length;
  const streak = computeStreak(logDates);

  // All meals in one day check
  const mealsByDay: Record<string, Set<string>> = {};
  foodEntries.forEach((e) => {
    if (!mealsByDay[e.entry_date]) mealsByDay[e.entry_date] = new Set();
    if (e.meal_type) mealsByDay[e.entry_date].add(e.meal_type);
  });
  const allMealsDay = Object.values(mealsByDay).some((s) =>
    ['desayuno', 'almuerzo', 'merienda', 'cena'].every((m) => s.has(m))
  );

  // Night owl / early bird
  const nightOwl = foodEntries.some((e) => {
    if (!e.entry_time) return false;
    const h = parseInt(String(e.entry_time).split(':')[0], 10);
    return h >= 22;
  });
  const earlyBird = foodEntries.some((e) => {
    if (!e.entry_time) return false;
    const h = parseInt(String(e.entry_time).split(':')[0], 10);
    return h < 7;
  });

  // Comeback: gap >= 7 days then resumed
  let comeback = false;
  for (let i = 1; i < logDates.length; i++) {
    const prev = new Date(logDates[i - 1] + 'T12:00:00');
    const curr = new Date(logDates[i] + 'T12:00:00');
    const diffDays = Math.round((curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays >= 7) { comeback = true; break; }
  }

  // ── Nutrition goal streak ────────────────────────────────────────────────────
  let goalStreak = 0;
  if (activeGoal?.calories_goal && activeGoal.calories_goal > 0) {
    const goal = Number(activeGoal.calories_goal);
    // Build map of daily calorie sums (last 30 days)
    const caloriesByDay: Record<string, number> = {};
    foodEntries.forEach((e) => {
      const cal = Number(e.calories);
      if (!isNaN(cal) && cal > 0) {
        caloriesByDay[e.entry_date] = (caloriesByDay[e.entry_date] || 0) + cal;
      }
    });
    // Compute consecutive days (backwards from today/yesterday) where cals ≈ 80–115% of goal
    const today = new Date(); today.setHours(12, 0, 0, 0);
    let d = new Date(today);
    // Allow today or yesterday as starting point
    if (!caloriesByDay[d.toISOString().split('T')[0]]) d.setDate(d.getDate() - 1);
    while (true) {
      const ds = d.toISOString().split('T')[0];
      const cal = caloriesByDay[ds];
      if (!cal) break;
      const pct = cal / goal;
      if (pct < 0.8 || pct > 1.15) break;
      goalStreak++;
      d.setDate(d.getDate() - 1);
    }
  }

  // Evaluate each achievement
  const unlocked = new Set<string>();
  if (totalFoodLogs >= 1) unlocked.add('first_log');
  if (totalFoodLogs >= 10) unlocked.add('logs_10');
  if (totalFoodLogs >= 50) unlocked.add('logs_50');
  if (totalFoodLogs >= 100) unlocked.add('logs_100');
  if (streak.best >= 3) unlocked.add('streak_3');
  if (streak.best >= 7) unlocked.add('streak_7');
  if (streak.best >= 14) unlocked.add('streak_14');
  if (streak.best >= 30) unlocked.add('streak_30');
  if (goalStreak >= 3) unlocked.add('goals_3');
  if (goalStreak >= 7) unlocked.add('goals_7');
  if (completedAppts.length >= 1) unlocked.add('appt_first');
  if (completedAppts.length >= 5) unlocked.add('appt_5');
  if (completedAppts.length >= 10) unlocked.add('appt_10');
  if (weightLogs.length >= 1) unlocked.add('weight_first');
  if (weightLogs.length >= 10) unlocked.add('weight_10');
  if (labResults.length >= 1) unlocked.add('lab_first');
  if (labResults.length >= 3) unlocked.add('lab_3');
  if (nightOwl) unlocked.add('night_owl');
  if (earlyBird) unlocked.add('early_bird');
  if (allMealsDay) unlocked.add('all_meals');
  if (comeback) unlocked.add('comeback');

  // ── Progress map for locked achievements ─────────────────────────────────────
  const progressMap: Record<string, { current: number; max: number }> = {
    first_log:   { current: Math.min(totalFoodLogs, 1), max: 1 },
    logs_10:     { current: Math.min(totalFoodLogs, 10), max: 10 },
    logs_50:     { current: Math.min(totalFoodLogs, 50), max: 50 },
    logs_100:    { current: Math.min(totalFoodLogs, 100), max: 100 },
    streak_3:    { current: Math.min(streak.best, 3), max: 3 },
    streak_7:    { current: Math.min(streak.best, 7), max: 7 },
    streak_14:   { current: Math.min(streak.best, 14), max: 14 },
    streak_30:   { current: Math.min(streak.best, 30), max: 30 },
    goals_3:     { current: Math.min(goalStreak, 3), max: 3 },
    goals_7:     { current: Math.min(goalStreak, 7), max: 7 },
    appt_first:  { current: Math.min(completedAppts.length, 1), max: 1 },
    appt_5:      { current: Math.min(completedAppts.length, 5), max: 5 },
    appt_10:     { current: Math.min(completedAppts.length, 10), max: 10 },
    weight_first:{ current: Math.min(weightLogs.length, 1), max: 1 },
    weight_10:   { current: Math.min(weightLogs.length, 10), max: 10 },
    lab_first:   { current: Math.min(labResults.length, 1), max: 1 },
    lab_3:       { current: Math.min(labResults.length, 3), max: 3 },
  };

  // Compute total XP
  const totalXp = ACHIEVEMENT_DEFS.filter((a) => unlocked.has(a.id)).reduce((s, a) => s + a.xp, 0);

  // Level
  let levelInfo = LEVELS[0];
  for (const l of LEVELS) {
    if (totalXp >= l.minXp) levelInfo = l;
  }
  const nextLevel = LEVELS.find((l) => l.minXp > totalXp) || null;

  const achievements = ACHIEVEMENT_DEFS.map((a) => ({
    ...a,
    unlocked: unlocked.has(a.id),
    progress: progressMap[a.id] ?? null,
  }));

  // ── Push notifications for newly unlocked achievements ───────────────────────
  if (knownIds.size > 0) {
    const newlyUnlocked = [...unlocked].filter((id) => !knownIds.has(id));
    for (const id of newlyUnlocked) {
      const def = ACHIEVEMENT_DEFS.find((a) => a.id === id);
      if (def && !def.hidden) {
        await sendPushNotificationToUser(patientId, {
          title: '🏆 ¡Logro desbloqueado!',
          body: def.title,
          data: { type: 'achievement', achievementId: id },
        }).catch(() => {/* ignore push errors */});
      }
    }
  }

  return res.json({
    streak: { current: streak.current, best: streak.best },
    totalXp,
    level: { ...levelInfo, nextLevelXp: nextLevel?.minXp ?? null, nextLevelName: nextLevel?.name ?? null },
    achievements,
    goalStreak,
    stats: {
      totalFoodLogs,
      completedAppts: completedAppts.length,
      weightLogs: weightLogs.length,
      labResults: labResults.length,
      daysLogged: logDates.length,
      goalStreak,
    },
  });
});

// ── Email verification ────────────────────────────────────────────────────────
app.get('/auth/verify-email', async (req, res) => {
  const token = typeof req.query.token === 'string' ? req.query.token.trim() : '';
  if (!token) return res.status(400).json({ message: 'Token requerido.' });

  const result = await consumeAuthToken(token, 'email_verification');
  if ('error' in result) {
    return res.status(result.expired ? 410 : 400).json({ message: result.error });
  }

  await fetch(`${supabaseUrl}/rest/v1/app_users?id=eq.${result.userId}`, {
    method: 'PATCH',
    headers: { ...createSupabaseHeaders(), Prefer: 'return=minimal' },
    body: JSON.stringify({ email_verified: true }),
  });

  return res.status(200).json({ message: 'Email verificado correctamente. Ya podés iniciar sesión.' });
});

app.post('/auth/resend-verification', authLimiter, async (req, res) => {
  const body = req.body as Record<string, unknown>;
  const email = normalizeOptionalString(body.email)?.toLowerCase();
  if (!email) return res.status(400).json({ message: 'email es obligatorio.' });

  const userQuery = new URLSearchParams({ select: 'id,name,email,email_verified', email: `eq.${email}`, limit: '1' });
  const userRes = await fetch(`${supabaseUrl}/rest/v1/app_users?${userQuery}`, { headers: createSupabaseHeaders() });
  const rows = (await userRes.json().catch(() => [])) as { id: string; name: string; email: string; email_verified: boolean }[];
  const user = rows[0];

  // Always respond 200 to avoid leaking which emails are registered
  if (!user || user.email_verified) {
    return res.status(200).json({ message: 'Si el email existe y no está verificado, recibirás un nuevo enlace.' });
  }

  const appBaseUrl = process.env.APP_BASE_URL || 'http://localhost:3001';
  const tokenResult = await createAuthToken(user.id, 'email_verification', 60 * 24);
  if ('token' in tokenResult) {
    const verifyUrl = `${appBaseUrl}/auth/verify-email?token=${tokenResult.token}`;
    await sendTransactionalEmail({
      to: email,
      subject: 'Verificá tu cuenta en NutriMatch',
      html: `<p>Hola ${user.name},</p><p>Hacé clic en el enlace para verificar tu cuenta:</p><p><a href="${verifyUrl}">${verifyUrl}</a></p><p>El enlace expira en 24 horas.</p>`,
      text: `Hola ${user.name},\n\nVerificá tu cuenta: ${verifyUrl}\n\nExpira en 24 horas.`,
    });
  }

  return res.status(200).json({ message: 'Si el email existe y no está verificado, recibirás un nuevo enlace.' });
});

// ── Password recovery ─────────────────────────────────────────────────────────
app.post('/auth/forgot-password', authLimiter, async (req, res) => {
  const body = req.body as Record<string, unknown>;
  const email = normalizeOptionalString(body.email)?.toLowerCase();
  if (!email) return res.status(400).json({ message: 'email es obligatorio.' });

  const userQuery = new URLSearchParams({ select: 'id,name,email', email: `eq.${email}`, limit: '1' });
  const userRes = await fetch(`${supabaseUrl}/rest/v1/app_users?${userQuery}`, { headers: createSupabaseHeaders() });
  const rows = (await userRes.json().catch(() => [])) as { id: string; name: string; email: string }[];
  const user = rows[0];

  // Always respond 200 to avoid leaking which emails are registered
  if (user) {
    const appBaseUrl = process.env.APP_BASE_URL || 'http://localhost:3001';
    const tokenResult = await createAuthToken(user.id, 'password_reset', 60);
    if ('token' in tokenResult) {
      const resetUrl = `${appBaseUrl}/auth/reset-password?token=${tokenResult.token}`;
      await sendTransactionalEmail({
        to: email,
        subject: 'Restablecé tu contraseña en NutriMatch',
        html: `<p>Hola ${user.name},</p><p>Recibimos una solicitud para restablecer tu contraseña. Hacé clic en el enlace:</p><p><a href="${resetUrl}">${resetUrl}</a></p><p>El enlace expira en 1 hora. Si no solicitaste esto, ignorá este email.</p>`,
        text: `Hola ${user.name},\n\nRestablecé tu contraseña: ${resetUrl}\n\nExpira en 1 hora. Si no solicitaste esto, ignorá este email.`,
      });
    }
  }

  return res.status(200).json({ message: 'Si el email está registrado, recibirás un enlace para restablecer tu contraseña.' });
});

app.post('/auth/reset-password', authLimiter, async (req, res) => {
  const body = req.body as Record<string, unknown>;
  const token = normalizeOptionalString(body.token);
  const newPassword = normalizeOptionalString(body.newPassword);

  if (!token || !newPassword) {
    return res.status(400).json({ message: 'token y newPassword son obligatorios.' });
  }
  if (newPassword.length < 8) {
    return res.status(400).json({ message: 'La contraseña debe tener al menos 8 caracteres.' });
  }

  const result = await consumeAuthToken(token, 'password_reset');
  if ('error' in result) {
    return res.status(result.expired ? 410 : 400).json({ message: result.error });
  }

  // Fetch user to get auth_user_id
  const userQuery = new URLSearchParams({ select: 'id,auth_user_id', id: `eq.${result.userId}`, limit: '1' });
  const userRes = await fetch(`${supabaseUrl}/rest/v1/app_users?${userQuery}`, { headers: createSupabaseHeaders() });
  const rows = (await userRes.json().catch(() => [])) as { id: string; auth_user_id: string | null }[];
  const user = rows[0];
  if (!user) return res.status(404).json({ message: 'Usuario no encontrado.' });

  if (hasSupabaseAuthConfig && user.auth_user_id) {
    const authUpdateRes = await fetch(`${supabaseUrl}/auth/v1/admin/users/${user.auth_user_id}`, {
      method: 'PUT',
      headers: createSupabaseHeaders(),
      body: JSON.stringify({ password: newPassword }),
    });
    if (!authUpdateRes.ok) {
      return res.status(500).json({ message: 'No se pudo actualizar la contraseña. Intentá de nuevo.' });
    }
    await fetch(`${supabaseUrl}/rest/v1/app_users?id=eq.${user.id}`, {
      method: 'PATCH',
      headers: { ...createSupabaseHeaders(), Prefer: 'return=minimal' },
      body: JSON.stringify({ password_hash: null }),
    });
  } else {
    const newHash = crypto.createHash('sha256').update(newPassword).digest('hex');
    await fetch(`${supabaseUrl}/rest/v1/app_users?id=eq.${user.id}`, {
      method: 'PATCH',
      headers: { ...createSupabaseHeaders(), Prefer: 'return=minimal' },
      body: JSON.stringify({ password_hash: newHash }),
    });
  }

  return res.status(200).json({ message: 'Contraseña actualizada correctamente. Ya podés iniciar sesión.' });
});

export default app;
