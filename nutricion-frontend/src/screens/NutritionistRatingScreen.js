import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { apiRequest } from '../services/api';
import { showToast } from '../services/feedback';
import { colors, getThemeColors, radius } from '../theme';
import { useAppTheme } from '../components/theme/AppThemeProvider';
import AppCard from '../components/ui/AppCard';
import Badge from '../components/ui/Badge';
import PrimaryButton from '../components/ui/PrimaryButton';

const STAR_LABELS = ['', 'Muy malo', 'Regular', 'Bueno', 'Muy bueno', 'Excelente'];
const STAR_COLORS = ['', '#EF4444', '#F97316', '#F59E0B', '#22C55E', '#16A34A'];

function ActionPressable({ style, children, accessibilityRole = 'button', focusBorderColor = '#111827', ...props }) {
  return (
    <Pressable
      {...props}
      accessibilityRole={accessibilityRole}
      style={({ hovered, focused, pressed }) => [
        style,
        Platform.OS === 'web' ? { cursor: 'pointer' } : null,
        hovered ? { opacity: 0.96 } : null,
        focused ? { borderWidth: 2, borderColor: focusBorderColor } : null,
        pressed ? { opacity: 0.9, transform: [{ scale: 0.985 }] } : null,
      ]}
    >
      {children}
    </Pressable>
  );
}

function StarRow({ value, onChange, size = 40, themeColors, focusBorderColor }) {
  return (
    <View style={styles.starRow}>
      {[1, 2, 3, 4, 5].map((n) => (
        <ActionPressable
          key={n}
          onPress={() => onChange(n)}
          focusBorderColor={focusBorderColor}
          accessibilityLabel={`Calificar con ${n} estrella${n === 1 ? '' : 's'}`}
        >
          <Ionicons
            name={n <= value ? 'star' : 'star-outline'}
            size={size}
            color={n <= value ? '#F59E0B' : themeColors.border}
          />
        </ActionPressable>
      ))}
    </View>
  );
}

export default function NutritionistRatingScreen({ route, navigation, user }) {
  const { resolvedTheme, isDark } = useAppTheme();
  const themeColors = getThemeColors(resolvedTheme);
  const focusBorderColor = isDark ? themeColors.darkMid : '#111827';
  const { nutritionistId, nutritionistName, existingScore, existingComment } = route.params || {};
  const [score, setScore] = useState(existingScore || 0);
  const [comment, setComment] = useState(existingComment || '');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (score === 0) {
      showToast({
        type: 'warning',
        title: 'Seleccioná una puntuación',
        message: 'Tocá las estrellas para calificar.',
      });
      return;
    }
    setSubmitting(true);
    try {
      await apiRequest(`/nutritionists/${nutritionistId}/rating`, {
        method: 'POST',
        body: JSON.stringify({ patientId: user.id, score, comment: comment.trim() }),
      });
      showToast({
        type: 'success',
        title: '¡Gracias por tu calificación!',
        message: 'Tu opinión ayuda a otros pacientes a elegir mejor.',
      });
      navigation.goBack();
    } catch (error) {
      showToast({
        type: 'error',
        title: 'No se pudo guardar la calificación',
        message: error instanceof Error ? error.message : 'Intentá nuevamente.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: themeColors.background }]}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

          {/* Header */}
          <LinearGradient
            colors={themeColors.gradients.gold}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.header}
          >
            <View style={styles.hCircle} />
            <View style={styles.headerIcon}>
              <Ionicons name="star-outline" size={26} color="#fff" />
            </View>
            <Text style={styles.headerTitle}>Calificar nutricionista</Text>
            <Text style={styles.headerSub}>{nutritionistName || 'Tu nutricionista'}</Text>
          </LinearGradient>

          {/* Stars card */}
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
            <Text style={[styles.cardTitle, { color: themeColors.dark }]}>¿Cómo fue tu experiencia?</Text>
            <Text style={[styles.cardHint, { color: themeColors.gray }]}>Tocá las estrellas para calificar</Text>
            <StarRow value={score} onChange={setScore} themeColors={themeColors} focusBorderColor={focusBorderColor} />
            {score > 0 ? (
              <Badge
                label={`${score}/5 — ${STAR_LABELS[score]}`}
                backgroundColor={`${STAR_COLORS[score]}20`}
                color={STAR_COLORS[score]}
                style={styles.scoreBadge}
              />
            ) : null}
          </AppCard>

          {/* Comment card */}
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
            <Text style={[styles.cardTitle, { color: themeColors.dark }]}>Comentario (opcional)</Text>
            <Text style={[styles.cardHint, { color: themeColors.gray }]}>Contá tu experiencia para ayudar a otros pacientes</Text>
            <TextInput
              style={[styles.commentInput, { backgroundColor: themeColors.background, borderColor: themeColors.border, color: themeColors.dark }]}
              placeholder="Escribí tu opinión sobre la atención, trato, resultados..."
              placeholderTextColor={themeColors.grayMid}
              value={comment}
              onChangeText={setComment}
              multiline
              textAlignVertical="top"
            />
          </AppCard>

          {/* Info box */}
          <View style={[styles.infoBox, { backgroundColor: isDark ? '#1E3A54' : '#E0F2FE' }]}>
            <Ionicons name="information-circle-outline" size={18} color={themeColors.info} />
            <Text style={[styles.infoText, { color: isDark ? '#BFDBFE' : '#0369A1' }]}>
              Solo podés calificar a nutricionistas con quienes tengas un match activo y al menos un turno asistido.
            </Text>
          </View>

          {/* Submit */}
          <PrimaryButton
            label={submitting ? 'Guardando...' : existingScore ? 'Actualizar calificación' : 'Enviar calificación'}
            icon={<Ionicons name="checkmark-circle-outline" size={20} color="#fff" />}
            onPress={handleSubmit}
            disabled={submitting}
            gradient={score > 0 ? themeColors.gradients.gold : [themeColors.border, themeColors.grayMid]}
            style={[styles.submitBtn, submitting && styles.submitBtnDisabled]}
          />

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { paddingBottom: 40 },

  header: { paddingTop: 28, paddingBottom: 28, paddingHorizontal: 24, alignItems: 'center', gap: 8, overflow: 'hidden' },
  hCircle: { position: 'absolute', width: 200, height: 200, borderRadius: 100, backgroundColor: 'rgba(255,255,255,0.08)', top: -60, right: -40 },
  headerIcon: { width: 56, height: 56, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 22, fontWeight: '900', color: '#fff' },
  headerSub: { fontSize: 14, color: 'rgba(255,255,255,0.85)' },

  card: { marginHorizontal: 16, marginTop: 16, backgroundColor: colors.white, borderRadius: radius.xl, padding: 18 },
  cardTitle: { fontSize: 16, fontWeight: '800', color: colors.dark, marginBottom: 4 },
  cardHint: { fontSize: 12, color: colors.gray, marginBottom: 16 },

  starRow: { flexDirection: 'row', gap: 8, justifyContent: 'center', marginBottom: 12 },
  scoreBadge: { alignSelf: 'center', marginTop: 4, paddingHorizontal: 16, paddingVertical: 8 },

  commentInput: {
    minHeight: 100, backgroundColor: colors.background, borderWidth: 1.5,
    borderColor: colors.border, borderRadius: radius.lg, padding: 12,
    fontSize: 14, color: colors.dark, textAlignVertical: 'top',
  },

  infoBox: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 10,
    marginHorizontal: 16, marginTop: 12,
    backgroundColor: '#E0F2FE', borderRadius: radius.lg, padding: 12,
  },
  infoText: { flex: 1, fontSize: 12, color: '#0369A1', lineHeight: 18 },

  submitBtn: { marginHorizontal: 16, marginTop: 20 },
  submitBtnDisabled: { opacity: 0.6 },
});
