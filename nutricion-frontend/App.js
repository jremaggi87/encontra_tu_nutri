// App.js - Navegación entre pantallas
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  View,
  TouchableOpacity,
  Text,
  Image,
} from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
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
import {
  clearStoredSessionUser,
  getStoredSessionUser,
  storeSessionUser,
} from './src/services/sessionStorage';

// Crear el navegador
const Stack = createStackNavigator();

export default function App() {
  const [sessionUser, setSessionUser] = useState(null);
  const [isBootstrapping, setIsBootstrapping] = useState(true);

  useEffect(() => {
    const restoreSession = async () => {
      const storedUser = await getStoredSessionUser();
      if (storedUser) {
        setSessionUser(storedUser);
      }
      setIsBootstrapping(false);
    };

    restoreSession();
  }, []);

  const handleLoginSuccess = async (user) => {
    setSessionUser(user);
    await storeSessionUser(user);
  };

  const handleProfileUpdated = async (user) => {
    setSessionUser(user);
    await storeSessionUser(user);
  };

  const handleLogout = async () => {
    setSessionUser(null);
    await clearStoredSessionUser();
  };

  const authScreenOptions = ({ navigation, route }) => ({
    headerRight:
      route.name === 'Menu' ||
      route.name === 'Chat' ||
      route.name === 'Notifications' ||
      route.name === 'Profile' ||
      route.name === 'Conversations'
        ? undefined
        : () => (
            <View style={styles.headerActions}>
              <TouchableOpacity
                onPress={() => navigation.navigate('Profile')}
                style={styles.profileButton}
              >
                {sessionUser?.photoUrl ? (
                  <Image source={{ uri: sessionUser.photoUrl }} style={styles.profileThumb} />
                ) : (
                  <Text style={styles.iconButtonText}>👤</Text>
                )}
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => navigation.navigate('Conversations')}
                style={styles.iconButton}
              >
                <Text style={styles.iconButtonText}>💬</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => navigation.navigate('Notifications')}
                style={styles.iconButton}
              >
                <Text style={styles.iconButtonText}>🔔</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => navigation.navigate('Menu')}
                style={styles.iconButton}
              >
                <Text style={styles.iconButtonText}>☰</Text>
              </TouchableOpacity>
            </View>
          ),
  });

  if (isBootstrapping) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2E8B57" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={sessionUser ? authScreenOptions : undefined}>
        {sessionUser ? (
          <>
            <Stack.Screen
              name="Dashboard"
              options={{
                title: 'Inicio',
                headerLeft: () => null,
              }}
            >
              {(props) => <AuthenticatedHomeScreen {...props} user={sessionUser} />}
            </Stack.Screen>

            <Stack.Screen
              name="Profile"
              options={{
                title: 'Mi Perfil',
              }}
            >
              {(props) => (
                <ProfileScreen
                  {...props}
                  user={sessionUser}
                  onProfileUpdated={handleProfileUpdated}
                  onLogout={handleLogout}
                />
              )}
            </Stack.Screen>

            <Stack.Screen
              name="Discover"
              options={{ title: 'Buscar Nutricionistas' }}
            >
              {(props) => <DiscoverScreen {...props} user={sessionUser} />}
            </Stack.Screen>

            <Stack.Screen
              name="FindMyNutri"
              options={{ title: 'Encontrar a mi nutri' }}
            >
              {(props) => <FindMyNutriScreen {...props} user={sessionUser} />}
            </Stack.Screen>

            <Stack.Screen
              name="NutritionistsMap"
              options={{ title: 'Mapa' }}
            >
              {(props) => <NutritionistsMapScreen {...props} user={sessionUser} />}
            </Stack.Screen>

            <Stack.Screen
              name="NutritionistDetail"
              options={{ title: 'Detalle Nutricionista' }}
            >
              {(props) => <NutritionistDetailScreen {...props} user={sessionUser} />}
            </Stack.Screen>

            <Stack.Screen
              name="Invitations"
              options={{ title: 'Invitaciones' }}
            >
              {(props) => <InvitationsScreen {...props} user={sessionUser} />}
            </Stack.Screen>

            <Stack.Screen
              name="Conversations"
              options={{ title: 'Conversaciones' }}
            >
              {(props) => <ConversationsScreen {...props} user={sessionUser} />}
            </Stack.Screen>

            <Stack.Screen
              name="MyNutritionists"
              options={{ title: 'Mis Nutricionistas' }}
            >
              {(props) => <MyNutritionistsScreen {...props} user={sessionUser} />}
            </Stack.Screen>

            <Stack.Screen
              name="RecommendedNutritionists"
              options={{ title: 'Más Adecuado' }}
            >
              {(props) => <RecommendedNutritionistsScreen {...props} user={sessionUser} />}
            </Stack.Screen>

            <Stack.Screen
              name="ScheduleAppointment"
              options={{ title: 'Pactar Turno' }}
            >
              {(props) => <ScheduleAppointmentScreen {...props} user={sessionUser} />}
            </Stack.Screen>

            <Stack.Screen
              name="Appointments"
              options={{ title: 'Mis Turnos' }}
            >
              {(props) => <AppointmentsScreen {...props} user={sessionUser} />}
            </Stack.Screen>

            <Stack.Screen
              name="RescheduleAppointment"
              options={{ title: 'Reprogramar Turno' }}
            >
              {(props) => <RescheduleAppointmentScreen {...props} user={sessionUser} />}
            </Stack.Screen>

            <Stack.Screen
              name="NutritionistAvailability"
              options={{ title: 'Mi Disponibilidad' }}
            >
              {(props) => <NutritionistAvailabilityScreen {...props} user={sessionUser} />}
            </Stack.Screen>

            <Stack.Screen
              name="NutritionistPatients"
              options={{ title: 'Mis Pacientes' }}
            >
              {(props) => <NutritionistPatientsScreen {...props} user={sessionUser} />}
            </Stack.Screen>

            <Stack.Screen
              name="NutritionistPatientWorkspace"
              options={{ title: 'Workspace Paciente' }}
            >
              {(props) => <NutritionistPatientWorkspaceScreen {...props} user={sessionUser} />}
            </Stack.Screen>

            <Stack.Screen
              name="Inventory"
              options={{ title: 'Insumos' }}
            >
              {(props) => <InventoryScreen {...props} user={sessionUser} />}
            </Stack.Screen>

            <Stack.Screen
              name="PatientPlansRecipes"
              options={{ title: 'Planes y Recetas' }}
            >
              {(props) => <PatientPlansRecipesScreen {...props} user={sessionUser} />}
            </Stack.Screen>

            <Stack.Screen
              name="Notifications"
              options={{ title: 'Notificaciones' }}
            >
              {(props) => <NotificationsScreen {...props} user={sessionUser} />}
            </Stack.Screen>

            <Stack.Screen
              name="Chat"
              options={{ title: 'Chat' }}
            >
              {(props) => <ChatScreen {...props} user={sessionUser} />}
            </Stack.Screen>

            <Stack.Screen
              name="Menu"
              options={{ title: 'Menú' }}
            >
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
              options={{
                title: 'NutriMatch',
                headerShown: false, // Oculta el header en Home
              }}
            />
            <Stack.Screen
              name="Login"
              options={{
                title: 'Iniciar Sesión',
                headerBackTitle: 'Volver', // Texto del botón de regreso
              }}
            >
              {(props) => (
                <LoginScreen {...props} onLoginSuccess={handleLoginSuccess} />
              )}
            </Stack.Screen>
            <Stack.Screen
              name="Register"
              component={RegisterScreen}
              options={{
                title: 'Crear Cuenta',
                headerBackTitle: 'Volver',
              }}
            />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  headerActions: {
    flexDirection: 'row',
    gap: 8,
    marginRight: 8,
  },
  iconButton: {
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#cfd8d2',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  profileButton: {
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#cfd8d2',
    borderRadius: 999,
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: '#fff',
  },
  profileThumb: {
    width: '100%',
    height: '100%',
  },
  iconButtonText: {
    fontSize: 18,
    color: '#2E8B57',
    fontWeight: '700',
  },
});
