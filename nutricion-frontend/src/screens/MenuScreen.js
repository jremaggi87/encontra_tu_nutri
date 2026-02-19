import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function MenuScreen({ navigation, user, onLogout }) {
  const options = [
    { label: 'Inicio', route: 'Dashboard' },
    { label: 'Encontrar a mi nutri', route: 'FindMyNutri' },
    { label: 'Mis Turnos', route: 'Appointments' },
    { label: 'Notificaciones', route: 'Notifications' },
    { label: 'Mi Perfil', route: 'Profile' },
    { label: 'Conversaciones', route: 'Conversations' },
    ...(user?.userType === 'patient'
      ? [
          { label: 'Mis Nutricionistas', route: 'MyNutritionists' },
          { label: 'Planes y Recetas', route: 'PatientPlansRecipes' },
        ]
      : []),
    ...(user?.userType === 'nutritionist'
      ? [
          { label: 'Invitaciones', route: 'Invitations' },
          { label: 'Mi Disponibilidad', route: 'NutritionistAvailability' },
          { label: 'Mis Pacientes', route: 'NutritionistPatients' },
          { label: 'Insumos', route: 'Inventory' },
        ]
      : []),
  ];

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Menú</Text>

      {options.map((option) => (
        <TouchableOpacity
          key={option.route}
          style={styles.item}
          onPress={() => {
            navigation.navigate(option.route);
          }}
        >
          <Text style={styles.itemText}>{option.label}</Text>
        </TouchableOpacity>
      ))}

      <TouchableOpacity
        style={[styles.item, styles.logoutItem]}
        onPress={onLogout}
      >
        <Text style={[styles.itemText, styles.logoutText]}>Cerrar sesión</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#2E8B57',
    marginTop: 20,
    marginBottom: 14,
  },
  item: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    padding: 14,
    marginBottom: 10,
  },
  itemText: {
    fontSize: 16,
    color: '#333',
    fontWeight: '600',
  },
  logoutItem: {
    borderColor: '#d9534f',
    marginTop: 20,
  },
  logoutText: {
    color: '#d9534f',
  },
});
