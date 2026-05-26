import { useCallback, useState } from 'react';
import {
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { apiRequest } from '../services/api';
import { showToast } from '../services/feedback';
import { getHttpErrorState } from '../services/httpErrors';
import { GATED_MODULES, PLAN_ACCESS, savePlanKey } from '../services/planAccess';
import { colors, getThemeColors, radius } from '../theme';
import { useAppTheme } from '../components/theme/AppThemeProvider';
import AppCard from '../components/ui/AppCard';
import EmptyState from '../components/ui/EmptyState';
import PrimaryButton from '../components/ui/PrimaryButton';
import ScreenErrorState from '../components/ui/ScreenErrorState';
import SectionHeader from '../components/ui/SectionHeader';

function formatArsPrice(value) {
  if (!Number.isFinite(Number(value)) || Number(value) <= 0) return 'Gratis';
  return `$${Number(value).toLocaleString('es-AR')}/mes`;
}

function formatDate(value) {
  if (!value) return '-';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return '-';
  return parsed.toLocaleDateString('es-AR', { day: '2-digit', month: 'short', year: 'numeric' });
}

function ActionPressable({
  style,
  children,
  accessibilityRole = 'button',
  focusBorderColor = '#111827',
  ...props
}) {
  return (
    <Pressable
      {...props}
      accessibilityRole={accessibilityRole}
      style={({ hovered, focused, pressed }) => [
        style,
        styles.webCursor,
        hovered && styles.interactiveHover,
        focused && [styles.interactiveFocus, { borderColor: focusBorderColor }],
        pressed && styles.interactivePressed,
      ]}
    >
      {children}
    </Pressable>
  );
}

function formatUsageLabel(usage) {
  if (!usage) return 'Sin datos de uso';
  if (usage.patient_limit === null) return `${usage.patients_active} pacientes activos (sin límite)`;
  return `${usage.patients_active} / ${usage.patient_limit} pacientes`;
}

function UpsellBanner({ upsell, isStudio, themeColors, onUpgrade }) {
  if (upsell) {
    return (
      <ActionPressable
        style={[styles.upsellCard, styles.webCursor]}
        focusBorderColor="#fff"
        onPress={() => onUpgrade(upsell.toPlanKey)}
        accessibilityLabel={upsell.cta}
      >
        <LinearGradient colors={upsell.gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.upsellInner}>
          <View style={styles.upsellHeader}>
            <View style={styles.upsellIconWrap}>
              <Ionicons name={upsell.icon} size={22} color="#fff" />
            </View>
            <View style={styles.upsellBadge}>
              <Text style={styles.upsellBadgeText}>{upsell.fromPlan} → {upsell.toPlan}</Text>
            </View>
          </View>
          <Text style={styles.upsellTitle}>{upsell.title}</Text>
          <Text style={styles.upsellSubtitle}>{upsell.subtitle}</Text>
          <View style={styles.upsellFeatures}>
            {upsell.features.map((f) => (
              <View key={f.text} style={styles.upsellFeatureRow}>
                <Ionicons name={f.icon} size={14} color="rgba(255,255,255,0.85)" />
                <Text style={styles.upsellFeatureText}>{f.text}</Text>
              </View>
            ))}
          </View>
          <View style={styles.upsellCta}>
            <Text style={styles.upsellCtaText}>{upsell.cta}</Text>
            <Text style={styles.upsellCtaPrice}>{upsell.price}</Text>
            <Ionicons name="arrow-forward" size={16} color="#fff" />
          </View>
        </LinearGradient>
      </ActionPressable>
    );
  }
  if (isStudio) {
    return (
      <View style={[styles.studioCard, { backgroundColor: themeColors.primaryLight, borderColor: themeColors.border }]}>
        <Ionicons name="checkmark-done-circle-outline" size={20} color={themeColors.primary} />
        <Text style={[styles.studioText, { color: themeColors.darkMid }]}>
          Estás en el plan Studio — tenés acceso a todo sin restricciones. ¡Gracias por confiar en NutriMatch!
        </Text>
      </View>
    );
  }
  return null;
}

function PlanItem({ item, isCurrent, isSaving, themeColors, focusBorderColor, onPress }) {
  const limitLabel = item.patient_limit === null ? 'Pacientes ilimitados' : `Hasta ${item.patient_limit} pacientes`;
  const planAccess = PLAN_ACCESS[item.key] || PLAN_ACCESS.free;
  let btnLabel = 'Elegir plan';
  if (isCurrent) btnLabel = 'Plan actual';
  else if (isSaving) btnLabel = 'Actualizando...';
  return (
    <ActionPressable
      style={[styles.planItem, { borderColor: isCurrent ? themeColors.primary : themeColors.border, backgroundColor: isCurrent ? themeColors.primaryLight : themeColors.white }]}
      focusBorderColor={focusBorderColor}
      onPress={onPress}
      disabled={isCurrent || isSaving}
      accessibilityRole="none"
    >
      <View style={styles.planTop}>
        <Text style={[styles.planName, { color: isCurrent ? themeColors.primary : themeColors.dark }]}>{item.name}</Text>
        <Text style={[styles.planPrice, { color: themeColors.darkMid }]}>{formatArsPrice(item.monthly_price_ars)}</Text>
      </View>
      <Text style={[styles.planLimit, { color: themeColors.gray }]}>{limitLabel}</Text>

      {/* Module access chips */}
      <View style={styles.planModuleChips}>
        {Object.entries(GATED_MODULES).map(([key, info]) => {
          const ok = planAccess[key] !== false;
          return (
            <View key={key} style={[styles.planModuleChip, { backgroundColor: ok ? '#D1FAE5' : themeColors.background, borderColor: ok ? '#A7F3D0' : themeColors.border }]}>
              <Ionicons name={ok ? info.icon : 'lock-closed'} size={11} color={ok ? '#059669' : themeColors.grayMid} />
              <Text style={[styles.planModuleChipText, { color: ok ? '#059669' : themeColors.grayMid }]}>{info.label}</Text>
            </View>
          );
        })}
      </View>

      {Array.isArray(item.features) && item.features.length > 0 ? (
        <Text style={[styles.planFeatures, { color: themeColors.darkMid }]}>{item.features.join(' · ')}</Text>
      ) : null}
      <PrimaryButton
        label={btnLabel}
        onPress={onPress}
        disabled={isCurrent || isSaving}
        gradient={isCurrent ? themeColors.gradients.indigo : themeColors.gradients.green}
        icon={isCurrent ? <Ionicons name="checkmark-done-outline" size={16} color="#fff" /> : null}
        style={styles.planBtn}
      />
    </ActionPressable>
  );
}

function getUpsellConfig(planKey) {
  if (planKey === 'free') {
    return {
      fromPlan: 'Free',
      toPlan: 'Pro',
      toPlanKey: 'pro',
      gradient: ['#6366F1', '#4338CA'],
      icon: 'rocket-outline',
      title: '¿Querés llevar tu práctica al siguiente nivel?',
      subtitle: 'Con el plan Pro desbloqueás herramientas clave para gestionar pacientes como un profesional.',
      features: [
        { icon: 'bookmarks-outline', text: 'Planes nutricionales y recetas para asignar' },
        { icon: 'library-outline', text: 'Material educativo personalizado' },
        { icon: 'people-outline', text: 'Hasta 50 pacientes (hoy limitado a 10)' },
        { icon: 'location-outline', text: 'Hasta 3 ubicaciones de consulta' },
      ],
      price: '$12.990/mes',
      cta: 'Actualizar a Pro',
    };
  }
  if (planKey === 'pro') {
    return {
      fromPlan: 'Pro',
      toPlan: 'Studio',
      toPlanKey: 'studio',
      gradient: ['#7C3AED', '#4C1D95'],
      icon: 'diamond-outline',
      title: 'Sin límites con el plan Studio',
      subtitle: 'Hacé crecer tu consulta sin preocuparte por topes de pacientes ni ubicaciones.',
      features: [
        { icon: 'infinite-outline', text: 'Pacientes ilimitados (hoy hasta 50)' },
        { icon: 'map-outline', text: 'Ubicaciones ilimitadas' },
        { icon: 'analytics-outline', text: 'Métricas operativas avanzadas' },
      ],
      price: '$24.990/mes',
      cta: 'Actualizar a Studio',
    };
  }
  return null;
}

function useSubscription(user) {
  const [isLoading, setIsLoading] = useState(false);
  const [isSavingPlanKey, setIsSavingPlanKey] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [subscription, setSubscription] = useState(null);
  const [plans, setPlans] = useState([]);

  const loadSubscription = useCallback(async () => {
    if (!user?.id || user?.userType !== 'nutritionist') return;
    setIsLoading(true);
    try {
      setLoadError(null);
      const data = await apiRequest(`/nutritionists/${user.id}/subscription`);
      setSubscription(data.subscription || null);
      setPlans(data.plans || []);
      const planKey = data.subscription?.plan?.key;
      if (planKey) await savePlanKey(planKey);
    } catch (error) {
      setLoadError(getHttpErrorState(error, 'No se pudo cargar la suscripción'));
    } finally {
      setIsLoading(false);
    }
  }, [user?.id, user?.userType]);

  const handleChangePlan = useCallback(async (planKey) => {
    if (!user?.id || !planKey) return;
    setIsSavingPlanKey(planKey);
    try {
      const data = await apiRequest(`/nutritionists/${user.id}/subscription`, {
        method: 'PATCH',
        body: JSON.stringify({ planKey }),
      });
      setSubscription(data.subscription || null);
      if (data.subscription?.plan?.key) await savePlanKey(data.subscription.plan.key);
      showToast({
        type: 'success',
        title: 'Plan actualizado',
        message: `Tu plan ahora es ${data.subscription?.plan?.name || planKey}.`,
      });
    } catch (error) {
      showToast({
        type: 'error',
        title: 'No se pudo actualizar',
        message: error instanceof Error ? error.message : 'Intentá nuevamente.',
      });
    } finally {
      setIsSavingPlanKey(null);
    }
  }, [user?.id]);

  return { isLoading, isSavingPlanKey, loadError, subscription, plans, loadSubscription, handleChangePlan };
}

function ModuleAccessRow({ moduleKey, moduleInfo, hasAccess, themeColors }) {
  return (
    <View style={[styles.moduleAccessRow, { borderColor: themeColors.border }]}>
      <View style={[styles.moduleAccessIcon, { backgroundColor: hasAccess ? '#D1FAE5' : themeColors.background }]}>
        <Ionicons name={moduleInfo.icon} size={15} color={hasAccess ? '#059669' : themeColors.grayMid} />
      </View>
      <Text style={[styles.moduleAccessLabel, { color: hasAccess ? themeColors.dark : themeColors.grayMid }]} numberOfLines={1}>
        {moduleInfo.label}
      </Text>
      {hasAccess ? (
        <Ionicons name="checkmark-circle" size={16} color="#059669" />
      ) : (
        <View style={[styles.lockTag, { backgroundColor: themeColors.background, borderColor: themeColors.border }]}>
          <Ionicons name="lock-closed" size={10} color={themeColors.grayMid} />
          <Text style={[styles.lockTagText, { color: themeColors.grayMid }]}>Requiere {moduleInfo.requiredPlan === 'studio' ? 'Studio' : 'Pro'}</Text>
        </View>
      )}
    </View>
  );
}

function CurrentPlanCard({ plan, subscription, usage, isLoading, themeColors, isDark }) {
  const usagePct = usage?.usage_pct;
  const overLimit = Boolean(usage?.over_limit);
  const usageLabel = formatUsageLabel(usage);
  const statusBg = subscription?.status === 'active' ? themeColors.primaryLight : themeColors.background;
  const planKey = plan?.key || 'free';
  const planAccess = PLAN_ACCESS[planKey] || PLAN_ACCESS.free;
  const cardStyle = [styles.card, { backgroundColor: themeColors.white, borderColor: themeColors.border, borderWidth: isDark ? 1 : 0 }];
  return (
    <AppCard style={cardStyle}>
      <SectionHeader
        title="Plan actual"
        subtitle={isLoading ? 'Cargando...' : plan?.name || 'Sin plan'}
        right={
          plan ? (
            <View style={[styles.statusBadge, { backgroundColor: statusBg }]}>
              <Text style={[styles.statusText, { color: themeColors.primary }]}>{subscription?.status || '-'}</Text>
            </View>
          ) : null
        }
      />
      <View style={[styles.usageBox, { borderColor: overLimit ? '#FCA5A5' : themeColors.border, backgroundColor: themeColors.background }]}>
        <Text style={[styles.usageTitle, { color: themeColors.dark }]}>{usageLabel}</Text>
        {Number.isFinite(Number(usagePct)) ? (
          <View style={[styles.track, { backgroundColor: themeColors.border }]}>
            <View style={[styles.fill, { width: `${Math.max(0, Math.min(Number(usagePct), 100))}%`, backgroundColor: overLimit ? themeColors.error : themeColors.primary }]} />
          </View>
        ) : null}
        <Text style={[styles.usageMeta, { color: themeColors.gray }]}>Renovación: {formatDate(subscription?.renews_at)}</Text>
        <Text style={[styles.usageMeta, { color: themeColors.gray }]}>Precio: {formatArsPrice(plan?.monthly_price_ars)}</Text>
      </View>

      {/* Gated modules availability */}
      <Text style={[styles.modulesTitle, { color: themeColors.gray }]}>MÓDULOS INCLUIDOS</Text>
      {Object.entries(GATED_MODULES).map(([key, info]) => (
        <ModuleAccessRow
          key={key}
          moduleKey={key}
          moduleInfo={info}
          hasAccess={planAccess[key] !== false}
          themeColors={themeColors}
        />
      ))}

      {Array.isArray(plan?.features) && plan.features.length > 0 ? (
        <View style={[styles.featuresList, { marginTop: 10 }]}>
          {plan.features.map((item) => (
            <View key={item} style={styles.featureRow}>
              <Ionicons name="checkmark-circle" size={14} color={themeColors.success} />
              <Text style={[styles.featureText, { color: themeColors.darkMid }]}>{item}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </AppCard>
  );
}

function AvailablePlansCard({ plans, plan, isSavingPlanKey, themeColors, isDark, focusBorderColor, onChangePlan }) {
  const cardStyle = [styles.card, { backgroundColor: themeColors.white, borderColor: themeColors.border, borderWidth: isDark ? 1 : 0 }];
  return (
    <AppCard style={cardStyle}>
      <SectionHeader title="Planes disponibles" subtitle="Podés cambiar de plan cuando quieras" />
      <View style={styles.planList}>
        {plans.map((item) => (
          <PlanItem
            key={item.key}
            item={item}
            isCurrent={plan?.key === item.key}
            isSaving={isSavingPlanKey === item.key}
            themeColors={themeColors}
            focusBorderColor={focusBorderColor}
            onPress={() => onChangePlan(item.key)}
          />
        ))}
      </View>
    </AppCard>
  );
}

export default function NutritionistSubscriptionScreen({ user }) {
  const navigation = useNavigation();
  const { resolvedTheme, isDark } = useAppTheme();
  const themeColors = getThemeColors(resolvedTheme);
  const focusBorderColor = isDark ? themeColors.darkMid : '#111827';

  const { isLoading, isSavingPlanKey, loadError, subscription, plans, loadSubscription, handleChangePlan } =
    useSubscription(user);

  useFocusEffect(useCallback(() => { loadSubscription(); }, [loadSubscription]));

  if (user?.userType !== 'nutritionist') {
    return (
      <SafeAreaView style={[styles.root, { backgroundColor: themeColors.background }]}>
        <EmptyState
          icon="wallet-outline"
          title="Solo para nutricionistas"
          description="Este módulo está disponible únicamente para cuentas profesionales."
          ctaLabel="Volver al inicio"
          onCta={() => navigation.navigate('Dashboard')}
        />
      </SafeAreaView>
    );
  }

  const plan = subscription?.plan || null;
  const upsell = plan ? getUpsellConfig(plan.key) : null;

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: themeColors.background }]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <LinearGradient colors={themeColors.gradients.indigo} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.header}>
          <View style={styles.headerIcon}>
            <Ionicons name="wallet-outline" size={24} color="#fff" />
          </View>
          <View style={styles.headerTextWrap}>
            <Text style={styles.headerTitle}>Suscripciones</Text>
            <Text style={styles.headerSubtitle}>Controlá tu plan y límites de uso</Text>
          </View>
        </LinearGradient>

        <View style={styles.contentWrap}>
          {loadError ? (
            <ScreenErrorState
              title={loadError.title}
              description={loadError.description}
              icon={loadError.icon}
              retryLabel={loadError.retryLabel}
              onRetry={loadSubscription}
              style={styles.errorState}
            />
          ) : (
            <>
              <CurrentPlanCard
                plan={plan}
                subscription={subscription}
                usage={subscription?.usage || null}
                isLoading={isLoading}
                themeColors={themeColors}
                isDark={isDark}
              />
              <UpsellBanner upsell={upsell} isStudio={plan?.key === 'studio'} themeColors={themeColors} onUpgrade={handleChangePlan} />
              <AvailablePlansCard
                plans={plans}
                plan={plan}
                isSavingPlanKey={isSavingPlanKey}
                themeColors={themeColors}
                isDark={isDark}
                focusBorderColor={focusBorderColor}
                onChangePlan={handleChangePlan}
              />
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  webCursor: Platform.OS === 'web' ? { cursor: 'pointer' } : {},
  interactiveHover: { opacity: 0.96 },
  interactiveFocus: { borderWidth: 2 },
  interactivePressed: { opacity: 0.9, transform: [{ scale: 0.985 }] },

  root: { flex: 1, backgroundColor: colors.background },
  scroll: { paddingBottom: 24 },
  header: {
    paddingTop: 24,
    paddingBottom: 28,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTextWrap: { flex: 1 },
  headerTitle: { fontSize: 22, fontWeight: '900', color: '#fff' },
  headerSubtitle: { fontSize: 13, color: 'rgba(255,255,255,0.85)', marginTop: 2 },
  contentWrap: { paddingHorizontal: 16, paddingTop: 14, gap: 12 },
  errorState: { marginBottom: 12 },

  card: { borderRadius: radius.xl, padding: 14 },
  statusBadge: {
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  statusText: { fontSize: 11.5, fontWeight: '800', textTransform: 'uppercase' },
  usageBox: {
    borderWidth: 1,
    borderRadius: radius.md,
    padding: 10,
    marginTop: 6,
  },
  usageTitle: { fontSize: 14, fontWeight: '800' },
  track: {
    height: 7,
    borderRadius: radius.full,
    overflow: 'hidden',
    marginTop: 8,
    marginBottom: 8,
  },
  fill: { height: '100%' },
  usageMeta: { fontSize: 12, marginTop: 2 },
  featuresList: { marginTop: 10, gap: 6 },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  featureText: { fontSize: 12.5, fontWeight: '600' },

  planList: { marginTop: 6, gap: 9 },
  planItem: {
    borderWidth: 1,
    borderRadius: radius.lg,
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  planTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  planName: { fontSize: 14, fontWeight: '900' },
  planPrice: { fontSize: 12, fontWeight: '700' },
  planLimit: { marginTop: 4, fontSize: 12, fontWeight: '600' },
  planFeatures: { marginTop: 4, fontSize: 11.5, lineHeight: 16, fontWeight: '600' },
  planBtn: { marginTop: 8 },

  upsellCard: { borderRadius: radius.xl, overflow: 'hidden' },
  upsellInner: { padding: 18, gap: 10 },
  upsellHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  upsellIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  upsellBadge: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  upsellBadgeText: { fontSize: 11, fontWeight: '800', color: '#fff' },
  upsellTitle: { fontSize: 15, fontWeight: '900', color: '#fff' },
  upsellSubtitle: { fontSize: 12.5, color: 'rgba(255,255,255,0.85)', lineHeight: 18 },
  upsellFeatures: { gap: 6 },
  upsellFeatureRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  upsellFeatureText: { fontSize: 12.5, color: 'rgba(255,255,255,0.9)', fontWeight: '600', flex: 1 },
  upsellCta: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  upsellCtaText: { fontSize: 14, fontWeight: '900', color: '#fff', flex: 1 },
  upsellCtaPrice: { fontSize: 13, fontWeight: '700', color: 'rgba(255,255,255,0.9)' },

  studioCard: {
    borderWidth: 1,
    borderRadius: radius.xl,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  studioText: { fontSize: 13, fontWeight: '600', flex: 1, lineHeight: 18 },

  // Module access rows (current plan card)
  modulesTitle: { fontSize: 11, fontWeight: '800', letterSpacing: 0.8, textTransform: 'uppercase', marginTop: 12, marginBottom: 6 },
  moduleAccessRow: { flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: 1, paddingVertical: 9 },
  moduleAccessIcon: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  moduleAccessLabel: { flex: 1, fontSize: 13.5, fontWeight: '600' },
  lockTag: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderRadius: radius.full, paddingHorizontal: 8, paddingVertical: 4 },
  lockTagText: { fontSize: 11, fontWeight: '700' },

  // Module chips (plan list items)
  planModuleChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 5, marginTop: 8, marginBottom: 4 },
  planModuleChip: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderRadius: radius.full, paddingHorizontal: 8, paddingVertical: 4 },
  planModuleChipText: { fontSize: 11, fontWeight: '700' },
});

