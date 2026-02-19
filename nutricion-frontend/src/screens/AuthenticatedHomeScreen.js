import React from 'react';
import { SafeAreaView, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function AuthenticatedHomeScreen({ navigation, user }) {
  const quickActions = [
    ...(user?.userType === 'patient'
      ? [
          {
            key: 'find',
            title: 'Encontrar mi nutri',
            subtitle: 'Busqueda, mapa y match',
            icon: '🔎',
            route: 'FindMyNutri',
            color: '#fff5eb',
          },
          {
            key: 'my-nutris',
            title: 'Mis nutricionistas',
            subtitle: 'Agenda y conversaciones',
            icon: '🧑‍⚕️',
            route: 'MyNutritionists',
            color: '#edf8ff',
          },
          {
            key: 'plans-recipes',
            title: 'Planes y recetas',
            subtitle: 'Contenido recibido',
            icon: '📋',
            route: 'PatientPlansRecipes',
            color: '#f2fff3',
          },
        ]
      : []),
    {
      key: 'appointments',
      title: 'Mis turnos',
      subtitle: 'Gestionar agenda',
      icon: '📅',
      route: 'Appointments',
      color: '#fff8e8',
    },
    {
      key: 'profile',
      title: 'Mi perfil',
      subtitle: 'Datos personales',
      icon: '👤',
      route: 'Profile',
      color: '#eefcf6',
    },
    ...(user?.userType === 'nutritionist'
      ? [
          {
            key: 'invitations',
            title: 'Invitaciones',
            subtitle: 'Matches pendientes',
            icon: '❤️',
            route: 'Invitations',
            color: '#fff0f0',
          },
          {
            key: 'patients',
            title: 'Mis pacientes',
            subtitle: 'Historia y planes',
            icon: '🧾',
            route: 'NutritionistPatients',
            color: '#f3fff7',
          },
          {
            key: 'inventory',
            title: 'Insumos',
            subtitle: 'Stock y mínimos',
            icon: '📦',
            route: 'Inventory',
            color: '#fff6ed',
          },
        ]
      : []),
  ];

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.hero}>
        <Text style={styles.kicker}>Inicio</Text>
        <Text style={styles.title}>NutriMatch</Text>
        <Text style={styles.subtitle}>Hola, {user?.name || 'usuario'}</Text>
      </View>

      <ScrollView contentContainerStyle={styles.grid}>
        {quickActions.map((action) => (
          <TouchableOpacity
            key={action.key}
            style={[styles.tile, { backgroundColor: action.color }]}
            onPress={() => navigation.navigate(action.route)}
          >
            <View style={styles.iconChip}>
              <Text style={styles.icon}>{action.icon}</Text>
            </View>
            <Text style={styles.tileTitle}>{action.title}</Text>
            <Text style={styles.tileSubtitle}>{action.subtitle}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f7f9f8',
    paddingHorizontal: 16,
  },
  hero: {
    backgroundColor: '#ffffff',
    borderRadius: 18,
    marginTop: 14,
    marginBottom: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: '#ebefec',
  },
  kicker: {
    color: '#6d8475',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  title: {
    marginTop: 2,
    fontSize: 30,
    fontWeight: '800',
    color: '#2E8B57',
  },
  subtitle: {
    marginTop: 4,
    color: '#5b6a61',
    fontSize: 15,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingBottom: 22,
  },
  tile: {
    width: '48%',
    minHeight: 158,
    borderWidth: 1,
    borderColor: '#e8ede9',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 14,
    marginBottom: 13,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 1,
  },
  iconChip: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#ebefec',
    marginBottom: 10,
  },
  icon: {
    fontSize: 23,
  },
  tileTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1f5f3f',
  },
  tileSubtitle: {
    marginTop: 5,
    color: '#5a6b60',
    fontSize: 12,
    lineHeight: 16,
  },
});
