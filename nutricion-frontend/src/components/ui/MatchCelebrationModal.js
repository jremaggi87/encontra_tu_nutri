import { useEffect, useRef } from 'react';
import { Animated, Modal, Pressable, StyleSheet, Text, View, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import PrimaryButton from './PrimaryButton';

const PARTICLES = [
  { left: '8%', delay: 0, size: 16 },
  { left: '22%', delay: 300, size: 12 },
  { left: '42%', delay: 100, size: 20 },
  { left: '60%', delay: 450, size: 14 },
  { left: '76%', delay: 200, size: 18 },
  { left: '90%', delay: 350, size: 11 },
];

function FloatingHeart({ left, delay, size }) {
  const yAnim = useRef(new Animated.Value(0)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let active = true;
    function run() {
      if (!active) return;
      yAnim.setValue(0);
      opacityAnim.setValue(0);
      Animated.sequence([
        Animated.delay(delay),
        Animated.parallel([
          Animated.timing(yAnim, { toValue: -240, duration: 2600, useNativeDriver: true }),
          Animated.sequence([
            Animated.timing(opacityAnim, { toValue: 0.9, duration: 350, useNativeDriver: true }),
            Animated.timing(opacityAnim, { toValue: 0, duration: 700, delay: 1500, useNativeDriver: true }),
          ]),
        ]),
      ]).start(() => run());
    }
    run();
    return () => { active = false; };
  }, [delay, opacityAnim, yAnim]);

  return (
    <Animated.View style={[styles.particle, { left, opacity: opacityAnim, transform: [{ translateY: yAnim }] }]}>
      <Ionicons name="heart" size={size} color="#FF6B8A" />
    </Animated.View>
  );
}

export default function MatchCelebrationModal({ visible, patientName, patientInitials, gradient, onGoToChat, onClose }) {
  const cardScaleAnim = useRef(new Animated.Value(0.6)).current;
  const overlayOpacityAnim = useRef(new Animated.Value(0)).current;
  const heartScaleAnim = useRef(new Animated.Value(1)).current;
  const contentFadeAnim = useRef(new Animated.Value(0)).current;
  const heartPulseLoop = useRef(null);

  useEffect(() => {
    if (!visible) {
      heartPulseLoop.current?.stop();
      return;
    }
    cardScaleAnim.setValue(0.6);
    overlayOpacityAnim.setValue(0);
    contentFadeAnim.setValue(0);
    heartScaleAnim.setValue(1);

    Animated.parallel([
      Animated.spring(cardScaleAnim, { toValue: 1, tension: 65, friction: 7, useNativeDriver: true }),
      Animated.timing(overlayOpacityAnim, { toValue: 1, duration: 220, useNativeDriver: true }),
    ]).start(() => {
      Animated.timing(contentFadeAnim, { toValue: 1, duration: 380, useNativeDriver: true }).start();

      heartPulseLoop.current = Animated.loop(
        Animated.sequence([
          Animated.timing(heartScaleAnim, { toValue: 1.22, duration: 560, useNativeDriver: true }),
          Animated.timing(heartScaleAnim, { toValue: 1, duration: 560, useNativeDriver: true }),
        ])
      );
      heartPulseLoop.current.start();
    });

    return () => heartPulseLoop.current?.stop();
  }, [visible, cardScaleAnim, overlayOpacityAnim, contentFadeAnim, heartScaleAnim]);

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <Animated.View style={[styles.overlay, { opacity: overlayOpacityAnim }]}>
        {PARTICLES.map((p, i) => (
          <FloatingHeart key={i} left={p.left} delay={p.delay} size={p.size} />
        ))}

        <Animated.View style={[styles.card, { transform: [{ scale: cardScaleAnim }] }]}>
          <Animated.View style={[styles.heartWrap, { transform: [{ scale: heartScaleAnim }] }]}>
            <Ionicons name="heart" size={56} color="#FF4D79" />
          </Animated.View>

          <Text style={styles.title}>¡Es un match!</Text>

          <LinearGradient
            colors={gradient || ['#EC4899', '#BE185D']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.avatar}
          >
            <Text style={styles.initial}>{patientInitials || 'P'}</Text>
          </LinearGradient>

          <Animated.View style={[styles.textWrap, { opacity: contentFadeAnim }]}>
            <Text style={styles.patientName}>{patientName || 'Paciente'}</Text>
            <Text style={styles.subtitle}>Ya pueden comenzar su primera consulta juntos.</Text>
          </Animated.View>

          <Animated.View style={[styles.btns, { opacity: contentFadeAnim }]}>
            <PrimaryButton
              label="Ir al chat"
              onPress={onGoToChat}
              icon={<Ionicons name="chatbubble-outline" size={16} color="#fff" />}
              gradient={['#FF4D79', '#C01860']}
            />
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Cerrar"
              style={({ pressed }) => [styles.skipBtn, pressed && styles.skipPressed]}
            >
              <Text style={styles.skipText}>Ahora no</Text>
            </Pressable>
          </Animated.View>

          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Cerrar modal"
            style={({ pressed }) => [styles.closeBtn, pressed && styles.skipPressed, Platform.OS === 'web' && { cursor: 'pointer' }]}
          >
            <Ionicons name="close" size={20} color="#9CA3AF" />
          </Pressable>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.78)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  particle: {
    position: 'absolute',
    bottom: 0,
  },

  card: {
    backgroundColor: '#fff',
    borderRadius: 28,
    paddingHorizontal: 28,
    paddingTop: 36,
    paddingBottom: 28,
    alignItems: 'center',
    width: '88%',
    maxWidth: 380,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.35,
    shadowRadius: 48,
    elevation: 24,
  },
  closeBtn: {
    position: 'absolute',
    top: 14,
    right: 14,
    padding: 6,
    borderRadius: 20,
  },
  skipPressed: { opacity: 0.6 },

  heartWrap: { marginBottom: 6 },

  title: {
    fontSize: 30,
    fontWeight: '900',
    color: '#FF4D79',
    marginBottom: 18,
    letterSpacing: -0.5,
  },

  avatar: {
    width: 76,
    height: 76,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  initial: {
    fontSize: 32,
    fontWeight: '900',
    color: '#fff',
  },

  textWrap: { alignItems: 'center', marginBottom: 22 },
  patientName: { fontSize: 20, fontWeight: '800', color: '#111827', marginBottom: 6, textAlign: 'center' },
  subtitle: { fontSize: 14, color: '#6B7280', textAlign: 'center', lineHeight: 20 },

  btns: { width: '100%', gap: 10 },
  skipBtn: { alignItems: 'center', paddingVertical: 10 },
  skipText: { color: '#9CA3AF', fontSize: 14, fontWeight: '600' },
});
