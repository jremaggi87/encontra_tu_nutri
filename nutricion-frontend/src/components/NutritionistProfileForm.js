import React from 'react';
import { Platform, Pressable, Text, TextInput, View } from 'react-native';
import {
  ALL_TREATMENT_GOALS,
  NUTRITIONIST_SERVICE_OPTIONS,
  SPECIALTY_OPTIONS,
} from '../services/profileOptions';
import InsuranceSearch from './InsuranceSearch';

function OptionPressable({ style, children, ...props }) {
  return (
    <Pressable
      {...props}
      accessibilityRole="button"
      style={({ hovered, focused, pressed }) => [
        style,
        { minHeight: 44, justifyContent: 'center' },
        Platform.OS === 'web' ? { cursor: 'pointer' } : null,
        hovered ? { opacity: 0.96 } : null,
        focused ? { borderWidth: 2, borderColor: '#111827' } : null,
        pressed ? { opacity: 0.9, transform: [{ scale: 0.985 }] } : null,
      ]}
    >
      {children}
    </Pressable>
  );
}

export default function NutritionistProfileForm({ form, setForm, styles, themeColors, isDark }) {
  return (
    <>
      <Text style={styles.label}>Título</Text>
      <TextInput
        style={styles.input}
        value={form.degree}
        onChangeText={(value) => setForm((prev) => ({ ...prev, degree: value }))}
        accessibilityLabel="Título"
      />

      <Text style={styles.label}>Especialidad</Text>
      <View style={styles.optionsWrap}>
        {SPECIALTY_OPTIONS.map((option) => {
          const selected = form.specialty === option;
          return (
            <OptionPressable
              key={option}
              style={[styles.optionChip, selected && styles.optionChipActive]}
              onPress={() => setForm((prev) => ({ ...prev, specialty: option }))}
              accessibilityLabel={`Especialidad: ${option}`}
            >
              <Text style={[styles.optionChipText, selected && styles.optionChipTextActive]}>
                {option}
              </Text>
            </OptionPressable>
          );
        })}
      </View>

      <Text style={styles.label}>Objetivos que puedo atender</Text>
      <View style={styles.optionsWrap}>
        {ALL_TREATMENT_GOALS.map((option) => {
          const selected = (form.nutritionistGoals || []).includes(option);
          return (
            <OptionPressable
              key={option}
              style={[styles.optionChip, selected && styles.optionChipActive]}
              onPress={() =>
                setForm((prev) => ({
                  ...prev,
                  nutritionistGoals: (prev.nutritionistGoals || []).includes(option)
                    ? (prev.nutritionistGoals || []).filter((g) => g !== option)
                    : [...(prev.nutritionistGoals || []), option],
                }))
              }
              accessibilityLabel={`Objetivo: ${option}`}
            >
              <Text style={[styles.optionChipText, selected && styles.optionChipTextActive]}>
                {option}
              </Text>
            </OptionPressable>
          );
        })}
      </View>

      <Text style={styles.label}>Obra social / prepaga que atiende</Text>
      {themeColors ? (
        <InsuranceSearch
          value={form.insuranceOptions}
          onChange={(v) => setForm((prev) => ({ ...prev, insuranceOptions: v }))}
          multi
          placeholder="Buscar y agregar obra social..."
          themeColors={themeColors}
          isDark={isDark}
        />
      ) : null}

      <Text style={styles.label}>Servicios ofrecidos</Text>
      <View style={styles.optionsWrap}>
        {NUTRITIONIST_SERVICE_OPTIONS.map((option) => {
          const selected = form.servicesOffered.includes(option);
          return (
            <OptionPressable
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
              accessibilityLabel={`Servicio ofrecido: ${option}`}
            >
              <Text style={[styles.optionChipText, selected && styles.optionChipTextActive]}>
                {option}
              </Text>
            </OptionPressable>
          );
        })}
      </View>

      <Text style={styles.label}>Precio de la consulta</Text>
      <TextInput
        style={styles.input}
        value={form.consultationPrice}
        onChangeText={(value) => setForm((prev) => ({ ...prev, consultationPrice: value }))}
        keyboardType="decimal-pad"
        accessibilityLabel="Precio de la consulta"
      />
    </>
  );
}
