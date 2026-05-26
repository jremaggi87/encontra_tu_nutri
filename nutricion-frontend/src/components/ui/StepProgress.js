import { StyleSheet, Text, View } from 'react-native';
import { colors, radius } from '../../theme';

export default function StepProgress({ current = 1, total = 3, label = '' }) {
  const safeTotal = Math.max(1, total);
  const safeCurrent = Math.min(Math.max(1, current), safeTotal);

  return (
    <View>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={styles.row}>
        {Array.from({ length: safeTotal }).map((_, i) => {
          const index = i + 1;
          const active = index <= safeCurrent;
          return <View key={String(index)} style={[styles.step, active && styles.stepActive]} />;
        })}
      </View>
      <Text style={styles.meta}>Paso {safeCurrent} de {safeTotal}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 12, fontWeight: '700', color: 'rgba(255,255,255,0.9)', marginBottom: 6, textAlign: 'center' },
  row: { flexDirection: 'row', gap: 6, justifyContent: 'center' },
  step: { width: 34, height: 6, borderRadius: radius.full, backgroundColor: 'rgba(255,255,255,0.25)' },
  stepActive: { backgroundColor: colors.white },
  meta: { marginTop: 6, fontSize: 11, color: 'rgba(255,255,255,0.85)', textAlign: 'center', fontWeight: '700' },
});
