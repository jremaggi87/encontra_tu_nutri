import { useEffect, useState } from 'react';
import { Image, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { apiRequest } from '../services/api';
import { showToast } from '../services/feedback';
import { colors, getThemeColors, radius } from '../theme';
import { useAppTheme } from '../components/theme/AppThemeProvider';
import TestifyTechFooter from '../components/TestifyTechFooter';
import AppCard from '../components/ui/AppCard';
import EmptyState from '../components/ui/EmptyState';
import PrimaryButton from '../components/ui/PrimaryButton';

function getMatchFeedbackFromError(error) {
  if (error?.status === 401) {
    return {
      title: 'Sesión vencida',
      message: 'Tu sesión expiró. Cerrá sesión y volvé a ingresar para enviar la solicitud.',
    };
  }
  if (error?.status === 409) {
    return {
      title: 'Solicitud ya enviada',
      message: 'Ya habías enviado una invitación pendiente a este nutricionista.',
    };
  }
  if (error?.status === 403) {
    return {
      title: 'Acción no permitida',
      message: 'Solo los pacientes pueden enviar solicitudes de match.',
    };
  }
  return {
    title: 'No se pudo enviar la solicitud',
    message: error instanceof Error ? error.message : 'Intentá nuevamente en unos segundos.',
  };
}

function ActionPressable({ style, children, accessibilityRole = 'button', focusBorderColor = '#111827', ...props }) {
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

export default function NutritionistDetailScreen({ route, user, navigation }) {
  const { resolvedTheme, isDark } = useAppTheme();
  const themeColors = getThemeColors(resolvedTheme);
  const focusBorderColor = isDark ? themeColors.darkMid : '#111827';
  const nutritionist = route.params?.nutritionist;
  const [ratingData, setRatingData] = useState({ averageRating: null, totalRatings: 0, userRating: null });

  useEffect(() => {
    if (!nutritionist?.id) return;
    apiRequest(`/nutritionists/${nutritionist.id}/rating`)
      .then((res) => setRatingData(res))
      .catch(() => {});
  }, [nutritionist?.id]);

  if (!nutritionist) {
    return (
      <EmptyState
        icon="alert-circle-outline"
        title="No encontramos al nutricionista"
        description="Volvé atrás y seleccioná otro perfil."
        ctaLabel="Explorar nutricionistas"
        onCta={() => navigation.navigate('Discover')}
        secondaryLabel={navigation?.canGoBack?.() ? 'Volver' : undefined}
        onSecondary={navigation?.canGoBack?.() ? () => navigation.goBack() : undefined}
        style={[styles.center, { backgroundColor: themeColors.background }]}
      />
    );
  }

  const handleMatch = async () => {
    if (user?.userType !== 'patient') {
      showToast({
        type: 'warning',
        title: 'Acción no permitida',
        message: 'Solo los pacientes pueden enviar solicitudes de match.',
      });
      return;
    }
    try {
      await apiRequest('/matches/invite', {
        method: 'POST',
        body: JSON.stringify({ patientId: user.id, nutritionistId: nutritionist.id }),
      });
      showToast({
        type: 'success',
        title: 'Solicitud enviada',
        message: 'Te avisaremos cuando el nutricionista la acepte.',
      });
    } catch (error) {
      const feedback = getMatchFeedbackFromError(error);
      showToast({ type: 'error', title: feedback.title, message: feedback.message });
    }
  };

  const handleDirections = async () => {
    if (typeof nutritionist.latitude !== 'number' || typeof nutritionist.longitude !== 'number') {
      showToast({
        type: 'warning',
        title: 'Sin coordenadas',
        message: 'Este nutricionista no tiene ubicación disponible.',
      });
      return;
    }
    const url = `https://www.google.com/maps/dir/?api=1&destination=${nutritionist.latitude},${nutritionist.longitude}`;
    const canOpen = await Linking.canOpenURL(url);
    if (!canOpen) {
      showToast({ type: 'error', title: 'No se pudo abrir mapas', message: 'Intentá nuevamente.' });
      return;
    }
    await Linking.openURL(url);
  };

  const canSchedule = user?.userType === 'patient' && nutritionist.isMatched === true;
  const canRate = user?.userType === 'patient' && nutritionist.isMatched === true && nutritionist.hasCompletedAppointment === true;
  const initial = (nutritionist.name || 'N').charAt(0).toUpperCase();

  const InfoRow = ({ icon, label, value }) => (
    <View style={[styles.infoRow, { borderBottomColor: themeColors.grayLight }]}>
      <View style={[styles.infoIcon, { backgroundColor: themeColors.primaryLight }]}>
        <Ionicons name={icon} size={16} color={themeColors.primary} />
      </View>
      <View style={styles.infoText}>
        <Text style={[styles.infoLabel, { color: themeColors.gray }]}>{label}</Text>
        <Text style={[styles.infoValue, { color: themeColors.dark }]}>{value || '-'}</Text>
      </View>
    </View>
  );

  return (
    <ScrollView contentContainerStyle={[styles.container, { backgroundColor: themeColors.background }]} showsVerticalScrollIndicator={false}>
      {/* Hero header */}
      <LinearGradient colors={themeColors.gradients.green} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
        {/* Decorative circles */}
        <View style={styles.heroCircle1} />
        <View style={styles.heroCircle2} />

        {/* Avatar: foto real o inicial */}
        {nutritionist.photoUrl ? (
          <Image source={{ uri: nutritionist.photoUrl }} style={styles.avatarPhoto} resizeMode="cover" />
        ) : (
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initial}</Text>
          </View>
        )}

        <Text style={styles.name}>{nutritionist.name}</Text>
        <Text style={styles.specialty}>{nutritionist.specialty || 'Sin especialidad'}</Text>

        {typeof nutritionist.compatibilityScore === 'number' ? (
          <View style={styles.scoreBadge}>
            <Ionicons name="star" size={14} color="#FFD700" />
            <Text style={styles.scoreBadgeText}>{nutritionist.compatibilityScore}% compatibilidad</Text>
          </View>
        ) : null}

        {/* Star rating display */}
        {ratingData.averageRating === null ? null : (
          <View style={styles.ratingRow}>
            {[1, 2, 3, 4, 5].map((n) => (
              <Ionicons
                key={n}
                name={n <= Math.round(ratingData.averageRating) ? 'star' : 'star-outline'}
                size={16}
                color="#FFD700"
              />
            ))}
            <Text style={styles.ratingText}>
              {Number(ratingData.averageRating).toFixed(1)} ({ratingData.totalRatings})
            </Text>
          </View>
        )}

        {/* Tags row */}
        <View style={styles.tagsRow}>
          {nutritionist.degree ? (
            <View style={styles.tag}>
              <Ionicons name="school-outline" size={12} color="rgba(255,255,255,0.9)" />
              <Text style={styles.tagText}>{nutritionist.degree}</Text>
            </View>
          ) : null}
          {nutritionist.consultationPrice ? (
            <View style={styles.tag}>
              <Ionicons name="cash-outline" size={12} color="rgba(255,255,255,0.9)" />
              <Text style={styles.tagText}>${nutritionist.consultationPrice}</Text>
            </View>
          ) : null}
        </View>
      </LinearGradient>

      {/* Info card */}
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
        <InfoRow icon="location-outline" label="Dirección" value={nutritionist.address} />
        <InfoRow icon="cash-outline" label="Precio consulta" value={nutritionist.consultationPrice ? `$${nutritionist.consultationPrice}` : null} />
        <InfoRow
          icon="shield-checkmark-outline"
          label="Obras sociales / prepaga"
          value={
            Array.isArray(nutritionist.insuranceOptions) && nutritionist.insuranceOptions.length > 0
              ? nutritionist.insuranceOptions.join(', ')
              : 'Solo particular'
          }
        />
      </AppCard>

      {/* Actions */}
      <View style={styles.actions}>
        {user?.userType === 'patient' ? (
          <>
            {nutritionist.isMatched ? (
              <>
                <View style={[styles.matchedBanner, { backgroundColor: isDark ? '#064E3B' : '#D1FAE5' }]}>
                  <Ionicons name="checkmark-circle" size={18} color="#059669" />
                  <Text style={[styles.matchedBannerText, { color: isDark ? '#6EE7B7' : '#065F46' }]}>Ya estás en contacto con este nutricionista</Text>
                </View>
                {canSchedule ? (
                  <PrimaryButton
                    label="Reservar turno"
                    icon={<Ionicons name="calendar-outline" size={18} color="#fff" />}
                    onPress={() => navigation.navigate('ScheduleAppointment', { nutritionist })}
                    gradient={themeColors.gradients.blue}
                    style={styles.primaryBtn}
                  />
                ) : null}
                <PrimaryButton
                  label="Ir a Mis Nutricionistas"
                  icon={<Ionicons name="people-outline" size={18} color="#fff" />}
                  onPress={() => navigation.navigate('MyNutritionists')}
                  gradient={themeColors.gradients.green}
                  style={styles.primaryBtn}
                />
                {canRate ? (
                  <PrimaryButton
                    label={ratingData.userRating ? 'Actualizar calificación' : 'Calificar nutricionista'}
                    icon={<Ionicons name="star-outline" size={18} color="#fff" />}
                    onPress={() => navigation.navigate('NutritionistRating', {
                      nutritionistId: nutritionist.id,
                      nutritionistName: nutritionist.name,
                      existingScore: ratingData.userRating?.score || null,
                      existingComment: ratingData.userRating?.comment || '',
                    })}
                    gradient={themeColors.gradients.gold}
                    style={styles.primaryBtn}
                  />
                ) : null}
              </>
            ) : (
              <>
                <View style={[styles.infoBox, { backgroundColor: isDark ? '#1E3A54' : '#EFF6FF' }]}>
                  <Ionicons name="information-circle-outline" size={18} color={themeColors.info} />
                  <Text style={[styles.infoBoxText, { color: themeColors.info }]}>Enviá una solicitud para agendar consultas con este nutricionista.</Text>
                </View>
                <PrimaryButton
                  label="Enviar solicitud"
                  icon={<Ionicons name="heart-outline" size={18} color="#fff" />}
                  onPress={handleMatch}
                  gradient={themeColors.gradients.coral}
                  style={styles.primaryBtn}
                />
              </>
            )}
          </>
        ) : null}

        <ActionPressable
          style={[styles.outlineBtn, { borderColor: themeColors.primary }]}
          onPress={handleDirections}
          focusBorderColor={focusBorderColor}
          accessibilityRole="button"
          accessibilityLabel={`Cómo llegar al consultorio de ${nutritionist.name}`}
        >
          <Ionicons name="navigate-outline" size={18} color={themeColors.primary} style={{ marginRight: 8 }} />
          <Text style={[styles.outlineBtnText, { color: themeColors.primary }]}>Cómo llegar</Text>
        </ActionPressable>
      </View>

      <TestifyTechFooter style={styles.footerSpacing} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  webCursor: Platform.OS === 'web' ? { cursor: 'pointer' } : {},
  interactiveHover: { opacity: 0.96 },
  interactiveFocus: { borderWidth: 2, borderColor: '#111827' },
  interactivePressed: { opacity: 0.9, transform: [{ scale: 0.985 }] },
  container: { flexGrow: 1, backgroundColor: colors.background, paddingBottom: 16 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 12 },
  hero: {
    paddingTop: 36, paddingBottom: 36, alignItems: 'center', gap: 8, paddingHorizontal: 24,
    position: 'relative', overflow: 'hidden',
  },
  heroCircle1: {
    position: 'absolute', width: 200, height: 200, borderRadius: 100,
    backgroundColor: 'rgba(255,255,255,0.07)', top: -60, right: -40,
  },
  heroCircle2: {
    position: 'absolute', width: 140, height: 140, borderRadius: 70,
    backgroundColor: 'rgba(255,255,255,0.05)', bottom: -30, left: -20,
  },
  avatar: {
    width: 90, height: 90, borderRadius: 45,
    backgroundColor: 'rgba(255,255,255,0.3)', alignItems: 'center', justifyContent: 'center',
    borderWidth: 3, borderColor: 'rgba(255,255,255,0.7)', marginBottom: 4,
  },
  avatarPhoto: {
    width: 90, height: 90, borderRadius: 45,
    borderWidth: 3, borderColor: 'rgba(255,255,255,0.8)', marginBottom: 4,
  },
  avatarText: { fontSize: 38, fontWeight: '900', color: '#fff' },
  name: { fontSize: 24, fontWeight: '900', color: '#fff', textAlign: 'center' },
  specialty: { fontSize: 15, color: 'rgba(255,255,255,0.85)', textAlign: 'center' },
  scoreBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: radius.full,
    paddingHorizontal: 12, paddingVertical: 6, marginTop: 4,
  },
  scoreBadgeText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: radius.full, paddingHorizontal: 12, paddingVertical: 6 },
  ratingText: { color: '#fff', fontWeight: '700', fontSize: 13, marginLeft: 4 },
  tagsRow: { flexDirection: 'row', gap: 8, marginTop: 4, flexWrap: 'wrap', justifyContent: 'center' },
  tag: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: 'rgba(0,0,0,0.15)', borderRadius: radius.full,
    paddingHorizontal: 10, paddingVertical: 4,
  },
  tagText: { color: 'rgba(255,255,255,0.92)', fontSize: 12, fontWeight: '600' },
  card: {
    backgroundColor: colors.white, borderRadius: radius.xl, margin: 16, marginTop: -20,
    padding: 20,
  },
  infoRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.grayLight },
  infoIcon: {
    width: 32, height: 32, borderRadius: 10,
    backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center',
  },
  infoText: { flex: 1 },
  infoLabel: { fontSize: 11, fontWeight: '700', color: colors.gray, textTransform: 'uppercase', marginBottom: 2 },
  infoValue: { fontSize: 14, color: colors.dark, fontWeight: '500' },
  actions: { paddingHorizontal: 16 },
  primaryBtn: { marginBottom: 10 },
  outlineBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: colors.primary, borderRadius: radius.lg,
    paddingVertical: 13,
  },
  outlineBtnText: { color: colors.primary, fontWeight: '700', fontSize: 15 },
  infoBox: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#EFF6FF', borderRadius: radius.md, padding: 12, marginBottom: 10,
  },
  infoBoxText: { color: colors.info, fontSize: 13, flex: 1 },
  matchedBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    borderRadius: radius.md, padding: 12, marginBottom: 10,
  },
  matchedBannerText: { fontSize: 13, fontWeight: '700', flex: 1 },
  footerSpacing: { marginTop: 16 },
});
