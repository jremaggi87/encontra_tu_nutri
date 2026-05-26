// HelpScreen.js — Preguntas frecuentes para pacientes y nutricionistas
import { useState } from 'react';
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getThemeColors, radius, spacing } from '../theme';
import { useAppTheme } from '../components/theme/AppThemeProvider';

// ── FAQ data ──────────────────────────────────────────────────────────────────

const PATIENT_FAQ = [
  {
    q: '¿Cómo registro mi peso?',
    a: 'Desde "Mis Registros" podés acceder al seguimiento de peso. Tocá "Registrar" para ingresar tu peso del día, y opcionalmente agregar una nota. Tu historial y gráfico de evolución se actualizan automáticamente.',
    route: 'FoodLog',
    routeLabel: 'Ir a Mis Registros',
  },
  {
    q: '¿Cómo registro lo que comí?',
    a: 'En "Mis Registros" podés buscar alimentos por nombre (en español o inglés) y agregar porciones a tu registro diario. También podés marcar favoritos para encontrarlos más rápido.',
    route: 'FoodLog',
    routeLabel: 'Ir a Mis Registros',
  },
  {
    q: '¿Cómo registro mi actividad física?',
    a: 'En "Mis Registros" encontrás la sección de actividad física donde podés ingresar el tipo de ejercicio, duración y notas.',
    route: 'FoodLog',
    routeLabel: 'Ir a Mis Registros',
  },
  {
    q: '¿Cómo saco un turno con un nutricionista?',
    a: 'Usá "Encontrar a mi nutri" para explorar nutricionistas disponibles según tu ubicación y obra social. Una vez que elegís uno, podés solicitar un turno desde su perfil.',
    route: 'FindMyNutri',
    routeLabel: 'Buscar nutricionistas',
  },
  {
    q: '¿Cómo veo mis turnos?',
    a: 'En "Mis Turnos" (accesible desde el menú) podés ver tus próximas consultas, reprogramar o cancelar si es necesario.',
    route: 'Appointments',
    routeLabel: 'Ver mis turnos',
  },
  {
    q: '¿Cómo cargo mis análisis clínicos?',
    a: 'En "Análisis Clínicos" podés registrar los valores de tus estudios de laboratorio. Los rangos de referencia se ajustan automáticamente según tu sexo y edad.',
    route: 'LabResults',
    routeLabel: 'Ir a Análisis Clínicos',
  },
  {
    q: '¿Cómo veo mi plan de comidas?',
    a: 'Tu nutricionista puede asignarte un plan de alimentación. Lo encontrás en "Planes y Recetas", donde también podés ver recetas recomendadas.',
    route: 'PatientPlansRecipes',
    routeLabel: 'Ver Planes y Recetas',
  },
  {
    q: '¿Cómo configuro mis recordatorios?',
    a: 'En "Recordatorios" podés programar alertas para tomar agua, registrar tus comidas o pesar te. Podés elegir hora, frecuencia y mensaje personalizado.',
    route: 'Reminders',
    routeLabel: 'Ir a Recordatorios',
  },
  {
    q: '¿Cómo chateo con mi nutricionista?',
    a: 'Desde "Mis Nutricionistas" podés seleccionar a tu profesional y abrir el chat para enviarle mensajes, consultas o adjuntar archivos.',
    route: 'MyNutritionists',
    routeLabel: 'Ir a Mis Nutricionistas',
  },
  {
    q: '¿Cómo cargo mi dato de embarazo para el seguimiento gestacional?',
    a: 'En tu Perfil → Datos de salud, activá "Estoy embarazada". Luego ingresá la fecha de tu última menstruación (FUM) y tu peso pregestacional. Esos datos habilitan el gráfico de ganancia de peso según las recomendaciones IOM 2009 en el seguimiento de peso.',
    route: 'Profile',
    routeLabel: 'Ir a mi Perfil',
  },
  {
    q: '¿Cómo veo mis estadísticas y progreso?',
    a: 'Las estadísticas de consumo nutricional, peso y actividad física están disponibles desde "Mis Registros" o cuando tu nutricionista abre tu ficha.',
    route: 'FoodLog',
    routeLabel: 'Ir a Mis Registros',
  },
  {
    q: '¿Cómo veo mis logros y nivel?',
    a: 'En "Mis Logros" (accesible desde el Menú o tu Perfil) podés ver tu nivel actual, puntos acumulados, medallas obtenidas y el progreso hacia los próximos logros.',
    route: 'Achievements',
    routeLabel: 'Ver Mis Logros',
  },
  {
    q: '¿Cómo actualizo mi perfil o cambio mi contraseña?',
    a: 'Desde tu Perfil podés editar tu nombre, foto, datos personales, preferencias alimentarias y contraseña. Acordate de guardar los cambios al terminar.',
    route: 'Profile',
    routeLabel: 'Ir a mi Perfil',
  },
];

const NUTRITIONIST_FAQ = [
  {
    q: '¿Cómo veo y gestiono mis pacientes?',
    a: 'En "Mis Pacientes" tenés el listado de todos tus pacientes activos. Desde ahí podés acceder a la historia clínica de cada uno, ver sus registros, cargar análisis y más.',
    route: 'NutritionistPatients',
    routeLabel: 'Ir a Mis Pacientes',
  },
  {
    q: '¿Cómo accedo a la historia clínica de un paciente?',
    a: 'Desde "Mis Pacientes" tocá el nombre del paciente para abrir su workspace completo: registros alimentarios, peso, análisis clínicos, plan de comidas y chat.',
    route: 'NutritionistPatients',
    routeLabel: 'Ir a Mis Pacientes',
  },
  {
    q: '¿Cómo creo un plan de alimentación para un paciente?',
    a: 'Abrí la historia clínica del paciente y seleccioná "Plan de comidas". Podés armar el plan por día y comida, asignar alimentos con porciones y guardarlo.',
    route: 'NutritionistPatients',
    routeLabel: 'Ir a Mis Pacientes',
  },
  {
    q: '¿Cómo gestiono mi disponibilidad horaria?',
    a: 'En tu Perfil → "Gestionar disponibilidad" podés configurar los días y horarios en que aceptás turnos. Esto es lo que ven los pacientes al buscar un turno.',
    route: 'Profile',
    routeLabel: 'Ir a mi Perfil',
  },
  {
    q: '¿Cómo gestiono las invitaciones a pacientes?',
    a: 'Desde "Invitaciones" podés enviar invitaciones a pacientes para que se vinculen con vos en la app. Una vez aceptadas, el paciente aparece en tu lista.',
    route: 'Invitations',
    routeLabel: 'Ir a Invitaciones',
  },
  {
    q: '¿Cómo publico mi consultorio?',
    a: 'En "Consultorios" podés publicar la dirección y datos de tu consultorio para que los pacientes puedan encontrarte en el mapa.',
    route: 'ConsultorioPublish',
    routeLabel: 'Publicar consultorio',
  },
  {
    q: '¿Cómo cargo material educativo para mis pacientes?',
    a: 'Desde "Material educativo" podés subir artículos, videos o PDFs que quedarán disponibles para tus pacientes. Organizalos por categoría para facilitar la búsqueda.',
    route: 'NutritionistEducationMaterials',
    routeLabel: 'Ir a Material educativo',
  },
  {
    q: '¿Cómo chateo con mis pacientes?',
    a: 'Desde la historia clínica de un paciente podés abrir el chat directo. También podés usar plantillas predefinidas para respuestas frecuentes.',
    route: 'NutritionistPatients',
    routeLabel: 'Ir a Mis Pacientes',
  },
  {
    q: '¿Cómo uso las herramientas clínicas?',
    a: 'En "Herramientas" encontrás calculadoras de IMC, GET, peso ideal, distribución de macros y más. Podés usarlas durante la consulta o de forma independiente.',
    route: 'NutritionistTools',
    routeLabel: 'Ir a Herramientas',
  },
  {
    q: '¿Cómo activo o desactivo módulos de la app?',
    a: 'En "Módulos de la app" (dentro del Menú) podés personalizar qué funciones aparecen en tu panel, adaptando la app a tu flujo de trabajo.',
    route: 'NutritionistModules',
    routeLabel: 'Ir a Módulos',
  },
  {
    q: '¿Cómo gestiono mis finanzas y suscripción?',
    a: 'En "Finanzas" podés registrar pagos de consultas y llevar un historial. En "Suscripciones" podés ver o cambiar tu plan de la app.',
    route: 'NutritionistFinance',
    routeLabel: 'Ir a Finanzas',
  },
  {
    q: '¿Cómo actualizo mi perfil profesional?',
    a: 'Desde tu Perfil podés editar tu foto, descripción, especialidad, precio de consulta, obras sociales aceptadas y opciones de atención.',
    route: 'Profile',
    routeLabel: 'Ir a mi Perfil',
  },
];

// ── Components ────────────────────────────────────────────────────────────────

function FaqItem({ item, navigation, themeColors, isDark }) {
  const [open, setOpen] = useState(false);

  return (
    <View style={[s.item, { backgroundColor: themeColors.white, borderColor: open ? themeColors.primary : themeColors.border }]}>
      <Pressable
        onPress={() => setOpen((v) => !v)}
        style={s.itemHeader}
        accessibilityRole="button"
        accessibilityLabel={item.q}
      >
        <Text style={[s.question, { color: themeColors.dark }]}>{item.q}</Text>
        <Ionicons
          name={open ? 'chevron-up' : 'chevron-down'}
          size={18}
          color={themeColors.grayMid}
        />
      </Pressable>

      {open && (
        <View style={s.body}>
          <Text style={[s.answer, { color: themeColors.gray }]}>{item.a}</Text>
          {item.route && navigation && (
            <Pressable
              onPress={() => navigation.navigate(item.route)}
              style={[s.linkBtn, { backgroundColor: themeColors.primaryLight, borderColor: themeColors.primary }]}
              accessibilityRole="button"
            >
              <Ionicons name="arrow-forward-circle-outline" size={15} color={themeColors.primary} />
              <Text style={[s.linkText, { color: themeColors.primary }]}>{item.routeLabel}</Text>
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
}

function Section({ title, icon, items, navigation, themeColors, isDark }) {
  return (
    <View style={s.section}>
      <View style={[s.sectionHeader, { backgroundColor: themeColors.primaryLight }]}>
        <Ionicons name={icon} size={16} color={themeColors.primary} />
        <Text style={[s.sectionTitle, { color: themeColors.primary }]}>{title}</Text>
      </View>
      {items.map((item, i) => (
        <FaqItem key={i} item={item} navigation={navigation} themeColors={themeColors} isDark={isDark} />
      ))}
    </View>
  );
}

// ── Main screen ───────────────────────────────────────────────────────────────

export default function HelpScreen({ user, navigation }) {
  const { resolvedTheme, isDark } = useAppTheme();
  const themeColors = getThemeColors(resolvedTheme);
  const isNutri = user?.userType === 'nutritionist';
  const faqItems = isNutri ? NUTRITIONIST_FAQ : PATIENT_FAQ;

  return (
    <SafeAreaView style={[s.root, { backgroundColor: themeColors.background }]}>
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        {/* Hero */}
        <View style={[s.hero, { backgroundColor: themeColors.primaryLight, borderColor: themeColors.border }]}>
          <Ionicons name="help-buoy-outline" size={32} color={themeColors.primary} />
          <View style={{ flex: 1 }}>
            <Text style={[s.heroTitle, { color: themeColors.dark }]}>Centro de ayuda</Text>
            <Text style={[s.heroSub, { color: themeColors.gray }]}>
              {isNutri
                ? 'Encontrá respuestas sobre cómo usar las funciones para nutricionistas.'
                : 'Todo lo que necesitás saber para aprovechar la app al máximo.'}
            </Text>
          </View>
        </View>

        <Section
          title={isNutri ? 'Preguntas frecuentes — Nutricionistas' : 'Preguntas frecuentes — Pacientes'}
          icon={isNutri ? 'medkit-outline' : 'person-outline'}
          items={faqItems}
          navigation={navigation}
          themeColors={themeColors}
          isDark={isDark}
        />

        <View style={[s.contactCard, { backgroundColor: themeColors.white, borderColor: themeColors.border }]}>
          <Ionicons name="chatbubble-ellipses-outline" size={20} color={themeColors.primary} />
          <View style={{ flex: 1 }}>
            <Text style={[s.contactTitle, { color: themeColors.dark }]}>¿No encontraste lo que buscabas?</Text>
            <Text style={[s.contactText, { color: themeColors.gray }]}>
              Podés escribirnos desde la sección de sugerencias o a través de tu nutricionista.
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1 },
  scroll: { padding: spacing.md, gap: 16, paddingBottom: 48 },

  hero: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
    borderRadius: radius.xl,
    borderWidth: 1,
    padding: 18,
  },
  heroTitle: { fontSize: 18, fontWeight: '800', marginBottom: 4 },
  heroSub: { fontSize: 13, lineHeight: 19 },

  section: { gap: 8 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: radius.lg,
  },
  sectionTitle: { fontSize: 14, fontWeight: '700' },

  item: {
    borderRadius: radius.lg,
    borderWidth: 1.5,
    overflow: 'hidden',
  },
  itemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    padding: 14,
  },
  question: { fontSize: 14, fontWeight: '600', flex: 1, lineHeight: 20 },
  body: { paddingHorizontal: 14, paddingBottom: 14, gap: 10 },
  answer: { fontSize: 13, lineHeight: 20 },
  linkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    borderWidth: 1.5,
    borderRadius: radius.full,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  linkText: { fontSize: 13, fontWeight: '700' },

  contactCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    borderRadius: radius.xl,
    borderWidth: 1,
    padding: 16,
  },
  contactTitle: { fontSize: 14, fontWeight: '700', marginBottom: 4 },
  contactText: { fontSize: 12, lineHeight: 18 },
});
