import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors, getThemeColors, inputStyle, radius, shadows } from '../theme';
import TestifyTechFooter from '../components/TestifyTechFooter';
import AppCard from '../components/ui/AppCard';
import FormField from '../components/ui/FormField';
import PrimaryButton from '../components/ui/PrimaryButton';
import { useAppTheme } from '../components/theme/AppThemeProvider';

const API_BASE_URL =
  Platform.OS === 'android' ? 'http://10.0.2.2:3001' : 'http://localhost:3001';

// Map backend/network errors to friendly Spanish messages
function getFriendlyError(data, isNetworkError) {
  if (isNetworkError) {
    return {
      title: 'Sin conexión con el servidor',
      detail: 'Verificá que el servidor esté corriendo en ' + API_BASE_URL,
      icon: 'wifi-outline',
    };
  }
  const msg = (data?.message || '').toLowerCase();
  const supa = (data?.supabaseError || '').toLowerCase();

  if (msg.includes('credenciales') || msg.includes('contraseña') || msg.includes('password') || msg.includes('invalid login')) {
    return { title: 'Email o contraseña incorrectos', detail: 'Revisá tus datos e intentá de nuevo.', icon: 'lock-closed-outline' };
  }
  if (msg.includes('no encontrado') || msg.includes('not found') || msg.includes('no existe') || supa.includes('not found')) {
    return { title: 'No existe una cuenta con ese email', detail: '¿Todavía no te registraste?', icon: 'person-outline', action: 'register' };
  }
  if (msg.includes('bloqueado') || msg.includes('disabled') || supa.includes('disabled')) {
    return { title: 'Cuenta bloqueada', detail: 'Contactá con soporte para reactivarla.', icon: 'ban-outline' };
  }
  if (msg.includes('correo') || msg.includes('email') || msg.includes('verificar')) {
    return { title: 'Email no verificado', detail: 'Revisá tu correo y confirmá tu cuenta.', icon: 'mail-outline' };
  }
  return {
    title: data?.message || 'No se pudo iniciar sesión',
    detail: data?.supabaseError || null,
    icon: 'alert-circle-outline',
  };
}

function ActionPressable({
  style,
  activeOpacity,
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

export default function LoginScreen({ navigation, onLoginSuccess }) {
  const { resolvedTheme, isDark } = useAppTheme();
  const themeColors = getThemeColors(resolvedTheme);
  const focusBorderColor = isDark ? themeColors.darkMid : '#111827';
  const headerGradient = isDark ? themeColors.gradients.indigo : themeColors.gradients.green;
  const { width } = useWindowDimensions();
  const contentMaxWidth = width >= 1200 ? 1040 : width >= 992 ? 920 : '100%';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [emailFocused, setEmailFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [error, setError] = useState(null); // { title, detail, icon, action? }

  const handleLogin = async () => {
    setError(null);

    if (!email.trim()) {
      setError({ title: 'Ingresá tu email', detail: null, icon: 'mail-outline', field: 'email' });
      return;
    }
    if (!email.includes('@')) {
      setError({ title: 'El email no es válido', detail: 'Debe contener @', icon: 'mail-outline', field: 'email' });
      return;
    }
    if (!password) {
      setError({ title: 'Ingresá tu contraseña', detail: null, icon: 'lock-closed-outline', field: 'password' });
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(getFriendlyError(data, false));
        return;
      }

      if (!data?.session?.accessToken) {
        setError({
          title: 'Inicio de sesión incompleto',
          detail: 'Falta token de sesión. Verificá SUPABASE_ANON_KEY en el backend y volvé a intentar.',
          icon: 'key-outline',
        });
        return;
      }

      onLoginSuccess(data.user, data.session?.accessToken, data.session?.refreshToken);
      setPassword('');
    } catch {
      setError(getFriendlyError(null, true));
    } finally {
      setIsLoading(false);
    }
  };

  const emailHasError = error?.field === 'email';
  const passwordHasError = error?.field === 'password';

  return (
    <KeyboardAvoidingView
      style={[styles.root, { backgroundColor: themeColors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <LinearGradient
          colors={headerGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.headerBand}
        >
          <View style={[styles.iconCircle, { backgroundColor: themeColors.white }]}>
            <Ionicons name="leaf-outline" size={28} color={themeColors.primary} />
          </View>
          <Text style={styles.headerTitle}>Bienvenido de nuevo</Text>
          <Text style={styles.headerSub}>Ingresá a tu cuenta NutriMatch</Text>
        </LinearGradient>

        <AppCard
          style={[
            styles.form,
            {
              maxWidth: contentMaxWidth,
              backgroundColor: themeColors.white,
              borderColor: themeColors.border,
              borderWidth: isDark ? 1 : 0,
            },
          ]}
        >

          {/* Inline error banner */}
          {error && (
            <View
              style={[
                styles.errorBanner,
                {
                  backgroundColor: isDark ? '#3F1D1D' : '#FEF2F2',
                  borderColor: isDark ? '#7F1D1D' : '#FECACA',
                },
              ]}
            >
              <View style={[styles.errorIconBg, { backgroundColor: isDark ? '#5B2121' : '#FEE2E2' }]}>
                <Ionicons name={error.icon} size={20} color={themeColors.error} />
              </View>
              <View style={styles.errorTexts}>
                <Text style={[styles.errorTitle, { color: themeColors.error }]}>{error.title}</Text>
                {error.detail ? <Text style={[styles.errorDetail, { color: themeColors.error }]}>{error.detail}</Text> : null}
              </View>
              {error.action === 'register' && (
                <ActionPressable
                  onPress={() => navigation.navigate('Register')}
                  style={[styles.errorAction, { backgroundColor: themeColors.error }]}
                  focusBorderColor={focusBorderColor}
                  accessibilityRole="button"
                  accessibilityLabel="Ir a registro"
                >
                  <Text style={styles.errorActionText}>Registrarme</Text>
                </ActionPressable>
              )}
              <ActionPressable
                onPress={() => setError(null)}
                style={styles.errorClose}
                focusBorderColor={focusBorderColor}
                accessibilityRole="button"
                accessibilityLabel="Cerrar mensaje de error"
              >
                <Ionicons name="close-outline" size={16} color={themeColors.error} />
              </ActionPressable>
            </View>
          )}

          <FormField
            label="Correo electrónico"
            required
            icon="mail-outline"
            value={email}
            onChangeText={(t) => { setEmail(t); if (error?.field === 'email') setError(null); }}
            placeholder="tu@email.com"
            keyboardType="email-address"
            autoCapitalize="none"
            focused={emailFocused}
            onFocus={() => setEmailFocused(true)}
            onBlur={() => setEmailFocused(false)}
            error={emailHasError ? (error?.detail || error?.title || 'Campo requerido') : ''}
          />

          <FormField
            label="Contraseña"
            required
            icon="lock-closed-outline"
            value={password}
            onChangeText={(t) => { setPassword(t); if (error?.field === 'password') setError(null); }}
            placeholder="••••••••"
            secureTextEntry={!showPassword}
            focused={passwordFocused}
            onFocus={() => setPasswordFocused(true)}
            onBlur={() => setPasswordFocused(false)}
            error={passwordHasError ? (error?.detail || error?.title || 'Campo requerido') : ''}
            right={(
              <ActionPressable
                onPress={() => setShowPassword(!showPassword)}
                style={styles.eyeBtn}
                focusBorderColor={focusBorderColor}
                accessibilityRole="button"
                accessibilityLabel={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              >
                <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={18} color={themeColors.gray} />
              </ActionPressable>
            )}
          />

          <PrimaryButton
            label={isLoading ? 'Ingresando...' : 'Ingresar'}
            onPress={handleLogin}
            disabled={isLoading}
            icon={isLoading ? null : <Ionicons name="log-in-outline" size={20} color="#fff" />}
            gradient={colors.gradients.green}
            style={styles.loginButton}
          />

          <ActionPressable
            style={styles.registerButton}
            onPress={() => navigation.navigate('Register')}
            focusBorderColor={focusBorderColor}
            accessibilityRole="button"
            accessibilityLabel="Ir a crear cuenta"
          >
            <Text style={[styles.registerText, { color: themeColors.gray }]}>
              ¿No tenés cuenta?{' '}
              <Text style={[styles.registerLink, { color: themeColors.primary }]}>Registrate gratis</Text>
            </Text>
          </ActionPressable>

          <TestifyTechFooter style={styles.footerSpacing} />
        </AppCard>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  scroll: { flexGrow: 1 },
  headerBand: {
    paddingTop: 36, paddingBottom: 36, paddingHorizontal: 24, alignItems: 'center',
  },
  iconCircle: {
    width: 60, height: 60, borderRadius: 30,
    backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center',
    marginBottom: 14, ...shadows.card,
  },
  headerTitle: { fontSize: 24, fontWeight: '800', color: '#fff', marginBottom: 4 },
  headerSub: { fontSize: 15, color: 'rgba(255,255,255,0.85)' },
  form: {
    backgroundColor: colors.white, borderTopLeftRadius: 24, borderTopRightRadius: 24,
    marginTop: -20, flex: 1, padding: 24, paddingTop: 32, ...shadows.card,
    width: '100%', alignSelf: 'center',
  },

  // Error banner
  errorBanner: {
    flexDirection: 'row', alignItems: 'flex-start',
    backgroundColor: '#FEF2F2', borderWidth: 1.5, borderColor: '#FECACA',
    borderRadius: radius.lg, padding: 14, marginBottom: 20, gap: 10,
  },
  errorIconBg: {
    width: 36, height: 36, borderRadius: 12,
    backgroundColor: '#FEE2E2', alignItems: 'center', justifyContent: 'center',
    flexShrink: 0,
  },
  errorTexts: { flex: 1 },
  errorTitle: { fontSize: 14, fontWeight: '700', color: '#B91C1C', lineHeight: 20 },
  errorDetail: { fontSize: 12, color: '#DC2626', marginTop: 2, lineHeight: 17 },
  errorAction: {
    alignSelf: 'center',
    backgroundColor: colors.error, borderRadius: radius.full,
    paddingHorizontal: 10, paddingVertical: 5,
  },
  errorActionText: { fontSize: 12, fontWeight: '700', color: '#fff' },
  errorClose: { padding: 2, alignSelf: 'flex-start' },

  // Inputs
  label: { fontSize: 15, fontWeight: '700', color: colors.darkMid, marginBottom: 8, marginTop: 4 },
  inputWrapper: {
    flexDirection: 'row', alignItems: 'center',
    borderWidth: 2, borderColor: colors.border,
    borderRadius: radius.md, backgroundColor: colors.white,
    marginBottom: 18, paddingHorizontal: 12, minHeight: 54,
  },
  inputWrapperFocused: { borderColor: colors.primary, backgroundColor: '#FAFFFE' },
  inputWrapperError: { borderColor: colors.error, backgroundColor: '#FFF5F5' },
  inputIcon: { marginRight: 8 },
  input: {
    ...inputStyle, flex: 1, borderWidth: 0,
    padding: 12, paddingHorizontal: 0, marginBottom: 0,
    fontSize: 16, color: colors.dark,
  },
  inputFlex: { flex: 1 },
  eyeBtn: { padding: 4 },

  loginButton: {
    marginTop: 8, marginBottom: 20,
  },
  registerButton: { alignItems: 'center', paddingVertical: 8 },
  registerText: { fontSize: 15, color: colors.gray },
  registerLink: { color: colors.primary, fontWeight: '700' },
  footerSpacing: { marginTop: 16 },
});
