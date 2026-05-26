import React, { useEffect } from 'react';
import { Platform, Pressable, Text, TextInput, View } from 'react-native';
import {
  ACTIVITY_LEVEL_OPTIONS,
  COMMON_DISEASE_OPTIONS,
  DIETARY_PREFERENCE_OPTIONS,
  GENERAL_GOALS,
  GOALS_BY_SPECIALTY,
  SPECIALTY_OPTIONS,
} from '../services/profileOptions';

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

export default function PatientProfileForm({ form, setForm, styles }) {
  const currentGoals = GOALS_BY_SPECIALTY[form.searchGoal] || GENERAL_GOALS;

  // Clear treatmentGoal when specialty changes and current goal is no longer valid
  useEffect(() => {
    if (form.treatmentGoal && !currentGoals.includes(form.treatmentGoal)) {
      setForm((prev) => ({ ...prev, treatmentGoal: '' }));
    }
  }, [form.searchGoal]);

  const toggleDisease = (option) => {
    const current = form.diseases || '';
    const lines = current.split('\n').map((l) => l.trim()).filter(Boolean);
    const updated = lines.includes(option)
      ? lines.filter((l) => l !== option)
      : [...lines, option];
    // Preserve any custom text that isn't a preset option
    const customText = lines.filter((l) => !COMMON_DISEASE_OPTIONS.includes(l)).join('\n');
    const presets = updated.filter((l) => COMMON_DISEASE_OPTIONS.includes(l));
    const combined = [...presets, ...(customText ? [customText] : [])].join('\n');
    setForm((prev) => ({ ...prev, diseases: combined }));
  };

  const getCustomDiseaseText = () => {
    if (!form.diseases) return '';
    return form.diseases
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l && !COMMON_DISEASE_OPTIONS.includes(l))
      .join('\n');
  };

  const handleCustomDiseaseChange = (text) => {
    const current = form.diseases || '';
    const presets = current
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l && COMMON_DISEASE_OPTIONS.includes(l));
    const combined = [...presets, ...(text.trim() ? [text.trim()] : [])].join('\n');
    setForm((prev) => ({ ...prev, diseases: combined }));
  };

  const selectedDiseases = (form.diseases || '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  return (
    <>
      <Text style={styles.label}>Teléfono</Text>
      <TextInput
        style={styles.input}
        value={form.phone}
        onChangeText={(value) => setForm((prev) => ({ ...prev, phone: value }))}
        keyboardType="phone-pad"
        accessibilityLabel="Teléfono"
      />

      <Text style={styles.label}>Preferencias alimentarias</Text>
      <View style={styles.optionsWrap}>
        {DIETARY_PREFERENCE_OPTIONS.map((option) => {
          const selected = form.dietaryPreferences.includes(option);
          return (
            <OptionPressable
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
              accessibilityLabel={`Preferencia alimentaria: ${option}`}
            >
              <Text style={[styles.optionChipText, selected && styles.optionChipTextActive]}>
                {option}
              </Text>
            </OptionPressable>
          );
        })}
      </View>

      <Text style={styles.label}>Enfermedades / condiciones</Text>
      <View style={styles.optionsWrap}>
        {COMMON_DISEASE_OPTIONS.map((option) => {
          const selected = selectedDiseases.includes(option);
          return (
            <OptionPressable
              key={option}
              style={[styles.optionChip, selected && styles.optionChipActive]}
              onPress={() => toggleDisease(option)}
              accessibilityLabel={`Enfermedad: ${option}`}
            >
              <Text style={[styles.optionChipText, selected && styles.optionChipTextActive]}>
                {option}
              </Text>
            </OptionPressable>
          );
        })}
      </View>
      <TextInput
        style={[styles.input, { marginTop: 8 }]}
        value={getCustomDiseaseText()}
        onChangeText={handleCustomDiseaseChange}
        placeholder="Otras (escribí acá)"
        accessibilityLabel="Otras enfermedades"
        multiline
        numberOfLines={2}
      />

      <Text style={styles.label}>Qué buscás (especialidad)</Text>
      <View style={styles.optionsWrap}>
        {SPECIALTY_OPTIONS.map((option) => {
          const selected = form.searchGoal === option;
          return (
            <OptionPressable
              key={option}
              style={[styles.optionChip, selected && styles.optionChipActive]}
              onPress={() => setForm((prev) => ({ ...prev, searchGoal: option }))}
              accessibilityLabel={`Qué buscás: ${option}`}
            >
              <Text style={[styles.optionChipText, selected && styles.optionChipTextActive]}>
                {option}
              </Text>
            </OptionPressable>
          );
        })}
      </View>

      <Text style={styles.label}>Objetivo específico</Text>
      <View style={styles.optionsWrap}>
        {currentGoals.map((option) => {
          const selected = form.treatmentGoal === option;
          return (
            <OptionPressable
              key={option}
              style={[styles.optionChip, selected && styles.optionChipActive]}
              onPress={() =>
                setForm((prev) => ({
                  ...prev,
                  treatmentGoal: prev.treatmentGoal === option ? '' : option,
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

      <Text style={styles.label}>Nivel de actividad física</Text>
      <View style={styles.optionsWrap}>
        {ACTIVITY_LEVEL_OPTIONS.map((option) => {
          const selected = form.activityLevel === option.key;
          return (
            <OptionPressable
              key={option.key}
              style={[styles.optionChip, selected && styles.optionChipActive]}
              onPress={() =>
                setForm((prev) => ({
                  ...prev,
                  activityLevel: prev.activityLevel === option.key ? '' : option.key,
                }))
              }
              accessibilityLabel={`Nivel de actividad: ${option.label}`}
            >
              <Text style={[styles.optionChipText, selected && styles.optionChipTextActive]}>
                {option.label}
              </Text>
              <Text style={[styles.optionChipText, selected && styles.optionChipTextActive, { fontSize: 11, opacity: 0.75 }]}>
                {option.description}
              </Text>
            </OptionPressable>
          );
        })}
      </View>
    </>
  );
}
