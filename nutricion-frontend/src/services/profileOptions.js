export const GENDER_OPTIONS = [
  'Femenino',
  'Masculino',
  'No binario',
  'Prefiero no decir',
];

export const SPECIALTY_OPTIONS = [
  'Nutrición clínica',
  'Nutrición deportiva',
  'Nutrición funcional',
  'Nutrición pediátrica',
  'Nutrición vegetariana/vegana',
  'Nutrición para diabetes',
];

export const DIETARY_PREFERENCE_OPTIONS = [
  'Sin gluten (celíaco)',
  'Sin lactosa',
  'Vegetariano',
  'Vegano',
  'Keto',
  'Diabetes friendly',
];

export const NUTRITIONIST_SERVICE_OPTIONS = [
  'Planes de alimentación',
  'Bioimpedancia',
  'Rutinas deportivas',
  'Antropometría',
  'Educación alimentaria',
  'Seguimiento online',
  'Talleres grupales',
];

// Goals a patient can choose, grouped by the specialty they're looking for
export const GOALS_BY_SPECIALTY = {
  'Nutrición clínica': [
    'Bajar de peso',
    'Subir de peso',
    'Mejorar análisis clínicos',
    'Control de enfermedades crónicas',
    'Hábitos alimentarios saludables',
  ],
  'Nutrición deportiva': [
    'Aumentar masa muscular',
    'Mejorar rendimiento deportivo',
    'Bajar de peso para competencia',
    'Recuperación post-entrenamiento',
  ],
  'Nutrición funcional': [
    'Mejorar energía y vitalidad',
    'Reducir inflamación',
    'Equilibrio hormonal',
    'Mejorar digestión',
  ],
  'Nutrición pediátrica': [
    'Crecimiento saludable',
    'Alimentación selectiva',
    'Sobrepeso infantil',
    'Introducción de sólidos',
  ],
  'Nutrición vegetariana/vegana': [
    'Transición a alimentación vegetal',
    'Cubrir carencias nutricionales',
    'Diversificación de dieta vegetal',
  ],
  'Nutrición para diabetes': [
    'Control glucémico',
    'Pérdida de peso con diabetes',
    'Educación diabetológica',
  ],
};

// Shown when no specialty is selected yet
export const GENERAL_GOALS = [
  'Bajar de peso',
  'Subir de peso',
  'Aprender a comer mejor',
  'Mejorar mis análisis',
  'Cambiar hábitos alimentarios',
];

// All unique goals (used by nutritionist multi-select and backend validation)
export const ALL_TREATMENT_GOALS = [
  'Bajar de peso',
  'Subir de peso',
  'Aprender a comer mejor',
  'Mejorar mis análisis',
  'Cambiar hábitos alimentarios',
  'Mejorar análisis clínicos',
  'Control de enfermedades crónicas',
  'Hábitos alimentarios saludables',
  'Aumentar masa muscular',
  'Mejorar rendimiento deportivo',
  'Bajar de peso para competencia',
  'Recuperación post-entrenamiento',
  'Mejorar energía y vitalidad',
  'Reducir inflamación',
  'Equilibrio hormonal',
  'Mejorar digestión',
  'Crecimiento saludable',
  'Alimentación selectiva',
  'Sobrepeso infantil',
  'Introducción de sólidos',
  'Transición a alimentación vegetal',
  'Cubrir carencias nutricionales',
  'Diversificación de dieta vegetal',
  'Control glucémico',
  'Pérdida de peso con diabetes',
  'Educación diabetológica',
];

// Physical activity levels (for TDEE calculation)
export const ACTIVITY_LEVEL_OPTIONS = [
  { key: 'sedentary', label: 'Sedentario', description: 'Poco o ningún ejercicio' },
  { key: 'light', label: 'Levemente activo', description: '1-3 días/semana' },
  { key: 'moderate', label: 'Moderadamente activo', description: '3-5 días/semana' },
  { key: 'very_active', label: 'Muy activo', description: '6-7 días/semana' },
  { key: 'extra_active', label: 'Extremadamente activo', description: 'Atleta o trabajo físico intenso' },
];

// Common predefined diseases for the patient form
export const COMMON_DISEASE_OPTIONS = [
  'Hipertensión',
  'Diabetes tipo 1',
  'Diabetes tipo 2',
  'Celiaquía',
  'Hipotiroidismo',
  'Hipertiroidismo',
  'Enfermedad renal crónica',
  'Enfermedad cardiovascular',
  'Síndrome de colon irritable',
  'Reflujo gastroesofágico',
  'Anemia',
  'Gota',
];
