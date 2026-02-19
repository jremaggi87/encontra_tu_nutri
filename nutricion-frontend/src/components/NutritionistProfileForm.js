import React from 'react';
import { Text, TextInput, TouchableOpacity, View } from 'react-native';
import { INSURANCE_OPTIONS } from '../services/insuranceOptions';
import {
  NUTRITIONIST_SERVICE_OPTIONS,
  SPECIALTY_OPTIONS,
} from '../services/profileOptions';

export default function NutritionistProfileForm({ form, setForm, styles }) {
  return (
    <>
      <Text style={styles.label}>Título</Text>
      <TextInput
        style={styles.input}
        value={form.degree}
        onChangeText={(value) => setForm((prev) => ({ ...prev, degree: value }))}
      />

      <Text style={styles.label}>Especialidad</Text>
      <View style={styles.optionsWrap}>
        {SPECIALTY_OPTIONS.map((option) => {
          const selected = form.specialty === option;
          return (
            <TouchableOpacity
              key={option}
              style={[styles.optionChip, selected && styles.optionChipActive]}
              onPress={() => setForm((prev) => ({ ...prev, specialty: option }))}
            >
              <Text style={[styles.optionChipText, selected && styles.optionChipTextActive]}>
                {option}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <Text style={styles.label}>Obra social / prepaga que atiende</Text>
      <View style={styles.optionsWrap}>
        {INSURANCE_OPTIONS.map((option) => {
          const selected = form.insuranceOptions.includes(option);
          return (
            <TouchableOpacity
              key={option}
              style={[styles.optionChip, selected && styles.optionChipActive]}
              onPress={() =>
                setForm((prev) => ({
                  ...prev,
                  insuranceOptions: prev.insuranceOptions.includes(option)
                    ? prev.insuranceOptions.filter((item) => item !== option)
                    : [...prev.insuranceOptions, option],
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

      <Text style={styles.label}>Servicios ofrecidos</Text>
      <View style={styles.optionsWrap}>
        {NUTRITIONIST_SERVICE_OPTIONS.map((option) => {
          const selected = form.servicesOffered.includes(option);
          return (
            <TouchableOpacity
              key={option}
              style={[styles.optionChip, selected && styles.optionChipActive]}
              onPress={() =>
                setForm((prev) => ({
                  ...prev,
                  servicesOffered: prev.servicesOffered.includes(option)
                    ? prev.servicesOffered.filter((item) => item !== option)
                    : [...prev.servicesOffered, option],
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

      <Text style={styles.label}>Precio de la consulta</Text>
      <TextInput
        style={styles.input}
        value={form.consultationPrice}
        onChangeText={(value) => setForm((prev) => ({ ...prev, consultationPrice: value }))}
        keyboardType="decimal-pad"
      />
    </>
  );
}
