import { Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

/**
 * Cross-platform date input.
 * - Web: renders an HTML <input type="date"> (native date picker)
 * - Mobile: styled TextInput with YYYY-MM-DD hint and calendar icon
 *
 * Props:
 *   value        string  YYYY-MM-DD
 *   onChange     fn(string) called with YYYY-MM-DD
 *   label        string  optional label above input
 *   min          string  YYYY-MM-DD  optional min date
 *   max          string  YYYY-MM-DD  optional max date
 *   placeholder  string  fallback placeholder
 *   themeColors  object
 *   style        ViewStyle  wraps the whole thing
 */
export default function DatePickerInput({
  value,
  onChange,
  label,
  min,
  max,
  placeholder = 'YYYY-MM-DD',
  themeColors,
  style,
}) {
  const today = new Date().toISOString().slice(0, 10);

  if (Platform.OS === 'web') {
    return (
      <View style={[styles.wrapper, style]}>
        {label ? <Text style={[styles.label, { color: themeColors?.gray }]}>{label}</Text> : null}
        <View style={[styles.webWrap, { borderColor: themeColors?.border, backgroundColor: themeColors?.background }]}>
          <Ionicons name="calendar-outline" size={15} color={themeColors?.grayMid} style={styles.icon} />
          {/* eslint-disable-next-line react-native/no-inline-styles */}
          <input
            type="date"
            value={value || ''}
            onChange={(e) => onChange(e.target.value)}
            min={min}
            max={max}
            placeholder={placeholder}
            style={{
              flex: 1,
              border: 'none',
              outline: 'none',
              background: 'transparent',
              color: themeColors?.dark || '#111827',
              fontSize: 14,
              fontFamily: 'inherit',
              paddingTop: 0,
              paddingBottom: 0,
              cursor: 'pointer',
            }}
          />
        </View>
      </View>
    );
  }

  // Mobile fallback — TextInput with YYYY-MM-DD format
  return (
    <View style={[styles.wrapper, style]}>
      {label ? <Text style={[styles.label, { color: themeColors?.gray }]}>{label}</Text> : null}
      <View style={[styles.mobileWrap, { borderColor: themeColors?.border, backgroundColor: themeColors?.background }]}>
        <Ionicons name="calendar-outline" size={15} color={themeColors?.grayMid} style={styles.icon} />
        <TextInput
          style={[styles.mobileInput, { color: themeColors?.dark }]}
          placeholder={placeholder}
          placeholderTextColor={themeColors?.grayMid}
          value={value || ''}
          onChangeText={onChange}
          keyboardType="numbers-and-punctuation"
          maxLength={10}
        />
        {!value && (
          <Pressable onPress={() => onChange(today)}>
            <Text style={[styles.todayBtn, { color: themeColors?.primary }]}>Hoy</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {},
  label: { fontSize: 12, fontWeight: '600', marginBottom: 4 },
  webWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 6,
  },
  mobileWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 10,
    gap: 6,
  },
  icon: { flexShrink: 0 },
  mobileInput: { flex: 1, fontSize: 14 },
  todayBtn: { fontSize: 12, fontWeight: '700', paddingHorizontal: 4 },
});
