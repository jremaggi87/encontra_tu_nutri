import { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ALL_INSURANCE_OPTIONS } from '../services/insuranceOptions';
import { radius } from '../theme';

/**
 * InsuranceSearch — searchable insurance input.
 *
 * Single mode (multi=false): value is a string, onChange(string).
 * Multi mode  (multi=true):  value is string[], onChange(string[]).
 *
 * The user can also type a value not in the list and confirm it with Return/blur.
 */
export default function InsuranceSearch({
  value,
  onChange,
  multi = false,
  placeholder,
  themeColors,
  isDark,
}) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);

  const selected = multi ? (Array.isArray(value) ? value : []) : null;
  const singleValue = multi ? '' : (value || '');

  const suggestions = (multi ? query : query || singleValue)
    ? ALL_INSURANCE_OPTIONS.filter((opt) => {
        const q = (multi ? query : query || singleValue).toLowerCase();
        return opt.toLowerCase().includes(q) && (multi ? !selected.includes(opt) : true);
      }).slice(0, 8)
    : [];

  const handleSelect = (opt) => {
    if (multi) {
      onChange([...selected, opt]);
      setQuery('');
    } else {
      onChange(opt);
      setQuery('');
    }
    setOpen(false);
  };

  const handleRemove = (opt) => {
    onChange(selected.filter((v) => v !== opt));
  };

  const handleBlur = () => {
    setTimeout(() => setOpen(false), 180);
    if (!multi && query.trim()) {
      onChange(query.trim());
      setQuery('');
    }
  };

  const inputStyle = [
    s.input,
    {
      borderColor: open ? themeColors.primary : themeColors.border,
      color: themeColors.dark,
      backgroundColor: isDark ? '#111827' : themeColors.background,
    },
  ];

  return (
    <View>
      {/* Tags row for multi mode */}
      {multi && selected.length > 0 ? (
        <View style={s.tagsRow}>
          {selected.map((opt) => (
            <View key={opt} style={[s.tag, { backgroundColor: themeColors.primaryLight, borderColor: themeColors.primary }]}>
              <Text style={[s.tagText, { color: themeColors.primary }]}>{opt}</Text>
              <Pressable
                onPress={() => handleRemove(opt)}
                style={s.tagRemove}
                accessibilityLabel={`Quitar ${opt}`}
              >
                <Ionicons name="close-circle" size={14} color={themeColors.primary} />
              </Pressable>
            </View>
          ))}
        </View>
      ) : null}

      {/* Search input — in single mode show current value when not editing */}
      <View style={[s.inputWrap, { borderColor: open ? themeColors.primary : themeColors.border, backgroundColor: isDark ? '#111827' : themeColors.background }]}>
        <Ionicons name="search-outline" size={15} color={themeColors.grayMid} style={{ marginRight: 6 }} />
        <TextInput
          style={[s.textInput, { color: themeColors.dark }]}
          value={multi ? query : (query || singleValue)}
          onChangeText={(t) => {
            setQuery(t);
            if (!multi) onChange('');
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={handleBlur}
          placeholder={placeholder || (multi ? 'Buscar y agregar...' : 'Buscar...')}
          placeholderTextColor={themeColors.grayMid}
          returnKeyType="done"
          onSubmitEditing={() => {
            if (query.trim()) {
              if (multi) {
                onChange([...selected, query.trim()]);
                setQuery('');
              } else {
                onChange(query.trim());
                setQuery('');
              }
              setOpen(false);
            }
          }}
        />
        {!multi && singleValue && !query ? (
          <Pressable onPress={() => { onChange(''); setQuery(''); }} accessibilityLabel="Limpiar">
            <Ionicons name="close-circle" size={16} color={themeColors.grayMid} />
          </Pressable>
        ) : null}
      </View>

      {/* Suggestions dropdown */}
      {open && suggestions.length > 0 ? (
        <View style={[s.dropdown, { backgroundColor: themeColors.white, borderColor: themeColors.border, zIndex: 999 }]}>
          <ScrollView keyboardShouldPersistTaps="handled" style={{ maxHeight: 200 }}>
            {suggestions.map((opt) => (
              <Pressable
                key={opt}
                onPress={() => handleSelect(opt)}
                style={({ pressed }) => [
                  s.suggestion,
                  { borderBottomColor: themeColors.border },
                  pressed && { backgroundColor: themeColors.primaryLight },
                  Platform.OS === 'web' ? { cursor: 'pointer' } : null,
                ]}
                accessibilityRole="button"
              >
                <Text style={[s.suggestionText, { color: themeColors.dark }]}>{opt}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  textInput: { flex: 1, fontSize: 15, paddingVertical: 10 },
  tagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 8 },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1.5,
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  tagText: { fontSize: 13, fontWeight: '600' },
  tagRemove: { padding: 2 },
  dropdown: {
    borderWidth: 1.5,
    borderTopWidth: 0,
    borderRadius: radius.md,
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
    overflow: 'hidden',
  },
  suggestion: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  suggestionText: { fontSize: 14 },
  // kept for compatibility
  input: {
    borderWidth: 1.5,
    borderRadius: radius.md,
    padding: 14,
    fontSize: 15,
  },
});
