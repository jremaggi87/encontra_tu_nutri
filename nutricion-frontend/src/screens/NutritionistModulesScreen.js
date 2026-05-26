import { useCallback, useState } from 'react';
import { SafeAreaView, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { showToast } from '../services/feedback';
import {
  DEFAULT_NUTRITIONIST_MODULES,
  getNutritionistModules,
  NUTRITIONIST_MODULE_OPTIONS,
  resetNutritionistModules,
  saveNutritionistModules,
} from '../services/nutritionistModulesStorage';
import { colors, getThemeColors, radius, shadows } from '../theme';
import { useAppTheme } from '../components/theme/AppThemeProvider';
import AppCard from '../components/ui/AppCard';
import PrimaryButton from '../components/ui/PrimaryButton';
import SectionHeader from '../components/ui/SectionHeader';

export default function NutritionistModulesScreen({ user }) {
  const { resolvedTheme, isDark } = useAppTheme();
  const themeColors = getThemeColors(resolvedTheme);
  const [modules, setModules] = useState(DEFAULT_NUTRITIONIST_MODULES);

  const loadModules = useCallback(async () => {
    if (!user?.id || user?.userType !== 'nutritionist') return;
    try {
      const current = await getNutritionistModules(user.id);
      setModules(current);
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
      loadModules();
    }, [loadModules])
  );

  const handleToggleModule = async (moduleKey) => {
    if (!user?.id) return;
    const next = { ...modules, [moduleKey]: !modules[moduleKey] };
    setModules(next);
    try {
      await saveNutritionistModules(user.id, next);
    } catch (error) {
      setModules(modules);
      showToast({
        type: 'error',
        title: 'No se pudo guardar',
        message: error instanceof Error ? error.message : 'Intentá nuevamente.',
      });
    }
  };

  const handleReset = async () => {
    if (!user?.id) return;
    try {
      const reset = await resetNutritionistModules(user.id);
      setModules(reset);
      showToast({
        type: 'success',
        title: 'Módulos restablecidos',
        message: 'Se volvieron a habilitar todos los módulos.',
      });
    } catch (error) {
      showToast({
        type: 'error',
        title: 'No se pudo restablecer',
        message: error instanceof Error ? error.message : 'Intentá nuevamente.',
      });
    }
  };

  if (user?.userType !== 'nutritionist') {
    return (
      <SafeAreaView style={[styles.root, { backgroundColor: themeColors.background }]}>
        <View style={styles.nonNutriWrap}>
          <Text style={[styles.nonNutriText, { color: themeColors.darkMid }]}>
            Esta configuración está disponible solo para nutricionistas.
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
            title="Módulos habilitados"
            subtitle="Activá o desactivá qué funciones querés ver en la app."
          />

          <View style={styles.modulesList}>
            {NUTRITIONIST_MODULE_OPTIONS.map((item) => {
              const enabled = modules[item.key] !== false;
              return (
                <View key={item.key} style={[styles.moduleItem, { borderColor: themeColors.border }]}>
                  <View style={styles.moduleInfo}>
                    <View
                      style={[
                        styles.iconWrap,
                        { backgroundColor: enabled ? themeColors.primaryLight : themeColors.background },
                      ]}
                    >
                      <Ionicons
                        name={item.icon}
                        size={16}
                        color={enabled ? themeColors.primary : themeColors.gray}
                      />
                    </View>
                    <View style={styles.textWrap}>
                      <Text style={[styles.moduleTitle, { color: themeColors.dark }]}>{item.title}</Text>
                      <Text style={[styles.moduleDescription, { color: themeColors.gray }]}>
                        {item.description}
                      </Text>
                    </View>
                  </View>
                  <Switch
                    value={enabled}
                    onValueChange={() => handleToggleModule(item.key)}
                    trackColor={{ false: '#CBD5E1', true: '#86EFAC' }}
                    thumbColor={enabled ? '#16A34A' : '#94A3B8'}
                  />
                </View>
              );
            })}
          </View>

          <PrimaryButton
            label="Restablecer módulos por defecto"
            icon={<Ionicons name="refresh-outline" size={16} color="#fff" />}
            onPress={handleReset}
            gradient={themeColors.gradients.indigo}
            style={styles.resetButton}
          />
        </AppCard>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, paddingBottom: 28 },
  card: { borderRadius: radius.xl, padding: 14, ...shadows.card },
  modulesList: { marginTop: 6, gap: 10 },
  moduleItem: {
    borderWidth: 1,
    borderRadius: radius.lg,
    paddingHorizontal: 10,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  moduleInfo: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  textWrap: { flex: 1 },
  moduleTitle: { fontSize: 13.5, fontWeight: '800' },
  moduleDescription: { fontSize: 12, lineHeight: 17 },
  resetButton: { marginTop: 14 },
  nonNutriWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
  nonNutriText: { fontSize: 14, textAlign: 'center' },
});

