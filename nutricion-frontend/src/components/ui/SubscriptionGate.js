import { useCallback, useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { getThemeColors, radius } from '../../theme';
import { useAppTheme } from '../theme/AppThemeProvider';
import { GATED_MODULES, PLAN_LABELS, loadPlanKey, hasModuleAccess } from '../../services/planAccess';

const PLAN_GRADIENTS = {
  pro: ['#6366F1', '#4338CA'],
  studio: ['#7C3AED', '#4C1D95'],
};

/**
 * SubscriptionGate wraps a screen or section behind a plan check.
 *
 * Usage:
 *   <SubscriptionGate moduleKey="finance">
 *     <NutritionistFinanceScreen ... />
 *   </SubscriptionGate>
 *
 * If the user's cached plan doesn't include the module, a full-screen
 * upgrade prompt is shown instead of the children.
 */
export default function SubscriptionGate({ moduleKey, children }) {
  const navigation = useNavigation();
  const { resolvedTheme } = useAppTheme();
  const themeColors = getThemeColors(resolvedTheme);

  const [planKey, setPlanKey] = useState(null); // null = loading

  useEffect(() => {
    let mounted = true;
    loadPlanKey().then((k) => { if (mounted) setPlanKey(k); });
    return () => { mounted = false; };
  }, []);

  const handleUpgrade = useCallback(() => {
    navigation.navigate('NutritionistSubscription');
  }, [navigation]);

  // Still loading plan from cache
  if (planKey === null) return null;

  // Has access — render children normally
  if (hasModuleAccess(planKey, moduleKey)) return children;

  // No access — show upgrade prompt
  const module = GATED_MODULES[moduleKey] || {};
  const requiredPlan = module.requiredPlan || 'pro';
  const gradient = PLAN_GRADIENTS[requiredPlan] || PLAN_GRADIENTS.pro;
  const planLabel = PLAN_LABELS[requiredPlan] || requiredPlan;

  return (
    <View style={[gs.root, { backgroundColor: themeColors.background }]}>
      <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={gs.banner}>
        <View style={gs.bannerCircle} />
        <View style={[gs.iconWrap]}>
          <Ionicons name="lock-closed-outline" size={32} color="#fff" />
        </View>
        <Text style={gs.bannerTitle}>Módulo bloqueado</Text>
        <Text style={gs.bannerSub}>
          {module.label || 'Esta función'} está disponible a partir del plan {planLabel}
        </Text>
      </LinearGradient>

      <View style={gs.body}>
        <View style={[gs.moduleRow, { borderColor: themeColors.border, backgroundColor: themeColors.white }]}>
          <View style={[gs.moduleIcon, { backgroundColor: gradient[0] + '22' }]}>
            <Ionicons name={module.icon || 'lock-closed-outline'} size={22} color={gradient[0]} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[gs.moduleName, { color: themeColors.dark }]}>{module.label}</Text>
            <Text style={[gs.modulePlan, { color: themeColors.gray }]}>Requiere plan {planLabel} o superior</Text>
          </View>
          <View style={[gs.lockBadge, { backgroundColor: gradient[0] + '22' }]}>
            <Ionicons name="lock-closed" size={13} color={gradient[0]} />
            <Text style={[gs.lockBadgeText, { color: gradient[0] }]}>{planLabel}+</Text>
          </View>
        </View>

        <Pressable
          onPress={handleUpgrade}
          style={({ pressed }) => [gs.upgradeBtn, { opacity: pressed ? 0.85 : 1 }, Platform.OS === 'web' && { cursor: 'pointer' }]}
          accessibilityRole="button"
          accessibilityLabel={`Actualizar al plan ${planLabel}`}
        >
          <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={gs.upgradeBtnInner}>
            <Ionicons name="rocket-outline" size={18} color="#fff" />
            <Text style={gs.upgradeBtnText}>Ver planes y actualizar</Text>
            <Ionicons name="arrow-forward" size={16} color="#fff" />
          </LinearGradient>
        </Pressable>
      </View>
    </View>
  );
}

const gs = StyleSheet.create({
  root: { flex: 1 },
  banner: { paddingTop: 48, paddingBottom: 40, paddingHorizontal: 24, alignItems: 'center', gap: 10, overflow: 'hidden' },
  bannerCircle: { position: 'absolute', width: 220, height: 220, borderRadius: 110, backgroundColor: 'rgba(255,255,255,0.07)', top: -80, right: -60 },
  iconWrap: { width: 72, height: 72, borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  bannerTitle: { fontSize: 22, fontWeight: '900', color: '#fff', textAlign: 'center' },
  bannerSub: { fontSize: 14, color: 'rgba(255,255,255,0.88)', textAlign: 'center', lineHeight: 20, maxWidth: 300 },
  body: { padding: 20, gap: 14 },
  moduleRow: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: radius.xl, padding: 14 },
  moduleIcon: { width: 46, height: 46, borderRadius: 15, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  moduleName: { fontSize: 15, fontWeight: '800' },
  modulePlan: { fontSize: 12.5, marginTop: 2 },
  lockBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: radius.full, paddingHorizontal: 8, paddingVertical: 5 },
  lockBadgeText: { fontSize: 11.5, fontWeight: '800' },
  upgradeBtn: { borderRadius: radius.xl, overflow: 'hidden' },
  upgradeBtnInner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingVertical: 16, paddingHorizontal: 20 },
  upgradeBtnText: { fontSize: 16, fontWeight: '900', color: '#fff', flex: 1, textAlign: 'center' },
});
