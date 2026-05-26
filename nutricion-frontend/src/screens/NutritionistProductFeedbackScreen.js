import { useCallback, useState } from 'react';
import { Platform, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { apiRequest } from '../services/api';
import { showToast } from '../services/feedback';
import { colors, getThemeColors, radius, shadows } from '../theme';
import { useAppTheme } from '../components/theme/AppThemeProvider';
import AppCard from '../components/ui/AppCard';
import EmptyState from '../components/ui/EmptyState';
import PrimaryButton from '../components/ui/PrimaryButton';
import SectionHeader from '../components/ui/SectionHeader';

const CATEGORY_OPTIONS = [
  { key: 'improvement', label: 'Mejora', icon: 'sparkles-outline' },
  { key: 'bug', label: 'Error', icon: 'bug-outline' },
  { key: 'feature', label: 'Funcionalidad', icon: 'bulb-outline' },
];

const APP_SECTIONS = [
  'Mis turnos',
  'Insumos',
  'Planes',
  'Recetas',
  'Anamnesis',
  'Disponibilidad',
  'Mis pacientes',
  'Material educativo',
  'Biblioteca clínica',
  'Otro',
];

const STATUS_META = {
  open: { label: 'Abierto', color: '#D97706', bg: '#FEF3C7' },
  reviewed: { label: 'Revisado', color: '#2563EB', bg: '#DBEAFE' },
  planned: { label: 'Planificado', color: '#7C3AED', bg: '#EDE9FE' },
  closed: { label: 'Cerrado', color: '#16A34A', bg: '#DCFCE7' },
};

function ActionPressable({ style, children, accessibilityRole = 'button', ...props }) {
  return (
    <Pressable
      {...props}
      accessibilityRole={accessibilityRole}
      style={({ hovered, focused, pressed }) => [
        style,
        Platform.OS === 'web' ? { cursor: 'pointer' } : null,
        hovered ? { opacity: 0.96 } : null,
        focused ? styles.interactiveFocus : null,
        pressed ? styles.interactivePressed : null,
      ]}
    >
      {children}
    </Pressable>
  );
}

export default function NutritionistProductFeedbackScreen({ user }) {
  const { resolvedTheme, isDark } = useAppTheme();
  const themeColors = getThemeColors(resolvedTheme);
  const [category, setCategory] = useState('improvement');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [appSection, setAppSection] = useState('');
  const [reports, setReports] = useState([]);
  const [isSaving, setIsSaving] = useState(false);

  const loadReports = useCallback(async () => {
    if (!user?.id || user?.userType !== 'nutritionist') return;
    try {
      const data = await apiRequest(`/nutritionists/${user.id}/product-feedback`);
      setReports(data?.reports || []);
    } catch (error) {
      showToast({
        type: 'error',
        title: 'No se pudo cargar',
        message: error instanceof Error ? error.message : 'Intentá nuevamente.',
      });
    }
  }, [user?.id, user?.userType]);

  useFocusEffect(
    useCallback(() => {
      loadReports();
    }, [loadReports])
  );

  const submitFeedback = async () => {
    if (!title.trim()) {
      showToast({
        type: 'warning',
        title: 'Falta título',
        message: 'Escribí un título breve.',
      });
      return;
    }
    if (description.trim().length < 10) {
      showToast({
        type: 'warning',
        title: 'Falta detalle',
        message: 'Agregá más contexto para poder analizarlo.',
      });
      return;
    }

    setIsSaving(true);
    try {
      await apiRequest(`/nutritionists/${user.id}/product-feedback`, {
        method: 'POST',
        body: JSON.stringify({
          requesterId: user.id,
          category,
          title: title.trim(),
          description: description.trim(),
          appSection: appSection.trim() || null,
        }),
      });
      setTitle('');
      setDescription('');
      setAppSection('');
      setCategory('improvement');
      await loadReports();
      showToast({
        type: 'success',
        title: 'Sugerencia enviada',
        message: 'Gracias, quedó registrada para revisión.',
      });
    } catch (error) {
      showToast({
        type: 'error',
        title: 'No se pudo enviar',
        message: error instanceof Error ? error.message : 'Intentá nuevamente.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  if (user?.userType !== 'nutritionist') {
    return (
      <SafeAreaView style={[styles.root, { backgroundColor: themeColors.background }]}>
        <View style={styles.nonNutriWrap}>
          <Text style={[styles.nonNutriText, { color: themeColors.darkMid }]}>
            Esta pantalla está disponible solo para nutricionistas.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: themeColors.background }]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <AppCard
          style={[
            styles.card,
            {
              backgroundColor: themeColors.white,
              borderColor: themeColors.border,
              borderWidth: isDark ? 1 : 0,
            },
          ]}
        >
          <SectionHeader
            title="Sugerencias y errores de app"
            subtitle="Contanos mejoras, errores o funcionalidades que te gustaría sumar."
          />

          <Text style={[styles.label, { color: themeColors.gray }]}>Tipo</Text>
          <View style={styles.chipsRow}>
            {CATEGORY_OPTIONS.map((option) => {
              const isActive = category === option.key;
              return (
                <ActionPressable
                  key={option.key}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: isActive ? themeColors.primaryLight : themeColors.background,
                      borderColor: isActive ? themeColors.primary : themeColors.border,
                    },
                  ]}
                  onPress={() => setCategory(option.key)}
                >
                  <Ionicons
                    name={option.icon}
                    size={14}
                    color={isActive ? themeColors.primary : themeColors.gray}
                  />
                  <Text
                    style={[
                      styles.chipText,
                      { color: isActive ? themeColors.primary : themeColors.gray },
                    ]}
                  >
                    {option.label}
                  </Text>
                </ActionPressable>
              );
            })}
          </View>

          <Text style={[styles.label, { color: themeColors.gray }]}>Módulo o pantalla</Text>
          <View style={styles.chipsRow}>
            {APP_SECTIONS.map((section) => {
              const isActive = appSection === section;
              return (
                <ActionPressable
                  key={section}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: isActive ? themeColors.primaryLight : themeColors.background,
                      borderColor: isActive ? themeColors.primary : themeColors.border,
                    },
                  ]}
                  onPress={() => setAppSection(section)}
                >
                  <Text
                    style={[
                      styles.chipText,
                      { color: isActive ? themeColors.primary : themeColors.gray },
                    ]}
                  >
                    {section}
                  </Text>
                </ActionPressable>
              );
            })}
          </View>

          <Text style={[styles.label, { color: themeColors.gray }]}>Título</Text>
          <TextInput
            style={[styles.input, { borderColor: themeColors.border, color: themeColors.dark }]}
            value={title}
            onChangeText={setTitle}
            placeholder="Ej: Mejorar carga de turnos semanales"
            placeholderTextColor={themeColors.grayMid}
          />

          <Text style={[styles.label, { color: themeColors.gray }]}>Detalle</Text>
          <TextInput
            style={[
              styles.input,
              styles.textarea,
              { borderColor: themeColors.border, color: themeColors.dark },
            ]}
            value={description}
            onChangeText={setDescription}
            placeholder="Contanos qué pasa, cómo reproducirlo o qué mejora proponés..."
            placeholderTextColor={themeColors.grayMid}
            multiline
            textAlignVertical="top"
          />

          <PrimaryButton
            label={isSaving ? 'Enviando...' : 'Enviar sugerencia'}
            onPress={submitFeedback}
            disabled={isSaving}
            icon={<Ionicons name="send-outline" size={16} color="#fff" />}
            gradient={themeColors.gradients.indigo}
            style={styles.submitBtn}
          />
        </AppCard>

        <AppCard
          style={[
            styles.card,
            {
              backgroundColor: themeColors.white,
              borderColor: themeColors.border,
              borderWidth: isDark ? 1 : 0,
            },
          ]}
        >
          <SectionHeader
            title="Tus envíos"
            subtitle={`${reports.length} reporte${reports.length === 1 ? '' : 's'} registrado${reports.length === 1 ? '' : 's'}`}
          />

          {!reports.length ? (
            <EmptyState
              icon="chatbox-ellipses-outline"
              title="Todavía no enviaste sugerencias"
              description="Cuando envíes tu primer reporte te aparecerá acá."
            />
          ) : (
            <View style={styles.reportsList}>
              {reports.map((report) => {
                const statusMeta = STATUS_META[report.status] || STATUS_META.open;
                const categoryMeta = CATEGORY_OPTIONS.find((option) => option.key === report.category);
                return (
                  <View key={report.id} style={[styles.reportItem, { borderColor: themeColors.border }]}>
                    <View style={styles.reportTopRow}>
                      <View style={[styles.statusBadge, { backgroundColor: statusMeta.bg }]}>
                        <Text style={[styles.statusText, { color: statusMeta.color }]}>
                          {statusMeta.label}
                        </Text>
                      </View>
                      <Text style={[styles.reportDate, { color: themeColors.gray }]}>
                        {new Date(report.created_at).toLocaleDateString('es-AR')}
                      </Text>
                    </View>
                    <Text style={[styles.reportTitle, { color: themeColors.dark }]}>{report.title}</Text>
                    <Text style={[styles.reportDescription, { color: themeColors.darkMid }]}>
                      {report.description}
                    </Text>
                    <View style={styles.reportMetaRow}>
                      <Text style={[styles.reportMeta, { color: themeColors.gray }]}>
                        Tipo: {categoryMeta?.label || report.category}
                      </Text>
                      {report.app_section ? (
                        <Text style={[styles.reportMeta, { color: themeColors.gray }]}>
                          Módulo: {report.app_section}
                        </Text>
                      ) : null}
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </AppCard>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  interactiveFocus: { borderWidth: 2, borderColor: '#111827' },
  interactivePressed: { opacity: 0.9, transform: [{ scale: 0.985 }] },
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, paddingBottom: 28, gap: 14 },
  card: { borderRadius: radius.xl, padding: 14, ...shadows.card },
  label: { marginTop: 10, marginBottom: 6, fontSize: 12, fontWeight: '700' },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    borderWidth: 1.5,
    borderRadius: radius.full,
    minHeight: 34,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  chipText: { fontSize: 12, fontWeight: '700' },
  input: {
    borderWidth: 1.5,
    borderRadius: radius.md,
    minHeight: 42,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    backgroundColor: colors.white,
  },
  textarea: { minHeight: 120 },
  submitBtn: { marginTop: 12 },
  reportsList: { marginTop: 6, gap: 10 },
  reportItem: { borderWidth: 1, borderRadius: radius.lg, padding: 10 },
  reportTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  statusBadge: {
    borderRadius: radius.full,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  statusText: { fontSize: 11, fontWeight: '800' },
  reportDate: { fontSize: 11, fontWeight: '700' },
  reportTitle: { marginTop: 8, fontSize: 14, fontWeight: '800' },
  reportDescription: { marginTop: 4, fontSize: 12.5, lineHeight: 18 },
  reportMetaRow: { marginTop: 8, flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  reportMeta: { fontSize: 11, fontWeight: '700' },
  nonNutriWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
  nonNutriText: { fontSize: 14, textAlign: 'center' },
});

