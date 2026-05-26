import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Platform, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { subscribeToFeedback } from '../../services/feedback';
import { radius, shadows } from '../../theme';
import { useAppTheme } from '../theme/AppThemeProvider';

const TYPE_CONFIG_LIGHT = {
  success: { bg: '#ECFDF5', border: '#86EFAC', text: '#065F46', icon: 'checkmark-circle' },
  error: { bg: '#FEF2F2', border: '#FECACA', text: '#991B1B', icon: 'alert-circle' },
  warning: { bg: '#FFFBEB', border: '#FDE68A', text: '#92400E', icon: 'warning' },
  info: { bg: '#EFF6FF', border: '#BFDBFE', text: '#1E40AF', icon: 'information-circle' },
};

const TYPE_CONFIG_DARK = {
  success: { bg: '#052E26', border: '#0F766E', text: '#6EE7B7', icon: 'checkmark-circle' },
  error: { bg: '#3F1D1D', border: '#7F1D1D', text: '#FCA5A5', icon: 'alert-circle' },
  warning: { bg: '#3F2A12', border: '#92400E', text: '#FCD34D', icon: 'warning' },
  info: { bg: '#1E293B', border: '#1D4ED8', text: '#93C5FD', icon: 'information-circle' },
};

export default function ToastHost() {
  const { isDark } = useAppTheme();
  const [toast, setToast] = useState(null);
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(18)).current;
  const canUseNativeDriver = Platform.OS !== 'web';

  useEffect(() => {
    const unsubscribe = subscribeToFeedback((event) => {
      setToast(event);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!toast) return undefined;

    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 180, useNativeDriver: canUseNativeDriver }),
      Animated.timing(translateY, { toValue: 0, duration: 180, useNativeDriver: canUseNativeDriver }),
    ]).start();

    const timeout = setTimeout(() => {
      Animated.parallel([
        Animated.timing(opacity, { toValue: 0, duration: 150, useNativeDriver: canUseNativeDriver }),
        Animated.timing(translateY, { toValue: 12, duration: 150, useNativeDriver: canUseNativeDriver }),
      ]).start(() => {
        setToast(null);
      });
    }, toast.duration);

    return () => clearTimeout(timeout);
  }, [canUseNativeDriver, toast, opacity, translateY]);

  const cfg = useMemo(() => {
    const map = isDark ? TYPE_CONFIG_DARK : TYPE_CONFIG_LIGHT;
    return map[toast?.type] || map.info;
  }, [isDark, toast?.type]);

  if (!toast) return null;

  return (
    <View pointerEvents="none" style={styles.wrapper}>
      <Animated.View
        style={[
          styles.toast,
          {
            backgroundColor: cfg.bg,
            borderColor: cfg.border,
            opacity,
            transform: [{ translateY }],
          },
        ]}
      >
        <Ionicons name={cfg.icon} size={18} color={cfg.text} style={styles.icon} />
        <View style={styles.content}>
          {toast.title ? <Text style={[styles.title, { color: cfg.text }]}>{toast.title}</Text> : null}
          {toast.message ? <Text style={[styles.message, { color: cfg.text }]}>{toast.message}</Text> : null}
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 22,
    alignItems: 'center',
    zIndex: 9999,
    elevation: 30,
  },
  toast: {
    width: '92%',
    maxWidth: 560,
    borderWidth: 1,
    borderRadius: radius.lg,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'flex-start',
    ...shadows.card,
  },
  icon: { marginTop: 1, marginRight: 8 },
  content: { flex: 1 },
  title: { fontSize: 13, fontWeight: '800', marginBottom: 2 },
  message: { fontSize: 12, lineHeight: 16 },
});
