import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Dimensions,
  Image,
  PanResponder,
  Platform,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { apiRequest } from '../services/api';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const SWIPE_THRESHOLD = SCREEN_WIDTH * 0.24;
const SWIPE_OUT_DISTANCE = SCREEN_WIDTH * 1.15;

export default function RecommendedNutritionistsScreen({ user, navigation }) {
  const [recommendations, setRecommendations] = useState([]);
  const [index, setIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [isSwiping, setIsSwiping] = useState(false);
  const position = useRef(new Animated.ValueXY()).current;
  const webDragRef = useRef({
    active: false,
    startX: 0,
    lastDx: 0,
  });

  const current = useMemo(() => recommendations[index] || null, [recommendations, index]);
  const hasCards = recommendations.length > 0;

  const loadRecommendations = async () => {
    if (!user?.id || user?.userType !== 'patient') return;
    setIsLoading(true);
    try {
      const data = await apiRequest(`/nutritionists/recommendations/${user.id}`);
      setRecommendations(data.recommendations || []);
      setIndex(0);
      position.setValue({ x: 0, y: 0 });
    } catch (error) {
      Alert.alert(
        'Error',
        error instanceof Error ? error.message : 'No se pudieron cargar recomendaciones'
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadRecommendations();
  }, [user?.id, user?.userType]);

  useEffect(() => {
    position.setValue({ x: 0, y: 0 });
    setIsSwiping(false);
  }, [index, position]);

  const getPhotoUrl = (nutritionist) => {
    if (nutritionist?.photoUrl) return nutritionist.photoUrl;
    if (nutritionist?.photo_url) return nutritionist.photo_url;
    const safeName = encodeURIComponent(nutritionist?.name || 'Nutricionista');
    return `https://ui-avatars.com/api/?name=${safeName}&background=e8f5ee&color=1f5f3f&size=512`;
  };

  const goNext = () => {
    if (!hasCards) return;
    setIndex((prev) => (prev + 1) % recommendations.length);
  };

  const handleMatch = async ({ silent } = { silent: false }) => {
    if (!current?.nutritionist?.id) return true;
    try {
      await apiRequest('/matches/invite', {
        method: 'POST',
        body: JSON.stringify({
          patientId: user.id,
          nutritionistId: current.nutritionist.id,
        }),
      });
      if (!silent) Alert.alert('Listo', 'Invitación enviada al nutricionista');
      return true;
    } catch (error) {
      if (error?.status === 409) {
        if (!silent) {
          Alert.alert('Info', 'Ya habías enviado una invitación pendiente a este nutricionista.');
        }
        return true;
      }
      Alert.alert('Error', error instanceof Error ? error.message : 'No se pudo enviar match');
      return false;
    }
  };

  const resetPosition = () => {
    Animated.spring(position, {
      toValue: { x: 0, y: 0 },
      useNativeDriver: false,
      friction: 6,
    }).start();
  };

  const runSwipe = (direction) => {
    if (!current || isSwiping) return;
    setIsSwiping(true);
    const toX = direction === 'right' ? SWIPE_OUT_DISTANCE : -SWIPE_OUT_DISTANCE;

    Animated.timing(position, {
      toValue: { x: toX, y: 0 },
      duration: 180,
      useNativeDriver: false,
    }).start(async () => {
      let canAdvance = true;
      if (direction === 'right') {
        canAdvance = await handleMatch({ silent: true });
      }
      if (canAdvance) {
        goNext();
      } else {
        position.setValue({ x: 0, y: 0 });
        setIsSwiping(false);
      }
    });
  };

  const extractClientX = (event) => {
    const touchX = event?.nativeEvent?.touches?.[0]?.clientX;
    if (typeof touchX === 'number') return touchX;
    const changedTouchX = event?.nativeEvent?.changedTouches?.[0]?.clientX;
    if (typeof changedTouchX === 'number') return changedTouchX;
    const mouseX = event?.nativeEvent?.clientX;
    if (typeof mouseX === 'number') return mouseX;
    return null;
  };

  const startWebDrag = (event) => {
    if (Platform.OS !== 'web' || !current || isSwiping || isLoading) return;
    const clientX = extractClientX(event);
    if (clientX == null) return;
    webDragRef.current.active = true;
    webDragRef.current.startX = clientX;
    webDragRef.current.lastDx = 0;
  };

  const moveWebDrag = (clientX) => {
    if (Platform.OS !== 'web' || !webDragRef.current.active || !current || isSwiping || isLoading) return;
    const dx = clientX - webDragRef.current.startX;
    webDragRef.current.lastDx = dx;
    position.setValue({ x: dx, y: 0 });
  };

  const endWebDrag = () => {
    if (Platform.OS !== 'web' || !webDragRef.current.active) return;
    const dx = webDragRef.current.lastDx;
    webDragRef.current.active = false;
    webDragRef.current.lastDx = 0;
    if (dx > SWIPE_THRESHOLD) {
      runSwipe('right');
    } else if (dx < -SWIPE_THRESHOLD) {
      runSwipe('left');
    } else {
      resetPosition();
    }
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => !!current && !isSwiping && !isLoading,
      onStartShouldSetPanResponderCapture: () => !!current && !isSwiping && !isLoading,
      onMoveShouldSetPanResponder: (_, gesture) =>
        !!current && !isSwiping && !isLoading && Math.abs(gesture.dx) > 6,
      onMoveShouldSetPanResponderCapture: (_, gesture) =>
        !!current && !isSwiping && !isLoading && Math.abs(gesture.dx) > 4,
      onPanResponderGrant: () => {
        setIsSwiping(false);
      },
      onPanResponderMove: (_, gesture) => {
        if (!current || isSwiping || isLoading) return;
        position.setValue({ x: gesture.dx, y: gesture.dy * 0.08 });
      },
      onPanResponderRelease: (_, gesture) => {
        if (!current || isSwiping || isLoading) return;
        if (gesture.dx > SWIPE_THRESHOLD) {
          runSwipe('right');
        } else if (gesture.dx < -SWIPE_THRESHOLD) {
          runSwipe('left');
        } else {
          resetPosition();
        }
      },
      onPanResponderTerminate: () => {
        resetPosition();
      },
    })
  ).current;

  useEffect(() => {
    if (Platform.OS !== 'web') return undefined;

    const onMouseMove = (event) => {
      moveWebDrag(event.clientX);
    };

    const onMouseUp = () => {
      endWebDrag();
    };

    const onTouchMove = (event) => {
      if (webDragRef.current.active) {
        event.preventDefault();
      }
      const clientX = event.touches?.[0]?.clientX;
      if (typeof clientX === 'number') {
        moveWebDrag(clientX);
      }
    };

    const onTouchEnd = () => {
      endWebDrag();
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('touchend', onTouchEnd);

    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
    };
  }, [current, isLoading, isSwiping]);

  const rotate = position.x.interpolate({
    inputRange: [-SCREEN_WIDTH, 0, SCREEN_WIDTH],
    outputRange: ['-10deg', '0deg', '10deg'],
    extrapolate: 'clamp',
  });

  const likeOpacity = position.x.interpolate({
    inputRange: [0, SWIPE_THRESHOLD],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  const nopeOpacity = position.x.interpolate({
    inputRange: [-SWIPE_THRESHOLD, 0],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });

  const cardStyle = {
    transform: [{ translateX: position.x }, { translateY: position.y }, { rotate }],
  };
  const cardPanHandlers = Platform.OS === 'web' ? {} : panResponder.panHandlers;

  if (user?.userType !== 'patient') {
    return (
      <View style={styles.centered}>
        <Text style={styles.title}>Más Adecuado</Text>
        <Text style={styles.empty}>Esta sección está disponible solo para pacientes.</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>Más Adecuado</Text>
      <Text style={styles.subtitle}>Desliza derecha para match, izquierda para pasar</Text>

      {isLoading ? <Text style={styles.loading}>Cargando recomendaciones...</Text> : null}

      {current ? (
        <View style={styles.deck}>
          <Animated.View
            style={[styles.card, cardStyle]}
            {...cardPanHandlers}
            onMouseDown={Platform.OS === 'web' ? startWebDrag : undefined}
            onTouchStart={Platform.OS === 'web' ? startWebDrag : undefined}
          >
            <Image
              source={{ uri: getPhotoUrl(current.nutritionist) }}
              style={styles.photo}
              pointerEvents="none"
              draggable={false}
            />

            <Animated.View style={[styles.swipeBadgeLeft, { opacity: nopeOpacity }]}>
              <Text style={styles.swipeBadgeText}>PASAR</Text>
            </Animated.View>

            <Animated.View style={[styles.swipeBadgeRight, { opacity: likeOpacity }]}>
              <Text style={styles.swipeBadgeText}>MATCH</Text>
            </Animated.View>

            <View style={styles.cardContent}>
              <View style={styles.row}>
                <Text style={styles.name}>{current.nutritionist.name}</Text>
                <Text style={styles.score}>{current.compatibilityScore}%</Text>
              </View>

              <Text style={styles.detail}>{current.nutritionist.specialty || 'Sin especialidad'}</Text>
              <Text style={styles.detail}>{current.nutritionist.address || 'Sin dirección'}</Text>
              <Text style={styles.detail}>Distancia: {current.distanceKm ?? '-'} km</Text>

              <View style={styles.tagsRow}>
                <View style={styles.tag}>
                  <Text style={styles.tagText}>
                    OS: {current.compatibilityFactors?.acceptsPatientInsurance ? 'Compatible' : 'No compatible'}
                  </Text>
                </View>
                <View style={styles.tag}>
                  <Text style={styles.tagText}>
                    Objetivo: {current.compatibilityFactors?.specialtyMatch ? 'Coincide' : 'No coincide'}
                  </Text>
                </View>
              </View>
            </View>
          </Animated.View>
        </View>
      ) : (
        <Text style={styles.empty}>No hay recomendaciones para mostrar.</Text>
      )}

      <View style={styles.actions}>
        <TouchableOpacity style={[styles.actionBtn, styles.passBtn]} onPress={() => runSwipe('left')}>
          <Text style={styles.actionText}>← Pasar</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.actionBtn, styles.matchBtn]} onPress={() => runSwipe('right')}>
          <Text style={styles.actionText}>Match →</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity
        style={styles.detailBtn}
        disabled={!current}
        onPress={() => current && navigation.navigate('NutritionistDetail', { nutritionist: current.nutritionist })}
      >
        <Text style={styles.detailBtnText}>Ver detalle</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f7f9f8',
    padding: 16,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#f7f9f8',
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#2E8B57',
  },
  subtitle: {
    marginTop: 4,
    color: '#5d6b63',
    marginBottom: 10,
  },
  loading: {
    color: '#68736c',
    marginBottom: 10,
  },
  deck: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 460,
  },
  card: {
    width: '100%',
    maxWidth: 430,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#dce7e1',
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
    ...(Platform.OS === 'web'
      ? {
          cursor: 'grab',
          userSelect: 'none',
        }
      : null),
  },
  photo: {
    width: '100%',
    height: 320,
    backgroundColor: '#e8f0eb',
    ...(Platform.OS === 'web'
      ? {
          userSelect: 'none',
          WebkitUserDrag: 'none',
        }
      : null),
  },
  swipeBadgeLeft: {
    position: 'absolute',
    top: 18,
    left: 14,
    borderWidth: 2,
    borderColor: '#d64545',
    backgroundColor: '#fff4f4',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    transform: [{ rotate: '-14deg' }],
  },
  swipeBadgeRight: {
    position: 'absolute',
    top: 18,
    right: 14,
    borderWidth: 2,
    borderColor: '#2E8B57',
    backgroundColor: '#effaf3',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    transform: [{ rotate: '14deg' }],
  },
  swipeBadgeText: {
    fontWeight: '800',
    color: '#1c4b33',
    fontSize: 14,
  },
  cardContent: {
    padding: 14,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  name: {
    fontSize: 24,
    fontWeight: '800',
    color: '#174c31',
    flex: 1,
    marginRight: 8,
  },
  score: {
    fontSize: 19,
    fontWeight: '800',
    color: '#2E8B57',
  },
  detail: {
    marginTop: 5,
    color: '#384740',
    fontSize: 14,
  },
  tagsRow: {
    marginTop: 10,
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  tag: {
    backgroundColor: '#edf7f1',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: '#cfe6da',
  },
  tagText: {
    color: '#2d5a43',
    fontSize: 12,
    fontWeight: '600',
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  actionBtn: {
    flex: 1,
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: 'center',
  },
  passBtn: {
    backgroundColor: '#e95d5d',
  },
  matchBtn: {
    backgroundColor: '#2E8B57',
  },
  actionText: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 15,
  },
  detailBtn: {
    marginTop: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2E8B57',
    alignItems: 'center',
    paddingVertical: 11,
    backgroundColor: '#fff',
  },
  detailBtnText: {
    color: '#2E8B57',
    fontWeight: '800',
  },
  empty: {
    marginTop: 18,
    color: '#6a756e',
    textAlign: 'center',
  },
});
