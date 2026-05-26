// App.js - Navegación entre pantallas
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  View,
  Image,
  Text,
} from 'react-native';
import {
  DarkTheme as NavigationDarkTheme,
  DefaultTheme as NavigationDefaultTheme,
  NavigationContainer,
  createNavigationContainerRef,
} from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { registerForPushNotificationsAsync, setupNotificationListeners } from './src/services/notificationsService';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import HomeScreen from './src/screens/HomeScreen';
import LoginScreen from './src/screens/LoginScreen';
import RegisterScreen from './src/screens/RegisterScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import DiscoverScreen from './src/screens/DiscoverScreen';
import InvitationsScreen from './src/screens/InvitationsScreen';
import ConversationsScreen from './src/screens/ConversationsScreen';
import ChatScreen from './src/screens/ChatScreen';
import AuthenticatedHomeScreen from './src/screens/AuthenticatedHomeScreen';
import MenuScreen from './src/screens/MenuScreen';
import NutritionistsMapScreen from './src/screens/NutritionistsMapScreen';
import NutritionistDetailScreen from './src/screens/NutritionistDetailScreen';
import ScheduleAppointmentScreen from './src/screens/ScheduleAppointmentScreen';
import AppointmentsScreen from './src/screens/AppointmentsScreen';
import RescheduleAppointmentScreen from './src/screens/RescheduleAppointmentScreen';
import NutritionistAvailabilityScreen from './src/screens/NutritionistAvailabilityScreen';
import NotificationsScreen from './src/screens/NotificationsScreen';
import MyNutritionistsScreen from './src/screens/MyNutritionistsScreen';
import RecommendedNutritionistsScreen from './src/screens/RecommendedNutritionistsScreen';
import NutritionistPatientsScreen from './src/screens/NutritionistPatientsScreen';
import NutritionistPatientWorkspaceScreen from './src/screens/NutritionistPatientWorkspaceScreen';
import InventoryScreen from './src/screens/InventoryScreen';
import PatientPlansRecipesScreen from './src/screens/PatientPlansRecipesScreen';
import FindMyNutriScreen from './src/screens/FindMyNutriScreen';
import NutritionalEducationScreen from './src/screens/NutritionalEducationScreen';
import FoodGuidesScreen from './src/screens/FoodGuidesScreen';
import NutritionTipsScreen from './src/screens/NutritionTipsScreen';
import OtherAppsScreen from './src/screens/OtherAppsScreen';
import AnamnesisFormScreen from './src/screens/AnamnesisFormScreen';
import NutritionistRatingScreen from './src/screens/NutritionistRatingScreen';
import NutritionistEducationMaterialsScreen from './src/screens/NutritionistEducationMaterialsScreen';
import PatientEducationMaterialsScreen from './src/screens/PatientEducationMaterialsScreen';
import NutritionistContentLibraryScreen from './src/screens/NutritionistContentLibraryScreen';
import NutritionistModulesScreen from './src/screens/NutritionistModulesScreen';
import NutritionistProductFeedbackScreen from './src/screens/NutritionistProductFeedbackScreen';
import NutritionistFinanceScreen from './src/screens/NutritionistFinanceScreen';
import NutritionistToolsScreen from './src/screens/NutritionistToolsScreen';
import NutritionistSubscriptionScreen from './src/screens/NutritionistSubscriptionScreen';
import NutritionistReminderSettingsScreen from './src/screens/NutritionistReminderSettingsScreen';
import ConsultorioMarketplaceScreen from './src/screens/ConsultorioMarketplaceScreen';
import ConsultorioMyListingsScreen from './src/screens/ConsultorioMyListingsScreen';
import ConsultorioPublishScreen from './src/screens/ConsultorioPublishScreen';
import FoodLogScreen from './src/screens/FoodLogScreen';
import LabResultsScreen from './src/screens/LabResultsScreen';
import PatientFoodLogScreen from './src/screens/PatientFoodLogScreen';
import WeightLogScreen from './src/screens/WeightLogScreen';
import StatsScreen from './src/screens/StatsScreen';
import RemindersScreen from './src/screens/RemindersScreen';
import MealPlanScreen from './src/screens/MealPlanScreen';
import AchievementsScreen from './src/screens/AchievementsScreen';
import HelpScreen from './src/screens/HelpScreen';
import {
  clearStoredSessionUser,
  getStoredSessionUser,
  storeSessionUser,
} from './src/services/sessionStorage';
import { setAuthToken, setRefreshToken, setTokenCallbacks } from './src/services/api';
import { getThemeColors } from './src/theme';
import ToastHost from './src/components/ui/ToastHost';
import { AppThemeProvider, useAppTheme } from './src/components/theme/AppThemeProvider';

const Stack = createStackNavigator();
const navigationRef = createNavigationContainerRef();

function AppShell() {
  const { resolvedTheme, isDark } = useAppTheme();
  const themeColors = useMemo(() => getThemeColors(resolvedTheme), [resolvedTheme]);
  const gradientColors = useMemo(
    () => [themeColors.primary, themeColors.primaryDark],
    [themeColors.primary, themeColors.primaryDark]
  );
  const navigationTheme = useMemo(
    () => ({
      ...(isDark ? NavigationDarkTheme : NavigationDefaultTheme),
      colors: {
        ...(isDark ? NavigationDarkTheme.colors : NavigationDefaultTheme.colors),
        primary: themeColors.primary,
        background: themeColors.background,
        card: themeColors.white,
        text: themeColors.dark,
        border: themeColors.border,
        notification: themeColors.accent,
      },
    }),
    [isDark, themeColors]
  );

  const [sessionUser, setSessionUser] = useState(null);
  const [isBootstrapping, setIsBootstrapping] = useState(true);
  const sessionUserRef = useRef(null);

  useEffect(() => {
    setTokenCallbacks({
      onTokenRefreshed: async (newAccessToken, newRefreshToken) => {
        setAuthToken(newAccessToken);
        setRefreshToken(newRefreshToken);
        const current = sessionUserRef.current;
        if (current) {
          const updated = { ...current, accessToken: newAccessToken, refreshToken: newRefreshToken };
          sessionUserRef.current = updated;
          setSessionUser(updated);
          await storeSessionUser(updated);
        }
      },
      onSessionExpired: async () => {
        setAuthToken(null);
        setRefreshToken(null);
        setSessionUser(null);
        sessionUserRef.current = null;
        await clearStoredSessionUser();
      },
    });
  }, []);

  useEffect(() => {
    const restoreSession = async () => {
      const storedUser = await getStoredSessionUser();
      if (storedUser) {
        // Ignore legacy sessions stored before JWT auth integration.
        if (!storedUser.accessToken) {
          setAuthToken(null);
          setRefreshToken(null);
          await clearStoredSessionUser();
        } else {
          setSessionUser(storedUser);
          sessionUserRef.current = storedUser;
          setAuthToken(storedUser.accessToken);
          setRefreshToken(storedUser.refreshToken || null);
          registerForPushNotificationsAsync(storedUser.id);
        }
      }
      setIsBootstrapping(false);
    };
    restoreSession();
  }, []);

  useEffect(() => setupNotificationListeners(navigationRef), []);

  const handleLoginSuccess = async (user, accessToken, refreshToken) => {
    if (!accessToken) {
      setAuthToken(null);
      setRefreshToken(null);
      setSessionUser(null);
      await clearStoredSessionUser();
      return;
    }

    const userWithToken = { ...user, accessToken, refreshToken: refreshToken || null };
    setSessionUser(userWithToken);
    sessionUserRef.current = userWithToken;
    setAuthToken(accessToken);
    setRefreshToken(refreshToken || null);
    await storeSessionUser(userWithToken);
    registerForPushNotificationsAsync(user.id);
  };

  const handleProfileUpdated = async (user) => {
    const userWithToken = { ...user, accessToken: sessionUser?.accessToken || null, refreshToken: sessionUser?.refreshToken || null };
    setSessionUser(userWithToken);
    await storeSessionUser(userWithToken);
  };

  const handleLogout = async () => {
    setAuthToken(null);
    setRefreshToken(null);
    setSessionUser(null);
    await clearStoredSessionUser();
  };

  const authScreenOptions = ({ navigation, route }) => ({
    headerBackground: () => (
      <LinearGradient
        colors={gradientColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={{ flex: 1 }}
      />
    ),
    headerTitleStyle: styles.headerTitle,
    headerTintColor: '#fff',
    headerLeft: () => (
      <View style={styles.headerLeftActions}>
        {navigation.canGoBack() && (
          <Pressable
            onPress={() => navigation.goBack()}
            style={styles.iconButton}
            accessibilityRole="button"
            accessibilityLabel="Volver"
          >
            <Ionicons name="chevron-back" size={24} color="#fff" />
          </Pressable>
        )}
        <Pressable
          onPress={() => navigation.navigate('Dashboard')}
          style={styles.iconButton}
          accessibilityRole="button"
          accessibilityLabel="Ir al inicio"
        >
          <Ionicons name="home-outline" size={20} color="#fff" />
        </Pressable>
      </View>
    ),
    headerRight:
      route.name === 'Menu' ||
      route.name === 'Chat' ||
      route.name === 'Notifications' ||
      route.name === 'Profile' ||
      route.name === 'Conversations'
        ? undefined
        : () => (
            <View style={styles.headerActions}>
              <Pressable
                onPress={() => navigation.navigate('Profile')}
                style={styles.profileButton}
                accessibilityRole="button"
                accessibilityLabel="Abrir perfil"
              >
                {sessionUser?.photoUrl ? (
                  <Image source={{ uri: sessionUser.photoUrl }} style={styles.profileThumb} />
                ) : (
                  <Ionicons name="person" size={18} color="#fff" />
                )}
              </Pressable>
              <Pressable
                onPress={() => navigation.navigate('Conversations')}
                style={styles.iconButton}
                accessibilityRole="button"
                accessibilityLabel="Abrir conversaciones"
              >
                <Ionicons name="chatbubble-ellipses" size={20} color="#fff" />
              </Pressable>
              <Pressable
                onPress={() => navigation.navigate('Notifications')}
                style={styles.iconButton}
                accessibilityRole="button"
                accessibilityLabel="Abrir notificaciones"
              >
                <Ionicons name="notifications" size={20} color="#fff" />
              </Pressable>
              <Pressable
                onPress={() => navigation.navigate('Menu')}
                style={styles.iconButton}
                accessibilityRole="button"
                accessibilityLabel="Abrir menú"
              >
                <Ionicons name="menu" size={22} color="#fff" />
              </Pressable>
            </View>
          ),
  });

  if (isBootstrapping) {
    return (
      <View style={styles.loadingContainer}>
        <LinearGradient
          colors={gradientColors}
          style={StyleSheet.absoluteFill}
        />
        <ActivityIndicator size="large" color="#fff" />
        <Text style={styles.loadingText}>NutriMatch</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: themeColors.background }}>
      <NavigationContainer ref={navigationRef} theme={navigationTheme}>
        <Stack.Navigator screenOptions={sessionUser ? authScreenOptions : undefined}>
        {sessionUser ? (
          <>
            <Stack.Screen
              name="Dashboard"
              options={{ title: 'NutriMatch', headerLeft: () => null }}
            >
              {(props) => <AuthenticatedHomeScreen {...props} user={sessionUser} />}
            </Stack.Screen>

            <Stack.Screen name="Profile" options={{ title: 'Mi Perfil' }}>
              {(props) => (
                <ProfileScreen
                  {...props}
                  user={sessionUser}
                  onProfileUpdated={handleProfileUpdated}
                  onLogout={handleLogout}
                />
              )}
            </Stack.Screen>

            <Stack.Screen name="Discover" options={{ title: 'Buscar Nutricionistas' }}>
              {(props) => <DiscoverScreen {...props} user={sessionUser} />}
            </Stack.Screen>

            <Stack.Screen name="FindMyNutri" options={{ title: 'Encontrar mi Nutri' }}>
              {(props) => <FindMyNutriScreen {...props} user={sessionUser} />}
            </Stack.Screen>

            <Stack.Screen name="NutritionistsMap" options={{ title: 'Mapa' }}>
              {(props) => <NutritionistsMapScreen {...props} user={sessionUser} />}
            </Stack.Screen>

            <Stack.Screen name="NutritionistDetail" options={{ title: 'Perfil Nutricionista' }}>
              {(props) => <NutritionistDetailScreen {...props} user={sessionUser} />}
            </Stack.Screen>

            <Stack.Screen name="Invitations" options={{ title: 'Invitaciones' }}>
              {(props) => <InvitationsScreen {...props} user={sessionUser} />}
            </Stack.Screen>

            <Stack.Screen name="Conversations" options={{ title: 'Conversaciones' }}>
              {(props) => <ConversationsScreen {...props} user={sessionUser} />}
            </Stack.Screen>

            <Stack.Screen name="MyNutritionists" options={{ title: 'Mis Nutricionistas' }}>
              {(props) => <MyNutritionistsScreen {...props} user={sessionUser} />}
            </Stack.Screen>

            <Stack.Screen name="RecommendedNutritionists" options={{ title: 'Match Ideal' }}>
              {(props) => <RecommendedNutritionistsScreen {...props} user={sessionUser} />}
            </Stack.Screen>

            <Stack.Screen name="ScheduleAppointment" options={{ title: 'Reservar Turno' }}>
              {(props) => <ScheduleAppointmentScreen {...props} user={sessionUser} />}
            </Stack.Screen>

            <Stack.Screen name="Appointments" options={{ title: 'Mis Turnos' }}>
              {(props) => <AppointmentsScreen {...props} user={sessionUser} />}
            </Stack.Screen>

            <Stack.Screen name="RescheduleAppointment" options={{ title: 'Reprogramar Turno' }}>
              {(props) => <RescheduleAppointmentScreen {...props} user={sessionUser} />}
            </Stack.Screen>

            <Stack.Screen name="NutritionistAvailability" options={{ title: 'Mi Disponibilidad' }}>
              {(props) => <NutritionistAvailabilityScreen {...props} user={sessionUser} />}
            </Stack.Screen>

            <Stack.Screen name="NutritionistPatients" options={{ title: 'Mis Pacientes' }}>
              {(props) => <NutritionistPatientsScreen {...props} user={sessionUser} />}
            </Stack.Screen>

            <Stack.Screen name="NutritionistPatientWorkspace" options={{ title: 'Historia Clínica' }}>
              {(props) => <NutritionistPatientWorkspaceScreen {...props} user={sessionUser} />}
            </Stack.Screen>

            <Stack.Screen name="FoodLog" options={{ title: 'Mis Registros' }}>
              {(props) => <FoodLogScreen {...props} user={sessionUser} />}
            </Stack.Screen>

            <Stack.Screen name="PatientFoodLog" options={{ title: 'Registro del paciente' }}>
              {(props) => <PatientFoodLogScreen {...props} user={sessionUser} />}
            </Stack.Screen>

            <Stack.Screen name="Inventory" options={{ title: 'Gestión de Insumos' }}>
              {(props) => <InventoryScreen {...props} user={sessionUser} />}
            </Stack.Screen>

            <Stack.Screen name="PatientPlansRecipes" options={{ title: 'Planes y Recetas' }}>
              {(props) => <PatientPlansRecipesScreen {...props} user={sessionUser} />}
            </Stack.Screen>

            <Stack.Screen name="Notifications" options={{ title: 'Notificaciones' }}>
              {(props) => <NotificationsScreen {...props} user={sessionUser} />}
            </Stack.Screen>

            <Stack.Screen name="Chat" options={{ title: 'Chat' }}>
              {(props) => <ChatScreen {...props} user={sessionUser} />}
            </Stack.Screen>

            <Stack.Screen name="NutritionalEducation" options={{ title: 'Educación Nutricional' }}>
              {(props) => <NutritionalEducationScreen {...props} />}
            </Stack.Screen>

            <Stack.Screen name="FoodGuides" options={{ title: 'Guías Alimentarias' }}>
              {(props) => <FoodGuidesScreen {...props} />}
            </Stack.Screen>

            <Stack.Screen name="NutritionTips" options={{ title: 'Tips de Nutrición' }}>
              {(props) => <NutritionTipsScreen {...props} />}
            </Stack.Screen>

            <Stack.Screen name="OtherApps" options={{ title: 'Nuestras Apps' }}>
              {(props) => <OtherAppsScreen {...props} />}
            </Stack.Screen>

            <Stack.Screen name="AnamnesisForm" options={{ title: 'Anamnesis Nutricional' }}>
              {(props) => <AnamnesisFormScreen {...props} user={sessionUser} />}
            </Stack.Screen>

            <Stack.Screen name="NutritionistRating" options={{ title: 'Calificar Nutricionista' }}>
              {(props) => <NutritionistRatingScreen {...props} user={sessionUser} />}
            </Stack.Screen>

            <Stack.Screen name="NutritionistEducationMaterials" options={{ title: 'Material educativo' }}>
              {(props) => <NutritionistEducationMaterialsScreen {...props} user={sessionUser} />}
            </Stack.Screen>

            <Stack.Screen name="NutritionistContentLibrary" options={{ title: 'Biblioteca clínica' }}>
              {(props) => <NutritionistContentLibraryScreen {...props} user={sessionUser} />}
            </Stack.Screen>

            <Stack.Screen name="NutritionistModules" options={{ title: 'Módulos de la app' }}>
              {(props) => <NutritionistModulesScreen {...props} user={sessionUser} />}
            </Stack.Screen>

            <Stack.Screen name="NutritionistProductFeedback" options={{ title: 'Sugerencias de app' }}>
              {(props) => <NutritionistProductFeedbackScreen {...props} user={sessionUser} />}
            </Stack.Screen>

            <Stack.Screen name="NutritionistFinance" options={{ title: 'Finanzas' }}>
              {(props) => <NutritionistFinanceScreen {...props} user={sessionUser} />}
            </Stack.Screen>

            <Stack.Screen name="NutritionistTools" options={{ title: 'Herramientas' }}>
              {(props) => <NutritionistToolsScreen {...props} user={sessionUser} />}
            </Stack.Screen>

            <Stack.Screen name="NutritionistSubscription" options={{ title: 'Suscripciones' }}>
              {(props) => <NutritionistSubscriptionScreen {...props} user={sessionUser} />}
            </Stack.Screen>

            <Stack.Screen name="NutritionistReminderSettings" options={{ title: 'Recordatorios' }}>
              {(props) => <NutritionistReminderSettingsScreen {...props} user={sessionUser} />}
            </Stack.Screen>

            <Stack.Screen name="ConsultorioMarketplace" options={{ title: 'Consultorios disponibles' }}>
              {(props) => <ConsultorioMarketplaceScreen {...props} user={sessionUser} />}
            </Stack.Screen>

            <Stack.Screen name="ConsultorioMyListings" options={{ title: 'Mis Consultorios' }}>
              {(props) => <ConsultorioMyListingsScreen {...props} user={sessionUser} />}
            </Stack.Screen>

            <Stack.Screen name="ConsultorioPublish" options={{ title: 'Publicar Consultorio' }}>
              {(props) => <ConsultorioPublishScreen {...props} user={sessionUser} />}
            </Stack.Screen>

            <Stack.Screen name="PatientEducationMaterials" options={{ title: 'Material educativo' }}>
              {(props) => <PatientEducationMaterialsScreen {...props} user={sessionUser} />}
            </Stack.Screen>

            <Stack.Screen name="WeightLog" options={{ title: 'Peso' }}>
              {(props) => <WeightLogScreen {...props} user={sessionUser} />}
            </Stack.Screen>

            <Stack.Screen name="Stats" options={{ title: 'Estadísticas' }}>
              {(props) => <StatsScreen {...props} user={sessionUser} />}
            </Stack.Screen>

            <Stack.Screen name="Reminders" options={{ title: 'Recordatorios' }}>
              {(props) => <RemindersScreen {...props} user={sessionUser} />}
            </Stack.Screen>

            <Stack.Screen name="MealPlan" options={{ title: 'Plan de comidas' }}>
              {(props) => <MealPlanScreen {...props} user={sessionUser} />}
            </Stack.Screen>

            <Stack.Screen name="LabResults" options={{ title: 'Análisis Clínicos' }}>
              {(props) => <LabResultsScreen {...props} user={sessionUser} />}
            </Stack.Screen>

            <Stack.Screen name="Achievements" options={{ title: 'Mis Logros' }}>
              {(props) => <AchievementsScreen {...props} user={sessionUser} />}
            </Stack.Screen>

            <Stack.Screen name="Help" options={{ title: 'Centro de ayuda' }}>
              {(props) => <HelpScreen {...props} user={sessionUser} />}
            </Stack.Screen>

            <Stack.Screen name="Menu" options={{ title: 'Menú' }}>
              {(props) => (
                <MenuScreen {...props} user={sessionUser} onLogout={handleLogout} />
              )}
            </Stack.Screen>
          </>
        ) : (
          <>
            <Stack.Screen
              name="Home"
              component={HomeScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="Login"
              options={{ title: 'Iniciar Sesión', headerBackTitle: 'Volver' }}
            >
              {(props) => (
                <LoginScreen {...props} onLoginSuccess={handleLoginSuccess} />
              )}
            </Stack.Screen>
            <Stack.Screen
              name="Register"
              component={RegisterScreen}
              options={{ title: 'Crear Cuenta', headerBackTitle: 'Volver' }}
            />
          </>
        )}
        </Stack.Navigator>
      </NavigationContainer>
      <ToastHost />
    </View>
  );
}

export default function App() {
  return (
    <AppThemeProvider>
      <AppShell />
    </AppThemeProvider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '800',
    marginTop: 16,
    letterSpacing: 0.5,
  },
  headerTitle: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 17,
  },
  headerLeftActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginLeft: 8,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginRight: 12,
  },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.5)',
  },
  profileThumb: {
    width: '100%',
    height: '100%',
  },
});
