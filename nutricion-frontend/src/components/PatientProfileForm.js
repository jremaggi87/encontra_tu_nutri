import React from 'react';
import { Text, TextInput, TouchableOpacity, View } from 'react-native';
import {
  DIETARY_PREFERENCE_OPTIONS,
  SPECIALTY_OPTIONS,
} from '../services/profileOptions';

export default function PatientProfileForm({ form, setForm, styles }) {
  return (
    <>
      <Text style={styles.label}>Teléfono</Text>
      <TextInput
        style={styles.input}
        value={form.phone}
        onChangeText={(value) => setForm((prev) => ({ ...prev, phone: value }))}
        keyboardType="phone-pad"
      />

      <Text style={styles.label}>Preferencias alimentarias</Text>
      <View style={styles.optionsWrap}>
        {DIETARY_PREFERENCE_OPTIONS.map((option) => {
          const selected = form.dietaryPreferences.includes(option);
          return (
            <TouchableOpacity
              key={option}
              style={[styles.optionChip, selected && styles.optionChipActive]}
              onPress={() =>
                setForm((prev) => ({
                  ...prev,
                  dietaryPreferences: prev.dietaryPreferences.includes(option)
                    ? prev.dietaryPreferences.filter((item) => item !== option)
                    : [...prev.dietaryPreferences, option],
                }))
              }
            >
              <Text style={[styles.optionChipText, selected && styles.optionChipTextActive]}>
                {option}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <Text style={styles.label}>Enfermedades</Text>
      <TextInput
        style={styles.input}
        value={form.diseases}
        onChangeText={(value) => setForm((prev) => ({ ...prev, diseases: value }))}
      />

      <Text style={styles.label}>Qué buscás</Text>
      <View style={styles.optionsWrap}>
        {SPECIALTY_OPTIONS.map((option) => {
          const selected = form.searchGoal === option;
          return (
            <TouchableOpacity
              key={option}
              style={[styles.optionChip, selected && styles.optionChipActive]}
              onPress={() => setForm((prev) => ({ ...prev, searchGoal: option }))}
            >
              <Text style={[styles.optionChipText, selected && styles.optionChipTextActive]}>
                {option}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </>
  );
}
