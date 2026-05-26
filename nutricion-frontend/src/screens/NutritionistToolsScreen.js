import { useMemo, useState } from 'react';
import {
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors, getThemeColors, radius } from '../theme';
import SubscriptionGate from '../components/ui/SubscriptionGate';
import { useAppTheme } from '../components/theme/AppThemeProvider';
import AppCard from '../components/ui/AppCard';
import EmptyState from '../components/ui/EmptyState';
import PrimaryButton from '../components/ui/PrimaryButton';

// ─── Tool catalog ────────────────────────────────────────────────────────────────

const TOOLS = [
  { key: 'general', label: 'General', icon: 'person-outline', gradient: colors.gradients.purple, subtitle: 'TMB, GET, IMC, macros' },
  { key: 'pregnant', label: 'Embarazada', icon: 'heart-outline', gradient: ['#EC4899', '#BE185D'], subtitle: 'Calorías, proteínas, aumento de peso' },
  { key: 'elderly', label: 'Adulto mayor', icon: 'accessibility-outline', gradient: colors.gradients.teal, subtitle: 'Proteínas, GET, sarcopenia' },
  { key: 'athlete', label: 'Deportista', icon: 'barbell-outline', gradient: colors.gradients.blue, subtitle: 'CHO, proteínas, hidratación' },
  { key: 'burned', label: 'Quemado', icon: 'flame-outline', gradient: ['#F97316', '#DC2626'], subtitle: 'Curreri, Parkland, proteínas' },
  { key: 'renal', label: 'Renal / Diálisis', icon: 'water-outline', gradient: ['#0EA5E9', '#0369A1'], subtitle: 'Proteínas, fósforo, potasio' },
];

// ─── Shared option tables ────────────────────────────────────────────────────────

const SEX_OPTIONS = [
  { key: 'female', label: 'Femenino', bmrOffset: -161 },
  { key: 'male', label: 'Masculino', bmrOffset: 5 },
];

const ACTIVITY_OPTIONS = [
  { key: 'sedentary', label: 'Sedentario', factor: 1.2, helper: 'Poca o nula actividad física' },
  { key: 'light', label: 'Ligero', factor: 1.375, helper: '1-3 días/semana' },
  { key: 'moderate', label: 'Moderado', factor: 1.55, helper: '3-5 días/semana' },
  { key: 'high', label: 'Alto', factor: 1.725, helper: '6-7 días/semana' },
  { key: 'very_high', label: 'Muy alto', factor: 1.9, helper: 'Trabajo físico + entrenamiento intenso' },
];

const GOAL_OPTIONS = [
  { key: 'loss', label: 'Pérdida de grasa', helper: 'Déficit moderado (~15%)', calorieFactor: 0.85, proteinPerKg: 2.0, fatPerKg: 0.8 },
  { key: 'maintain', label: 'Mantenimiento', helper: 'Balance energético', calorieFactor: 1.0, proteinPerKg: 1.6, fatPerKg: 0.9 },
  { key: 'gain', label: 'Ganancia muscular', helper: 'Superávit moderado (~10%)', calorieFactor: 1.1, proteinPerKg: 1.8, fatPerKg: 1.0 },
];

const TRIMESTER_OPTIONS = [
  { key: 'first', label: '1er trimestre', extraKcal: 0, note: 'Sin extra calórico recomendado (IOM 2009)' },
  { key: 'second', label: '2do trimestre', extraKcal: 340, note: '+340 kcal/día sobre mantenimiento' },
  { key: 'third', label: '3er trimestre', extraKcal: 450, note: '+450 kcal/día sobre mantenimiento' },
];

// Gestational weight gain goals by pre-pregnancy BMI (IOM 2009)
const GESTATIONAL_GAIN = [
  { label: 'Bajo peso', bmiMax: 18.5, totalMin: 12.5, totalMax: 18, weeklyRange: '0,44–0,58 kg/sem' },
  { label: 'Peso normal', bmiMin: 18.5, bmiMax: 25, totalMin: 11.5, totalMax: 16, weeklyRange: '0,35–0,50 kg/sem' },
  { label: 'Sobrepeso', bmiMin: 25, bmiMax: 30, totalMin: 7, totalMax: 11.5, weeklyRange: '0,23–0,33 kg/sem' },
  { label: 'Obesidad', bmiMin: 30, totalMin: 5, totalMax: 9, weeklyRange: '0,17–0,27 kg/sem' },
];

// SAD/ALAD kcal/kg factors by current BMI
const SAD_KCAL_FACTORS = [
  { label: 'Bajo peso', bmiMax: 18.5, kcalPerKg: 37.5, rangeText: '35–40 kcal/kg' },
  { label: 'Normopeso', bmiMin: 18.5, bmiMax: 25, kcalPerKg: 30, rangeText: '30 kcal/kg' },
  { label: 'Sobrepeso', bmiMin: 25, bmiMax: 30, kcalPerKg: 25, rangeText: '25 kcal/kg' },
  { label: 'Obesidad', bmiMin: 30, kcalPerKg: 22.5, rangeText: '20–25 kcal/kg' },
];

const getSadFactor = (imc) => {
  if (!imc) return null;
  if (imc < 18.5) return SAD_KCAL_FACTORS[0];
  if (imc < 25) return SAD_KCAL_FACTORS[1];
  if (imc < 30) return SAD_KCAL_FACTORS[2];
  return SAD_KCAL_FACTORS[3];
};

const PREGNANT_METHOD_OPTIONS = [
  { key: 'pregestacional', label: 'Con peso pre-gestacional', helper: 'Mifflin-St Jeor + extra calórico IOM 2009' },
  { key: 'actual', label: 'Sin peso pre-gestacional', helper: 'Fórmula SAD/ALAD con peso actual' },
];

const SPORT_TYPES = [
  { key: 'endurance', label: 'Resistencia', helper: 'Running, ciclismo, natación, triatlón', proteinMin: 1.4, proteinMax: 1.7, choNote: 'CHO como combustible principal' },
  { key: 'strength', label: 'Fuerza', helper: 'Halterofilia, powerlifting, crossfit', proteinMin: 1.6, proteinMax: 2.2, choNote: 'Proteína elevada para síntesis muscular' },
  { key: 'team', label: 'Deporte de equipo', helper: 'Fútbol, básquet, rugby, hockey', proteinMin: 1.4, proteinMax: 1.8, choNote: 'Balance resistencia-fuerza' },
  { key: 'combat', label: 'Deportes de combate', helper: 'Boxeo, MMA, judo, lucha', proteinMin: 1.6, proteinMax: 2.0, choNote: 'Atención al control de peso' },
];

const TRAINING_HOURS = [
  { key: 'less_one', label: '<1h/día', choRange: '3–5 g/kg', extraKcal: 200, hydration: '500–700 ml extra' },
  { key: 'one_two', label: '1–2h/día', choRange: '5–7 g/kg', extraKcal: 450, hydration: '750–1.500 ml extra' },
  { key: 'two_three', label: '2–3h/día', choRange: '6–10 g/kg', extraKcal: 750, hydration: '1.500–2.000 ml extra' },
  { key: 'more_three', label: '>3h/día', choRange: '8–12 g/kg', extraKcal: 1100, hydration: '+2.000 ml extra' },
];

const TBSA_SEVERITY = [
  { key: 'mild', label: 'Leve (<20% SCQ)', max: 20, protMin: 1.5, protMax: 2.0, note: 'Riesgo nutricional moderado' },
  { key: 'moderate', label: 'Moderado (20–40% SCQ)', min: 20, max: 40, protMin: 2.0, protMax: 2.5, note: 'Hipermetabolismo significativo' },
  { key: 'severe', label: 'Severo (>40% SCQ)', min: 40, protMin: 2.5, protMax: 3.0, note: 'Estado hipercatabólico extremo' },
];

const DIALYSIS_TYPES = [
  { key: 'none', label: 'ERC sin diálisis', protMin: 0.6, protMax: 0.8, note: 'Restricción proteica para enlentecer progresión (KDOQI)' },
  { key: 'hemodialysis', label: 'Hemodiálisis', protMin: 1.2, protMax: 1.4, note: 'Aumentar proteína por pérdidas en diálisis (KDOQI/ESPEN)' },
  { key: 'peritoneal', label: 'Diálisis peritoneal', protMin: 1.2, protMax: 1.5, note: 'Pérdidas proteicas peritoneales adicionales' },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────────

const parseNum = (v) => {
  const n = Number(String(v || '').replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? n : null;
};

const fmtKcal = (v) => `${Math.round(Number(v || 0))} kcal/día`;
const fmtKg = (v) => `${Number(v || 0).toFixed(1)} kg`;
const fmtMacro = (g, pct) => `${Math.round(g || 0)} g (${Math.round(pct || 0)}%)`;

const calcImc = (weightKg, heightM) => {
  if (!weightKg || !heightM) return null;
  return weightKg / (heightM * heightM);
};

const imcLabel = (imc) => {
  if (!imc) return null;
  if (imc < 18.5) return 'Bajo peso';
  if (imc < 25) return 'Normopeso';
  if (imc < 30) return 'Sobrepeso';
  if (imc < 35) return 'Obesidad I';
  if (imc < 40) return 'Obesidad II';
  return 'Obesidad III';
};

const gestationalCategory = (imc) => {
  if (!imc) return null;
  if (imc < 18.5) return GESTATIONAL_GAIN[0];
  if (imc < 25) return GESTATIONAL_GAIN[1];
  if (imc < 30) return GESTATIONAL_GAIN[2];
  return GESTATIONAL_GAIN[3];
};

// Mifflin-St Jeor
const calcTmb = (weight, height, age, sexOffset) =>
  10 * weight + 6.25 * height - 5 * age + sexOffset;

// ─── Reusable sub-components ─────────────────────────────────────────────────────

function AP({ style, children, focusBorderColor = '#111827', ...props }) {
  return (
    <Pressable
      {...props}
      accessibilityRole="button"
      style={({ hovered, focused, pressed }) => [
        style,
        styles.webCursor,
        hovered && styles.hover,
        focused && [styles.focus, { borderColor: focusBorderColor }],
        pressed && styles.pressed,
      ]}
    >
      {children}
    </Pressable>
  );
}

function Label({ text, themeColors }) {
  return <Text style={[styles.label, { color: themeColors.darkMid }]}>{text}</Text>;
}

function FieldRow({ children }) {
  return <View style={styles.row}>{children}</View>;
}

function NumInput({ placeholder, value, onChange, half, themeColors }) {
  return (
    <TextInput
      style={[
        styles.input,
        half && styles.half,
        { borderColor: themeColors.border, backgroundColor: themeColors.background, color: themeColors.dark },
      ]}
      placeholder={placeholder}
      placeholderTextColor={themeColors.grayMid}
      value={value}
      onChangeText={onChange}
      keyboardType="decimal-pad"
    />
  );
}

function OptionChips({ options, activeKey, onSelect, themeColors, fbc }) {
  return (
    <View style={styles.chipsWrap}>
      {options.map((o) => {
        const active = activeKey === o.key;
        return (
          <AP
            key={o.key}
            style={[styles.chip, { borderColor: active ? themeColors.primary : themeColors.border, backgroundColor: active ? themeColors.primaryLight : themeColors.background }]}
            focusBorderColor={fbc}
            onPress={() => onSelect(o.key)}
          >
            <Text style={[styles.chipText, { color: active ? themeColors.primary : themeColors.gray }]}>{o.label}</Text>
          </AP>
        );
      })}
    </View>
  );
}

function OptionRows({ options, activeKey, onSelect, themeColors, fbc, showFactor }) {
  return (
    <>
      {options.map((o) => {
        const active = activeKey === o.key;
        return (
          <AP
            key={o.key}
            style={[styles.optionRow, { borderColor: active ? themeColors.primary : themeColors.border, backgroundColor: active ? themeColors.primaryLight : themeColors.background }]}
            focusBorderColor={fbc}
            onPress={() => onSelect(o.key)}
          >
            <View style={{ flex: 1 }}>
              <Text style={[styles.optionLabel, { color: active ? themeColors.primary : themeColors.dark }]}>
                {o.label}{showFactor ? ` (${o.factor})` : ''}
              </Text>
              {o.helper ? <Text style={[styles.optionHelper, { color: themeColors.gray }]}>{o.helper}</Text> : null}
            </View>
            {active ? <Ionicons name="checkmark-circle" size={18} color={themeColors.primary} /> : null}
          </AP>
        );
      })}
    </>
  );
}

function RBox({ label, value, sub, themeColors, color }) {
  return (
    <View style={[styles.rBox, { borderColor: themeColors.border, backgroundColor: themeColors.background }]}>
      <Text style={[styles.rLabel, { color: themeColors.gray }]}>{label}</Text>
      <Text style={[styles.rValue, { color: color || themeColors.primary }]}>{value}</Text>
      {sub ? <Text style={[styles.rSub, { color: themeColors.darkMid }]}>{sub}</Text> : null}
    </View>
  );
}

function Note({ text, themeColors }) {
  return (
    <View style={[styles.noteBox, { backgroundColor: themeColors.primaryLight }]}>
      <Ionicons name="information-circle-outline" size={16} color={themeColors.primary} />
      <Text style={[styles.noteText, { color: themeColors.darkMid }]}>{text}</Text>
    </View>
  );
}

// ─── Main screen ─────────────────────────────────────────────────────────────────

function NutritionistToolsScreenInner({ user }) {
  const navigation = useNavigation();
  const { resolvedTheme, isDark } = useAppTheme();
  const tc = getThemeColors(resolvedTheme);
  const fbc = isDark ? tc.darkMid : '#111827';

  // Tool selector — null = show grid
  const [activeTool, setActiveTool] = useState(null);

  // General form state
  const [gWeight, setGWeight] = useState('');
  const [gHeight, setGHeight] = useState('');
  const [gAge, setGAge] = useState('');
  const [gSex, setGSex] = useState('female');
  const [gActivity, setGActivity] = useState('sedentary');
  const [gGoal, setGGoal] = useState('maintain');

  // Pregnant form state
  const [pMethod, setPMethod] = useState('pregestacional');
  const [pWeight, setPWeight] = useState('');
  const [pHeight, setPHeight] = useState('');
  const [pAge, setPAge] = useState('');
  const [pSex] = useState('female');
  const [pTrimester, setPTrimester] = useState('first');

  // Elderly form state
  const [eWeight, setEWeight] = useState('');
  const [eHeight, setEHeight] = useState('');
  const [eAge, setEAge] = useState('');
  const [eSex, setESex] = useState('female');
  const [eActivity, setEActivity] = useState('sedentary');

  // Athlete form state
  const [aWeight, setAWeight] = useState('');
  const [aHeight, setAHeight] = useState('');
  const [aAge, setAAge] = useState('');
  const [aSex, setASex] = useState('male');
  const [aSport, setASport] = useState('endurance');
  const [aHours, setAHours] = useState('one_two');

  // Burned form state
  const [burnWeight, setBurnWeight] = useState('');
  const [burnTBSA, setBurnTBSA] = useState('');
  const [burnAge, setBurnAge] = useState('');
  const [burnSeverity, setBurnSeverity] = useState('mild');

  // Renal form state
  const [renalWeight, setRenalWeight] = useState('');
  const [renalHeight, setRenalHeight] = useState('');
  const [renalAge, setRenalAge] = useState('');
  const [renalSex, setRenalSex] = useState('female');
  const [renalDialysis, setRenalDialysis] = useState('none');

  // ── General computed ───────────────────────────────────────────────────────────
  const gComp = useMemo(() => {
    const w = parseNum(gWeight), h = parseNum(gHeight), age = parseNum(gAge);
    const hM = h ? h / 100 : null;
    const sex = SEX_OPTIONS.find((s) => s.key === gSex);
    const act = ACTIVITY_OPTIONS.find((a) => a.key === gActivity);
    const goal = GOAL_OPTIONS.find((g) => g.key === gGoal);
    const imc = calcImc(w, hM);
    let tmb = null, get = null, targetKcal = null, macros = null;
    if (w && h && age) {
      tmb = calcTmb(w, h, age, sex.bmrOffset);
      get = tmb * act.factor;
      targetKcal = get * goal.calorieFactor;
      const protG = w * goal.proteinPerKg;
      const fatG = w * goal.fatPerKg;
      const choG = Math.max(0, (targetKcal - protG * 4 - fatG * 9) / 4);
      const total = protG * 4 + fatG * 9 + choG * 4;
      macros = {
        protG, fatG, choG,
        protPct: total > 0 ? (protG * 4 * 100) / total : 0,
        fatPct: total > 0 ? (fatG * 9 * 100) / total : 0,
        choPct: total > 0 ? (choG * 4 * 100) / total : 0,
      };
    }
    const twMin = hM ? 18.5 * hM * hM : null;
    const twMax = hM ? 24.9 * hM * hM : null;
    return { imc, imcLabel: imcLabel(imc), tmb, get, targetKcal, macros, twMin, twMax };
  }, [gWeight, gHeight, gAge, gSex, gActivity, gGoal]);

  // ── Pregnant computed ──────────────────────────────────────────────────────────
  const pComp = useMemo(() => {
    const w = parseNum(pWeight), h = parseNum(pHeight), age = parseNum(pAge);
    const hM = h ? h / 100 : null;
    const trimester = TRIMESTER_OPTIONS.find((t) => t.key === pTrimester);
    const imc = calcImc(w, hM);
    let tmb = null, maintenanceKcal = null, totalKcal = null, proteinG = null, sadFactor = null;

    if (pMethod === 'pregestacional') {
      if (w && h && age) {
        tmb = calcTmb(w, h, age, -161);
        maintenanceKcal = tmb * 1.375;
        totalKcal = maintenanceKcal + trimester.extraKcal;
        proteinG = w * 0.8 + 25; // RDA base + gestacional (IOM)
      }
      const gCat = gestationalCategory(imc);
      return { imc, imcLabel: imcLabel(imc), tmb, maintenanceKcal, totalKcal, proteinG, gCat, trimester, sadFactor: null };
    } else {
      if (w && h) {
        sadFactor = getSadFactor(imc);
        if (sadFactor) {
          maintenanceKcal = w * sadFactor.kcalPerKg;
          totalKcal = maintenanceKcal + trimester.extraKcal;
        }
        proteinG = w * 1.1; // SAD/ALAD: 1,1 g/kg peso actual
      }
      return { imc, imcLabel: imcLabel(imc), tmb: null, maintenanceKcal, totalKcal, proteinG, gCat: null, trimester, sadFactor };
    }
  }, [pWeight, pHeight, pAge, pTrimester, pMethod]);

  // ── Elderly computed ───────────────────────────────────────────────────────────
  const eComp = useMemo(() => {
    const w = parseNum(eWeight), h = parseNum(eHeight), age = parseNum(eAge);
    const hM = h ? h / 100 : null;
    const sex = SEX_OPTIONS.find((s) => s.key === eSex);
    const act = ACTIVITY_OPTIONS.find((a) => a.key === eActivity);
    const imc = calcImc(w, hM);
    let tmb = null, get = null, protMin = null, protMax = null, sarcoRisk = null;
    if (w && h && age) {
      tmb = calcTmb(w, h, age, sex.bmrOffset);
      get = tmb * act.factor;
      const veryElderly = age >= 80;
      protMin = w * (veryElderly ? 1.5 : 1.2);
      protMax = w * (veryElderly ? 1.8 : 1.5);
      sarcoRisk =
        eActivity === 'sedentary' ? 'Alto'
        : eActivity === 'light' ? 'Moderado'
        : 'Bajo';
    }
    const twMin = hM ? 18.5 * hM * hM : null;
    const twMax = hM ? 24.9 * hM * hM : null;
    return { imc, imcLabel: imcLabel(imc), tmb, get, protMin, protMax, sarcoRisk, twMin, twMax };
  }, [eWeight, eHeight, eAge, eSex, eActivity]);

  // ── Athlete computed ───────────────────────────────────────────────────────────
  const aComp = useMemo(() => {
    const w = parseNum(aWeight), h = parseNum(aHeight), age = parseNum(aAge);
    const sex = SEX_OPTIONS.find((s) => s.key === aSex);
    const sport = SPORT_TYPES.find((s) => s.key === aSport);
    const hours = TRAINING_HOURS.find((h) => h.key === aHours);
    let tmb = null, baseGet = null, totalKcal = null, protMin = null, protMax = null;
    if (w && h && age) {
      tmb = calcTmb(w, h, age, sex.bmrOffset);
      baseGet = tmb * 1.725; // athletes usually high activity baseline
      totalKcal = baseGet + hours.extraKcal;
      protMin = w * sport.proteinMin;
      protMax = w * sport.proteinMax;
    }
    return { tmb, baseGet, totalKcal, protMin, protMax, sport, hours };
  }, [aWeight, aHeight, aAge, aSex, aSport, aHours]);

  // ── Burned computed ────────────────────────────────────────────────────────────
  const burnComp = useMemo(() => {
    const w = parseNum(burnWeight);
    const tbsa = parseNum(burnTBSA);
    const severity = TBSA_SEVERITY.find((s) => s.key === burnSeverity);
    if (!w || !tbsa) return { curreri: null, parkland: null, protMin: null, protMax: null, severity };
    // Curreri formula: 25 kcal/kg + 40 kcal × %TBSA
    const curreri = 25 * w + 40 * tbsa;
    // Parkland formula (first 24h fluid resuscitation): 4 mL × kg × %TBSA
    const parkland = 4 * w * tbsa;
    const protMin = w * severity.protMin;
    const protMax = w * severity.protMax;
    // Vitamin C high-dose: 66 mg/kg/day
    const vitaminC = Math.round(66 * w);
    return { curreri, parkland, protMin, protMax, severity, vitaminC };
  }, [burnWeight, burnTBSA, burnSeverity]);

  // ── Renal computed ─────────────────────────────────────────────────────────────
  const renalComp = useMemo(() => {
    const w = parseNum(renalWeight);
    const h = parseNum(renalHeight);
    const age = parseNum(renalAge);
    const hM = h ? h / 100 : null;
    const sex = SEX_OPTIONS.find((s) => s.key === renalSex);
    const dialysis = DIALYSIS_TYPES.find((d) => d.key === renalDialysis);
    const imc = calcImc(w, hM);
    let tmb = null, get = null, protMin = null, protMax = null;
    if (w && h && age) {
      tmb = calcTmb(w, h, age, sex.bmrOffset);
      get = tmb * 1.3; // ERC patients generally sedentary-light activity
      protMin = w * dialysis.protMin;
      protMax = w * dialysis.protMax;
    }
    return { imc, imcLabel: imcLabel(imc), tmb, get, protMin, protMax, dialysis };
  }, [renalWeight, renalHeight, renalAge, renalSex, renalDialysis]);

  const cardStyle = [styles.card, { backgroundColor: tc.white, borderColor: tc.border, borderWidth: isDark ? 1 : 0 }];

  if (user?.userType !== 'nutritionist') {
    return (
      <SafeAreaView style={[styles.root, { backgroundColor: tc.background }]}>
        <EmptyState
          icon="construct-outline"
          title="Solo para nutricionistas"
          description="Este módulo está disponible únicamente para cuentas profesionales."
          ctaLabel="Volver al inicio"
          onCta={() => navigation.navigate('Dashboard')}
        />
      </SafeAreaView>
    );
  }

  const activeTool_ = activeTool ? TOOLS.find((t) => t.key === activeTool) : null;

  // Show grid when no tool selected
  if (!activeTool) {
    return (
      <SafeAreaView style={[styles.root, { backgroundColor: tc.background }]}>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <LinearGradient
            colors={colors.gradients.purple}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.header}
          >
            <View style={styles.headerIcon}>
              <Ionicons name="calculator-outline" size={24} color="#fff" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.headerTitle}>Herramientas clínicas</Text>
              <Text style={styles.headerSubtitle}>Calculadoras nutricionales por patología</Text>
            </View>
          </LinearGradient>
          <View style={styles.toolGridWrap}>
            {TOOLS.map((tool) => (
              <AP
                key={tool.key}
                style={[styles.toolGridCard, { borderColor: tc.border, backgroundColor: tc.white }]}
                focusBorderColor={fbc}
                onPress={() => setActiveTool(tool.key)}
                accessibilityLabel={`Herramienta: ${tool.label}`}
              >
                <LinearGradient colors={tool.gradient} style={styles.toolGridIcon} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
                  <Ionicons name={tool.icon} size={22} color="#fff" />
                </LinearGradient>
                <Text style={[styles.toolGridLabel, { color: tc.dark }]}>{tool.label}</Text>
                <Text style={[styles.toolGridSub, { color: tc.gray }]}>{tool.subtitle}</Text>
              </AP>
            ))}
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: tc.background }]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* Header */}
        <LinearGradient
          colors={activeTool_.gradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.header}
        >
          <AP style={styles.backBtn} onPress={() => setActiveTool(null)} focusBorderColor="rgba(255,255,255,0.6)" accessibilityLabel="Volver a herramientas">
            <Ionicons name="arrow-back" size={18} color="#fff" />
          </AP>
          <View style={styles.headerIcon}>
            <Ionicons name={activeTool_.icon} size={24} color="#fff" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitle}>{activeTool_.label}</Text>
            <Text style={styles.headerSubtitle}>{activeTool_.subtitle}</Text>
          </View>
        </LinearGradient>

        <View style={styles.contentWrap}>

          {/* ── TOOL: GENERAL ──────────────────────────────────────────────────── */}
          {activeTool === 'general' ? (
            <>
              <AppCard style={cardStyle}>
                <Text style={[styles.sectionTitle, { color: tc.dark }]}>Datos antropométricos</Text>
                <FieldRow>
                  <NumInput placeholder="Peso (kg)" value={gWeight} onChange={setGWeight} half themeColors={tc} />
                  <NumInput placeholder="Talla (cm)" value={gHeight} onChange={setGHeight} half themeColors={tc} />
                </FieldRow>
                <NumInput placeholder="Edad (años)" value={gAge} onChange={setGAge} themeColors={tc} />
                <Label text="Sexo biológico (fórmula Mifflin-St Jeor)" themeColors={tc} />
                <OptionChips options={SEX_OPTIONS} activeKey={gSex} onSelect={setGSex} themeColors={tc} fbc={fbc} />
                <Label text="Nivel de actividad física" themeColors={tc} />
                <OptionRows options={ACTIVITY_OPTIONS} activeKey={gActivity} onSelect={setGActivity} themeColors={tc} fbc={fbc} showFactor />
                <Label text="Objetivo nutricional" themeColors={tc} />
                <OptionRows options={GOAL_OPTIONS} activeKey={gGoal} onSelect={setGGoal} themeColors={tc} fbc={fbc} />
                <PrimaryButton label="Limpiar" onPress={() => { setGWeight(''); setGHeight(''); setGAge(''); setGSex('female'); setGActivity('sedentary'); setGGoal('maintain'); }} gradient={tc.gradients.indigo} icon={<Ionicons name="refresh-outline" size={16} color="#fff" />} style={{ marginTop: 6 }} />
              </AppCard>

              <AppCard style={cardStyle}>
                <Text style={[styles.sectionTitle, { color: tc.dark }]}>Resultados</Text>
                <RBox label="Tasa Metabólica Basal (TMB)" value={gComp.tmb ? fmtKcal(gComp.tmb) : 'Completá los datos'} themeColors={tc} />
                <RBox label="Gasto Energético Total (GET/TDEE)" value={gComp.get ? fmtKcal(gComp.get) : 'Completá los datos'} themeColors={tc} color={tc.dark} />
                <RBox label="IMC + clasificación" value={gComp.imc ? gComp.imc.toFixed(1) : 'Completá peso y talla'} sub={gComp.imcLabel} themeColors={tc} />
                <RBox
                  label="Rango de peso objetivo (IMC 18.5–24.9)"
                  value={gComp.twMin ? `${fmtKg(gComp.twMin)} – ${fmtKg(gComp.twMax)}` : 'Completá peso y talla'}
                  themeColors={tc}
                  color={tc.dark}
                />
                {gComp.macros ? (
                  <View style={[styles.rBox, { borderColor: tc.border, backgroundColor: tc.background }]}>
                    <Text style={[styles.rLabel, { color: tc.gray }]}>Macros recomendados — {GOAL_OPTIONS.find(g => g.key === gGoal)?.label}</Text>
                    <Text style={[styles.rValue, { color: tc.primary }]}>{fmtKcal(gComp.targetKcal)}</Text>
                    <View style={styles.macroList}>
                      {[
                        ['Proteínas', gComp.macros.protG, gComp.macros.protPct],
                        ['Grasas', gComp.macros.fatG, gComp.macros.fatPct],
                        ['Carbohidratos', gComp.macros.choG, gComp.macros.choPct],
                      ].map(([label, g, pct]) => (
                        <View key={label} style={styles.macroRow}>
                          <Text style={[styles.macroLabel, { color: tc.darkMid }]}>{label}</Text>
                          <Text style={[styles.macroValue, { color: tc.dark }]}>{fmtMacro(g, pct)}</Text>
                        </View>
                      ))}
                    </View>
                  </View>
                ) : (
                  <RBox label="Macros" value="Completá todos los datos" themeColors={tc} color={tc.dark} />
                )}
                {gComp.get ? <Note text="Cálculos orientativos. Ajustar por contexto clínico, evolución y adherencia." themeColors={tc} /> : null}
              </AppCard>
            </>
          ) : null}

          {/* ── TOOL: EMBARAZADA ───────────────────────────────────────────────── */}
          {activeTool === 'pregnant' ? (
            <>
              <AppCard style={cardStyle}>
                <Text style={[styles.sectionTitle, { color: tc.dark }]}>Método de cálculo</Text>
                <OptionRows options={PREGNANT_METHOD_OPTIONS} activeKey={pMethod} onSelect={setPMethod} themeColors={tc} fbc="#EC4899" />

                <Text style={[styles.sectionTitle, { color: tc.dark, marginTop: 12 }]}>
                  {pMethod === 'pregestacional' ? 'Datos pre-gestacionales' : 'Datos actuales'}
                </Text>
                <FieldRow>
                  <NumInput
                    placeholder={pMethod === 'pregestacional' ? 'Peso pre-gestacional (kg)' : 'Peso actual (kg)'}
                    value={pWeight} onChange={setPWeight} half themeColors={tc}
                  />
                  <NumInput placeholder="Talla (cm)" value={pHeight} onChange={setPHeight} half themeColors={tc} />
                </FieldRow>
                {pMethod === 'pregestacional' && (
                  <NumInput placeholder="Edad (años)" value={pAge} onChange={setPAge} themeColors={tc} />
                )}
                <Label text="Trimestre actual" themeColors={tc} />
                {TRIMESTER_OPTIONS.map((t) => {
                  const active = pTrimester === t.key;
                  return (
                    <AP
                      key={t.key}
                      style={[styles.optionRow, { borderColor: active ? '#EC4899' : tc.border, backgroundColor: active ? '#FDF2F8' : tc.background }]}
                      focusBorderColor={fbc}
                      onPress={() => setPTrimester(t.key)}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.optionLabel, { color: active ? '#BE185D' : tc.dark }]}>{t.label}</Text>
                        <Text style={[styles.optionHelper, { color: tc.gray }]}>{t.note}</Text>
                      </View>
                      {active ? <Ionicons name="checkmark-circle" size={18} color="#EC4899" /> : null}
                    </AP>
                  );
                })}
                <PrimaryButton label="Limpiar" onPress={() => { setPWeight(''); setPHeight(''); setPAge(''); setPTrimester('first'); setPMethod('pregestacional'); }} gradient={['#EC4899', '#BE185D']} icon={<Ionicons name="refresh-outline" size={16} color="#fff" />} style={{ marginTop: 6 }} />
              </AppCard>

              <AppCard style={cardStyle}>
                <Text style={[styles.sectionTitle, { color: tc.dark }]}>Resultados</Text>
                <RBox
                  label={pMethod === 'pregestacional' ? 'IMC pre-gestacional' : 'IMC actual'}
                  value={pComp.imc ? pComp.imc.toFixed(1) : 'Completá peso y talla'}
                  sub={pComp.imcLabel}
                  themeColors={tc}
                  color="#EC4899"
                />
                {pMethod === 'actual' && pComp.sadFactor ? (
                  <RBox
                    label="Factor calórico SAD/ALAD"
                    value={pComp.sadFactor.rangeText}
                    sub={pComp.sadFactor.label}
                    themeColors={tc}
                    color="#BE185D"
                  />
                ) : null}
                <RBox
                  label="Necesidades calóricas totales"
                  value={pComp.totalKcal ? fmtKcal(pComp.totalKcal) : 'Completá todos los datos'}
                  sub={pComp.trimester.extraKcal > 0
                    ? `Base ${Math.round(pComp.maintenanceKcal || 0)} + ${pComp.trimester.extraKcal} kcal extra`
                    : 'Sin extra calórico en 1er trimestre'}
                  themeColors={tc}
                  color="#BE185D"
                />
                <RBox
                  label="Proteínas recomendadas"
                  value={pComp.proteinG ? `${Math.round(pComp.proteinG)} g/día` : 'Completá todos los datos'}
                  sub={pMethod === 'pregestacional' ? 'RDA base + 25 g/día gestacional (IOM)' : '1,1 g/kg peso actual (SAD/ALAD)'}
                  themeColors={tc}
                  color={tc.dark}
                />
                {pMethod === 'pregestacional' ? (
                  pComp.gCat ? (
                    <View style={[styles.rBox, { borderColor: tc.border, backgroundColor: tc.background }]}>
                      <Text style={[styles.rLabel, { color: tc.gray }]}>Aumento de peso gestacional recomendado (IOM 2009)</Text>
                      <Text style={[styles.rValue, { color: '#EC4899' }]}>{pComp.gCat.label}</Text>
                      <Text style={[styles.rSub, { color: tc.darkMid }]}>Total embarazo: {pComp.gCat.totalMin}–{pComp.gCat.totalMax} kg</Text>
                      <Text style={[styles.rSub, { color: tc.darkMid }]}>Ritmo semanal: {pComp.gCat.weeklyRange}</Text>
                    </View>
                  ) : (
                    <RBox label="Aumento de peso gestacional" value="Completá peso y talla" themeColors={tc} color={tc.dark} />
                  )
                ) : null}
                <Note
                  text={pMethod === 'pregestacional'
                    ? 'Fórmula Mifflin-St Jeor con actividad ligera como baseline. Recomendaciones IOM 2009. Siempre individualizar con seguimiento obstétrico.'
                    : 'Fórmula SAD/ALAD. Kcal/kg según categoría de IMC actual. Proteínas 1,1 g/kg/día. Siempre individualizar con seguimiento obstétrico.'}
                  themeColors={tc}
                />
              </AppCard>
            </>
          ) : null}

          {/* ── TOOL: ADULTO MAYOR ─────────────────────────────────────────────── */}
          {activeTool === 'elderly' ? (
            <>
              <AppCard style={cardStyle}>
                <Text style={[styles.sectionTitle, { color: tc.dark }]}>Datos del paciente (65+)</Text>
                <FieldRow>
                  <NumInput placeholder="Peso (kg)" value={eWeight} onChange={setEWeight} half themeColors={tc} />
                  <NumInput placeholder="Talla (cm)" value={eHeight} onChange={setEHeight} half themeColors={tc} />
                </FieldRow>
                <NumInput placeholder="Edad (años, mín. 65)" value={eAge} onChange={setEAge} themeColors={tc} />
                <Label text="Sexo biológico" themeColors={tc} />
                <OptionChips options={SEX_OPTIONS} activeKey={eSex} onSelect={setESex} themeColors={tc} fbc={fbc} />
                <Label text="Nivel de actividad física" themeColors={tc} />
                <OptionRows options={ACTIVITY_OPTIONS} activeKey={eActivity} onSelect={setEActivity} themeColors={tc} fbc={fbc} showFactor />
                <PrimaryButton label="Limpiar" onPress={() => { setEWeight(''); setEHeight(''); setEAge(''); setESex('female'); setEActivity('sedentary'); }} gradient={tc.gradients.teal} icon={<Ionicons name="refresh-outline" size={16} color="#fff" />} style={{ marginTop: 6 }} />
              </AppCard>

              <AppCard style={cardStyle}>
                <Text style={[styles.sectionTitle, { color: tc.dark }]}>Resultados</Text>
                <RBox label="Tasa Metabólica Basal (TMB)" value={eComp.tmb ? fmtKcal(eComp.tmb) : 'Completá los datos'} themeColors={tc} />
                <RBox label="Gasto Energético Total (GET)" value={eComp.get ? fmtKcal(eComp.get) : 'Completá los datos'} themeColors={tc} color={tc.dark} />
                <RBox
                  label="IMC + clasificación"
                  value={eComp.imc ? eComp.imc.toFixed(1) : 'Completá peso y talla'}
                  sub={eComp.imcLabel}
                  themeColors={tc}
                />
                <RBox
                  label="Rango de peso objetivo"
                  value={eComp.twMin ? `${fmtKg(eComp.twMin)} – ${fmtKg(eComp.twMax)}` : 'Completá peso y talla'}
                  themeColors={tc}
                  color={tc.dark}
                />
                {eComp.protMin ? (
                  <View style={[styles.rBox, { borderColor: tc.border, backgroundColor: tc.background }]}>
                    <Text style={[styles.rLabel, { color: tc.gray }]}>Proteínas recomendadas</Text>
                    <Text style={[styles.rValue, { color: tc.primary }]}>{Math.round(eComp.protMin)}–{Math.round(eComp.protMax)} g/día</Text>
                    <Text style={[styles.rSub, { color: tc.darkMid }]}>
                      {parseNum(eAge) >= 80 ? '1,5–1,8 g/kg (≥80 años)' : '1,2–1,5 g/kg (65–79 años)'}
                    </Text>
                    <Text style={[styles.rSub, { color: tc.darkMid }]}>Recomendación PROT-AGE / ESPEN 2018</Text>
                  </View>
                ) : (
                  <RBox label="Proteínas recomendadas" value="Completá los datos" themeColors={tc} color={tc.dark} />
                )}
                {eComp.sarcoRisk ? (
                  <View style={[styles.rBox, { borderColor: eComp.sarcoRisk === 'Alto' ? '#FCA5A5' : tc.border, backgroundColor: eComp.sarcoRisk === 'Alto' ? '#FFF1F2' : tc.background }]}>
                    <Text style={[styles.rLabel, { color: tc.gray }]}>Riesgo de sarcopenia (estimado por actividad)</Text>
                    <Text style={[styles.rValue, { color: eComp.sarcoRisk === 'Alto' ? '#DC2626' : eComp.sarcoRisk === 'Moderado' ? '#D97706' : '#16A34A' }]}>
                      {eComp.sarcoRisk}
                    </Text>
                    {eComp.sarcoRisk !== 'Bajo' ? (
                      <Text style={[styles.rSub, { color: tc.darkMid }]}>Considerar ejercicio de resistencia y seguimiento de masa muscular</Text>
                    ) : null}
                  </View>
                ) : null}
                <Note text="Fórmula Mifflin-St Jeor. Precisión disminuye con la edad — considerar medición de composición corporal. Vitamina D y calcio: evaluar suplementación." themeColors={tc} />
              </AppCard>
            </>
          ) : null}

          {/* ── TOOL: DEPORTISTA ───────────────────────────────────────────────── */}
          {activeTool === 'athlete' ? (
            <>
              <AppCard style={cardStyle}>
                <Text style={[styles.sectionTitle, { color: tc.dark }]}>Datos del deportista</Text>
                <FieldRow>
                  <NumInput placeholder="Peso (kg)" value={aWeight} onChange={setAWeight} half themeColors={tc} />
                  <NumInput placeholder="Talla (cm)" value={aHeight} onChange={setAHeight} half themeColors={tc} />
                </FieldRow>
                <NumInput placeholder="Edad (años)" value={aAge} onChange={setAAge} themeColors={tc} />
                <Label text="Sexo biológico" themeColors={tc} />
                <OptionChips options={SEX_OPTIONS} activeKey={aSex} onSelect={setASex} themeColors={tc} fbc={fbc} />
                <Label text="Tipo de deporte" themeColors={tc} />
                <OptionRows options={SPORT_TYPES} activeKey={aSport} onSelect={setASport} themeColors={tc} fbc={fbc} />
                <Label text="Volumen de entrenamiento diario" themeColors={tc} />
                {TRAINING_HOURS.map((h) => {
                  const active = aHours === h.key;
                  return (
                    <AP
                      key={h.key}
                      style={[styles.optionRow, { borderColor: active ? colors.gradients.blue[0] : tc.border, backgroundColor: active ? tc.primaryLight : tc.background }]}
                      focusBorderColor={fbc}
                      onPress={() => setAHours(h.key)}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.optionLabel, { color: active ? tc.primary : tc.dark }]}>{h.label}</Text>
                        <Text style={[styles.optionHelper, { color: tc.gray }]}>CHO: {h.choRange} · Extra: +{h.extraKcal} kcal · Hidratación: {h.hydration}</Text>
                      </View>
                      {active ? <Ionicons name="checkmark-circle" size={18} color={tc.primary} /> : null}
                    </AP>
                  );
                })}
                <PrimaryButton label="Limpiar" onPress={() => { setAWeight(''); setAHeight(''); setAAge(''); setASex('male'); setASport('endurance'); setAHours('one_two'); }} gradient={tc.gradients.blue} icon={<Ionicons name="refresh-outline" size={16} color="#fff" />} style={{ marginTop: 6 }} />
              </AppCard>

              <AppCard style={cardStyle}>
                <Text style={[styles.sectionTitle, { color: tc.dark }]}>Resultados</Text>
                <RBox label="Tasa Metabólica Basal (TMB)" value={aComp.tmb ? fmtKcal(aComp.tmb) : 'Completá los datos'} themeColors={tc} />
                <RBox
                  label="Gasto energético total estimado (con entrenamiento)"
                  value={aComp.totalKcal ? fmtKcal(aComp.totalKcal) : 'Completá los datos'}
                  sub={aComp.totalKcal ? `Base deportista ${Math.round(aComp.baseGet || 0)} + ${TRAINING_HOURS.find(h => h.key === aHours)?.extraKcal || 0} kcal entrenamiento` : null}
                  themeColors={tc}
                  color={tc.dark}
                />
                {aComp.protMin ? (
                  <View style={[styles.rBox, { borderColor: tc.border, backgroundColor: tc.background }]}>
                    <Text style={[styles.rLabel, { color: tc.gray }]}>Proteínas — {aComp.sport.label}</Text>
                    <Text style={[styles.rValue, { color: tc.primary }]}>{Math.round(aComp.protMin)}–{Math.round(aComp.protMax)} g/día</Text>
                    <Text style={[styles.rSub, { color: tc.darkMid }]}>{aComp.sport.proteinMin}–{aComp.sport.proteinMax} g/kg · {aComp.sport.choNote}</Text>
                  </View>
                ) : (
                  <RBox label="Proteínas" value="Completá los datos" themeColors={tc} color={tc.dark} />
                )}
                <View style={[styles.rBox, { borderColor: tc.border, backgroundColor: tc.background }]}>
                  <Text style={[styles.rLabel, { color: tc.gray }]}>Hidratos de carbono recomendados</Text>
                  <Text style={[styles.rValue, { color: tc.primary }]}>{TRAINING_HOURS.find(h => h.key === aHours)?.choRange ?? '–'}</Text>
                  {parseNum(aWeight) ? (
                    <Text style={[styles.rSub, { color: tc.darkMid }]}>
                      {(() => {
                        const h = TRAINING_HOURS.find(h => h.key === aHours);
                        const w = parseNum(aWeight);
                        if (!h || !w) return null;
                        const [lo, hi] = h.choRange.split('–').map((v) => parseFloat(v));
                        return `≈ ${Math.round(lo * w)}–${Math.round(hi * w)} g/día para ${fmtKg(w)}`;
                      })()}
                    </Text>
                  ) : null}
                </View>
                <RBox
                  label="Hidratación extra durante entrenamiento"
                  value={TRAINING_HOURS.find(h => h.key === aHours)?.hydration ?? '–'}
                  sub="Adicional al consumo base de 2–3 L/día"
                  themeColors={tc}
                  color={tc.dark}
                />
                <Note text="Referencia ISSN/ACSM. El GET deportivo varía por composición corporal, eficiencia mecánica y condiciones ambientales. Monitorear con bioimpedancia y rendimiento." themeColors={tc} />
              </AppCard>
            </>
          ) : null}

          {/* ── TOOL: QUEMADO ───────────────────────────────────────────────── */}
          {activeTool === 'burned' ? (
            <>
              <AppCard style={cardStyle}>
                <Text style={[styles.sectionTitle, { color: tc.dark }]}>Datos del paciente quemado</Text>
                <FieldRow>
                  <NumInput placeholder="Peso actual (kg)" value={burnWeight} onChange={setBurnWeight} half themeColors={tc} />
                  <NumInput placeholder="% SCQ quemada" value={burnTBSA} onChange={setBurnTBSA} half themeColors={tc} />
                </FieldRow>
                <NumInput placeholder="Edad (años)" value={burnAge} onChange={setBurnAge} themeColors={tc} />
                <Label text="Severidad de la quemadura" themeColors={tc} />
                <OptionRows options={TBSA_SEVERITY} activeKey={burnSeverity} onSelect={setBurnSeverity} themeColors={tc} fbc={fbc} />
                <PrimaryButton label="Limpiar" onPress={() => { setBurnWeight(''); setBurnTBSA(''); setBurnAge(''); setBurnSeverity('mild'); }} gradient={['#F97316', '#DC2626']} icon={<Ionicons name="refresh-outline" size={16} color="#fff" />} style={{ marginTop: 6 }} />
              </AppCard>

              <AppCard style={cardStyle}>
                <Text style={[styles.sectionTitle, { color: tc.dark }]}>Resultados</Text>
                <RBox
                  label="Requerimiento calórico — Fórmula de Curreri"
                  value={burnComp.curreri ? fmtKcal(burnComp.curreri) : 'Completá peso y % SCQ'}
                  sub={burnComp.curreri ? `25 kcal × ${burnWeight} kg + 40 kcal × ${burnTBSA}% SCQ` : null}
                  themeColors={tc}
                  color="#F97316"
                />
                <RBox
                  label="Líquidos 1ras 24h — Fórmula de Parkland"
                  value={burnComp.parkland ? `${Math.round(burnComp.parkland)} mL` : 'Completá peso y % SCQ'}
                  sub={burnComp.parkland ? `Dar 50% en las primeras 8h post-quemadura, 50% restante en 16h` : null}
                  themeColors={tc}
                  color="#DC2626"
                />
                {burnComp.protMin ? (
                  <View style={[styles.rBox, { borderColor: tc.border, backgroundColor: tc.background }]}>
                    <Text style={[styles.rLabel, { color: tc.gray }]}>Proteínas — {burnComp.severity?.label}</Text>
                    <Text style={[styles.rValue, { color: tc.primary }]}>{Math.round(burnComp.protMin)}–{Math.round(burnComp.protMax)} g/día</Text>
                    <Text style={[styles.rSub, { color: tc.darkMid }]}>{burnComp.severity?.protMin}–{burnComp.severity?.protMax} g/kg · {burnComp.severity?.note}</Text>
                  </View>
                ) : (
                  <RBox label="Proteínas" value="Completá los datos" themeColors={tc} color={tc.dark} />
                )}
                <RBox
                  label="Vitamina C (antioxidante / cicatrización)"
                  value={burnComp.vitaminC ? `${burnComp.vitaminC} mg/día` : 'Completá el peso'}
                  sub="66 mg/kg/día — dosis alta en fase aguda"
                  themeColors={tc}
                  color={tc.dark}
                />
                <Note text="Curreri puede sobreestimar en quemaduras >40% SCQ — ajustar con calorimetría indirecta si disponible. Parkland es para resucitación aguda, no para dieta crónica. Suplementar Zinc y vitaminas A, C, E." themeColors={tc} />
              </AppCard>
            </>
          ) : null}

          {/* ── TOOL: RENAL / DIÁLISIS ─────────────────────────────────────── */}
          {activeTool === 'renal' ? (
            <>
              <AppCard style={cardStyle}>
                <Text style={[styles.sectionTitle, { color: tc.dark }]}>Datos del paciente renal</Text>
                <FieldRow>
                  <NumInput placeholder="Peso seco (kg)" value={renalWeight} onChange={setRenalWeight} half themeColors={tc} />
                  <NumInput placeholder="Talla (cm)" value={renalHeight} onChange={setRenalHeight} half themeColors={tc} />
                </FieldRow>
                <NumInput placeholder="Edad (años)" value={renalAge} onChange={setRenalAge} themeColors={tc} />
                <Label text="Sexo biológico" themeColors={tc} />
                <OptionChips options={SEX_OPTIONS} activeKey={renalSex} onSelect={setRenalSex} themeColors={tc} fbc={fbc} />
                <Label text="Tipo de tratamiento renal" themeColors={tc} />
                <OptionRows options={DIALYSIS_TYPES} activeKey={renalDialysis} onSelect={setRenalDialysis} themeColors={tc} fbc={fbc} />
                <PrimaryButton label="Limpiar" onPress={() => { setRenalWeight(''); setRenalHeight(''); setRenalAge(''); setRenalSex('female'); setRenalDialysis('none'); }} gradient={['#0EA5E9', '#0369A1']} icon={<Ionicons name="refresh-outline" size={16} color="#fff" />} style={{ marginTop: 6 }} />
              </AppCard>

              <AppCard style={cardStyle}>
                <Text style={[styles.sectionTitle, { color: tc.dark }]}>Resultados</Text>
                <RBox label="Gasto Energético Total estimado" value={renalComp.get ? fmtKcal(renalComp.get) : 'Completá los datos'} sub="Mifflin-St Jeor × 1,3 (actividad sedentaria-ligera)" themeColors={tc} color="#0EA5E9" />
                <RBox label="IMC + clasificación" value={renalComp.imc ? renalComp.imc.toFixed(1) : 'Completá peso y talla'} sub={renalComp.imcLabel} themeColors={tc} />
                {renalComp.protMin ? (
                  <View style={[styles.rBox, { borderColor: tc.border, backgroundColor: tc.background }]}>
                    <Text style={[styles.rLabel, { color: tc.gray }]}>Proteínas — {renalComp.dialysis?.label}</Text>
                    <Text style={[styles.rValue, { color: '#0EA5E9' }]}>{Math.round(renalComp.protMin)}–{Math.round(renalComp.protMax)} g/día</Text>
                    <Text style={[styles.rSub, { color: tc.darkMid }]}>{renalComp.dialysis?.protMin}–{renalComp.dialysis?.protMax} g/kg · {renalComp.dialysis?.note}</Text>
                  </View>
                ) : (
                  <RBox label="Proteínas" value="Completá los datos" themeColors={tc} color={tc.dark} />
                )}
                <View style={[styles.rBox, { borderColor: tc.border, backgroundColor: tc.background }]}>
                  <Text style={[styles.rLabel, { color: tc.gray }]}>Restricciones de electrolitos y minerales</Text>
                  <View style={styles.macroList}>
                    {[
                      ['Fósforo', renalDialysis === 'none' ? '<800 mg/día' : '<1000 mg/día'],
                      ['Potasio', renalDialysis === 'none' ? '<2000 mg/día' : '<2500 mg/día'],
                      ['Sodio', '<2000 mg/día'],
                      ['Líquidos', renalDialysis === 'hemodialysis' ? '500–700 mL + diuresis residual' : renalDialysis === 'peritoneal' ? 'Según balance peritoneal' : 'Según diuresis (generalmente libre)'],
                    ].map(([label, val]) => (
                      <View key={label} style={styles.macroRow}>
                        <Text style={[styles.macroLabel, { color: tc.darkMid }]}>{label}</Text>
                        <Text style={[styles.macroValue, { color: tc.dark }]}>{val}</Text>
                      </View>
                    ))}
                  </View>
                </View>
                <Note text="Usar peso seco o ajustado. En pacientes obesos con ERC usar peso ajustado = peso ideal + 0,25 × (peso real − peso ideal). Monitorear potasio, fósforo y PTH regularmente." themeColors={tc} />
              </AppCard>
            </>
          ) : null}

        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  webCursor: Platform.OS === 'web' ? { cursor: 'pointer' } : {},
  hover: { opacity: 0.96 },
  focus: { borderWidth: 2 },
  pressed: { opacity: 0.9, transform: [{ scale: 0.985 }] },

  root: { flex: 1 },
  scroll: { paddingBottom: 32 },

  header: { paddingTop: 24, paddingBottom: 28, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', gap: 14 },
  headerIcon: { width: 54, height: 54, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 22, fontWeight: '900', color: '#fff' },
  headerSubtitle: { fontSize: 13, color: 'rgba(255,255,255,0.88)', marginTop: 2 },

  // Tool selector
  toolSelectorScroll: { marginTop: -14, marginBottom: 4 },
  toolSelectorContent: { gap: 10, paddingHorizontal: 16, paddingVertical: 14 },
  toolTab: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    borderWidth: 1.5, borderRadius: radius.xl,
    paddingVertical: 10, paddingHorizontal: 14,
  },
  toolTabActive: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 6, elevation: 3 },
  toolTabIcon: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  toolTabLabel: { fontSize: 13, fontWeight: '800' },
  toolTabSub: { fontSize: 11, marginTop: 1 },

  // Content
  contentWrap: { paddingHorizontal: 16, paddingTop: 4, gap: 12 },
  card: { borderRadius: radius.xl, padding: 14 },
  sectionTitle: { fontSize: 15, fontWeight: '800', marginBottom: 10 },

  // Inputs
  row: { flexDirection: 'row', gap: 10 },
  input: { borderWidth: 1.5, borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 10, fontSize: 13, marginBottom: 9 },
  half: { flex: 1 },
  label: { fontSize: 12.5, fontWeight: '700', marginTop: 2, marginBottom: 8 },

  // Chips
  chipsWrap: { flexDirection: 'row', gap: 8, marginBottom: 10, flexWrap: 'wrap' },
  chip: { borderWidth: 1.2, borderRadius: radius.full, paddingHorizontal: 14, paddingVertical: 9 },
  chipText: { fontSize: 12, fontWeight: '700' },

  // Option rows
  optionRow: { borderWidth: 1.2, borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 10, marginBottom: 8, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  optionLabel: { fontSize: 13, fontWeight: '800' },
  optionHelper: { fontSize: 12, marginTop: 2 },

  // Result boxes
  rBox: { borderWidth: 1, borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 12, marginBottom: 8 },
  rLabel: { fontSize: 12, fontWeight: '700' },
  rValue: { marginTop: 6, fontSize: 22, fontWeight: '900' },
  rSub: { marginTop: 5, fontSize: 13, fontWeight: '700' },

  // Macros
  macroList: { marginTop: 8, gap: 6 },
  macroRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  macroLabel: { fontSize: 13, fontWeight: '700' },
  macroValue: { fontSize: 13, fontWeight: '800' },

  // Note
  noteBox: { marginTop: 6, borderRadius: radius.md, paddingHorizontal: 10, paddingVertical: 10, flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  noteText: { flex: 1, fontSize: 12.5, lineHeight: 18 },

  // Tool grid
  toolGridWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, padding: 16 },
  toolGridCard: { borderWidth: 1, borderRadius: radius.xl, padding: 16, alignItems: 'center', gap: 8, width: '46%', flexGrow: 1 },
  toolGridIcon: { width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  toolGridLabel: { fontSize: 14, fontWeight: '900', textAlign: 'center' },
  toolGridSub: { fontSize: 11.5, textAlign: 'center', lineHeight: 16 },

  // Back button in header
  backBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.2)' },
});

export default function NutritionistToolsScreen(props) {
  return (
    <SubscriptionGate moduleKey="tools">
      <NutritionistToolsScreenInner {...props} />
    </SubscriptionGate>
  );
}
