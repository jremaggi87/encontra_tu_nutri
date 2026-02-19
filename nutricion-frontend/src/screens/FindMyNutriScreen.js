import React from 'react';
import { SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function FindMyNutriScreen({ navigation, user }) {
  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>Encontrar a mi nutri</Text>
      <Text style={styles.subtitle}>Explora opciones para elegir el mejor nutricionista</Text>

      <View style={styles.list}>
        <TouchableOpacity style={styles.card} onPress={() => navigation.navigate('Discover')}>
          <Text style={styles.cardTitle}>Buscar Nutricionista</Text>
          <Text style={styles.cardText}>Filtra por especialidad, ubicación y cobertura</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.card} onPress={() => navigation.navigate('NutritionistsMap')}>
          <Text style={styles.cardTitle}>Ver Mapa</Text>
          <Text style={styles.cardText}>Visualiza nutricionistas por zona y consultorio</Text>
        </TouchableOpacity>

        {user?.userType === 'patient' ? (
          <TouchableOpacity
            style={styles.card}
            onPress={() => navigation.navigate('RecommendedNutritionists')}
          >
            <Text style={styles.cardTitle}>Más Adecuado</Text>
            <Text style={styles.cardText}>Vista tipo Tinder con score de compatibilidad</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', padding: 16 },
  title: { fontSize: 28, fontWeight: '800', color: '#2E8B57', marginTop: 8 },
  subtitle: { marginTop: 6, color: '#5d6b63', marginBottom: 14 },
  list: { gap: 10 },
  card: {
    borderWidth: 1,
    borderColor: '#dfe6e1',
    borderRadius: 12,
    padding: 14,
    backgroundColor: '#f7fbf8',
  },
  cardTitle: { fontSize: 18, fontWeight: '700', color: '#1c6a42' },
  cardText: { marginTop: 4, color: '#4b5a52' },
});
