import { StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getThemeColors, radius } from '../../theme';
import { useAppTheme } from '../theme/AppThemeProvider';

export default function FormField({
  label,
  required = false,
  icon,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  autoCapitalize,
  secureTextEntry,
  onFocus,
  onBlur,
  focused = false,
  error = '',
  multiline = false,
  right,
  accessibilityLabel,
}) {
  const { resolvedTheme, isDark } = useAppTheme();
  const themeColors = getThemeColors(resolvedTheme);
  const focusedBackground = isDark ? '#11231F' : '#FAFFFE';
  const errorBackground = isDark ? '#3F1D1D' : '#FFF5F5';

  return (
    <View style={styles.wrap}>
      {label ? (
        <Text style={[styles.label, { color: themeColors.darkMid }]}>
          {label}
          {required ? <Text style={[styles.required, { color: themeColors.error }]}> *</Text> : null}
        </Text>
      ) : null}
      <View
        style={[
          styles.inputWrap,
          {
            borderColor: themeColors.border,
            backgroundColor: themeColors.white,
          },
          focused && [styles.focused, { borderColor: themeColors.primary, backgroundColor: focusedBackground }],
          error && [styles.error, { borderColor: themeColors.error, backgroundColor: errorBackground }],
        ]}
      >
        {icon ? (
          <Ionicons
            name={icon}
            size={18}
            color={error ? themeColors.error : focused ? themeColors.primary : themeColors.gray}
            style={styles.icon}
          />
        ) : null}
        <TextInput
          style={[styles.input, { color: themeColors.dark }, multiline && styles.inputMulti]}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={themeColors.grayMid}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          secureTextEntry={secureTextEntry}
          onFocus={onFocus}
          onBlur={onBlur}
          multiline={multiline}
          accessibilityLabel={accessibilityLabel || label}
        />
        {right}
      </View>
      {error ? <Text style={[styles.errorText, { color: themeColors.error }]}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: 14 },
  label: { fontSize: 14, fontWeight: '700', marginBottom: 6 },
  required: {},
  inputWrap: {
    minHeight: 52,
    borderWidth: 2,
    borderRadius: radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  focused: {},
  error: {},
  icon: { marginRight: 8 },
  input: { flex: 1, fontSize: 15, paddingVertical: 10 },
  inputMulti: { minHeight: 90, textAlignVertical: 'top' },
  errorText: { marginTop: 5, fontSize: 12, fontWeight: '600' },
});
