import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { apiRequest } from '../services/api';
import { showToast } from '../services/feedback';
import { getHttpErrorState } from '../services/httpErrors';
import WebLeafletMap from '../components/WebLeafletMap';
import { getThemeColors } from '../theme';
import { useAppTheme } from '../components/theme/AppThemeProvider';
import AppCard from '../components/ui/AppCard';
import EmptyState from '../components/ui/EmptyState';
import PrimaryButton from '../components/ui/PrimaryButton';
import ScreenErrorState from '../components/ui/ScreenErrorState';
import SectionHeader from '../components/ui/SectionHeader';

let MapView = null;
let Marker = null;
let Callout = null;

if (Platform.OS !== 'web') {
  const mapsLib = require('react-native-maps');
  MapView = mapsLib.default;
  Marker = mapsLib.Marker;
  Callout = mapsLib.Callout;
}

const DEFAULT_REGION = {
  latitude: -38.4161,
  longitude: -63.6167,
  latitudeDelta: 22,
  longitudeDelta: 22,
};

const buildClusters = (points, region) => {
  if (!region) return [];

  const safeLatDelta = Math.max(region.latitudeDelta, 0.0001);
  const safeLngDelta = Math.max(region.longitudeDelta, 0.0001);

  const latCell = Math.max(safeLatDelta / 10, 0.02);
  const lngCell = Math.max(safeLngDelta / 10, 0.02);

  const buckets = new Map();

  for (const item of points) {
    const lat = Number(item.latitude);
    const lng = Number(item.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;

    const latBucket = Math.floor(lat / latCell);
    const lngBucket = Math.floor(lng / lngCell);
    const key = `${latBucket}_${lngBucket}`;

    if (!buckets.has(key)) {
      buckets.set(key, {
        key,
        items: [],
        latSum: 0,
        lngSum: 0,
      });
    }

    const bucket = buckets.get(key);
    bucket.items.push(item);
    bucket.latSum += lat;
    bucket.lngSum += lng;
  }

  return Array.from(buckets.values()).map((bucket) => {
    const count = bucket.items.length;
    return {
      key: bucket.key,
      count,
      latitude: bucket.latSum / count,
      longitude: bucket.lngSum / count,
      items: bucket.items,
    };
  });
};

export default function NutritionistsMapScreen({ navigation, user }) {
  const { resolvedTheme, isDark } = useAppTheme();
  const themeColors = getThemeColors(resolvedTheme);
  const focusBorderColor = isDark ? themeColors.darkMid : '#111827';
  const mapRef = useRef(null);
  const hasFitOnceRef = useRef(false);

  const [nutritionists, setNutritionists] = useState([]);
  const [region, setRegion] = useState(DEFAULT_REGION);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState(null);

  const loadNutritionists = async () => {
    setIsLoading(true);
    try {
      setLoadError(null);
      const query =
        user?.userType === 'patient' && user?.id
          ? `?patientId=${encodeURIComponent(user.id)}`
          : '';
      const data = await apiRequest(`/nutritionists/search${query}`);
      setNutritionists(data.nutritionists || []);
    } catch (error) {
      setLoadError(getHttpErrorState(error, 'No se pudo cargar el mapa de nutricionistas'));
      showToast({
        type: 'error',
        title: 'No se pudo cargar el mapa',
        message: error instanceof Error ? error.message : 'Intentá nuevamente.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadNutritionists();
  }, []);

  const pointsWithCoords = useMemo(
    () =>
      nutritionists.filter(
        (item) => Number.isFinite(Number(item.latitude)) && Number.isFinite(Number(item.longitude))
      ),
    [nutritionists]
  );

  useEffect(() => {
    if (hasFitOnceRef.current) return;
    if (!mapRef.current) return;
    if (pointsWithCoords.length === 0) return;

    mapRef.current.fitToCoordinates(
      pointsWithCoords.map((item) => ({
        latitude: Number(item.latitude),
        longitude: Number(item.longitude),
      })),
      {
        edgePadding: { top: 60, right: 60, bottom: 60, left: 60 },
        animated: true,
      }
    );
    hasFitOnceRef.current = true;
  }, [pointsWithCoords]);

  const clusters = useMemo(
    () => buildClusters(pointsWithCoords, region),
    [pointsWithCoords, region]
  );

  const centerOnMyLocation = async () => {
    try {
      const Location = await import('expo-location');
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== 'granted') {
        showToast({
          type: 'warning',
          title: 'Permiso requerido',
          message: 'Debes habilitar ubicación para centrar el mapa.',
        });
        return;
      }

      const current = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      mapRef.current?.animateToRegion(
        {
          latitude: current.coords.latitude,
          longitude: current.coords.longitude,
          latitudeDelta: 0.2,
          longitudeDelta: 0.2,
        },
        350
      );
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Ubicación no disponible',
        message: 'Instalá expo-location (`npx expo install expo-location`) para usar esta función.',
      });
    }
  };

  const fitAllMarkers = () => {
    if (!mapRef.current || pointsWithCoords.length === 0) return;
    mapRef.current.fitToCoordinates(
      pointsWithCoords.map((item) => ({
        latitude: Number(item.latitude),
        longitude: Number(item.longitude),
      })),
      {
        edgePadding: { top: 60, right: 60, bottom: 60, left: 60 },
        animated: true,
      }
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: themeColors.background }]}>
      <SectionHeader title="Mapa de Nutricionistas" subtitle="Mapa real + clustering de pines" style={styles.header} />

      {loadError && !isLoading && pointsWithCoords.length === 0 ? (
        <ScreenErrorState
          title={loadError.title}
          description={loadError.description}
          icon={loadError.icon}
          retryLabel={loadError.retryLabel}
          onRetry={loadNutritionists}
          secondaryLabel="Volver al inicio"
          onSecondary={() => navigation.navigate('Dashboard')}
        />
      ) : Platform.OS === 'web' ? (
        <AppCard
          style={[
            styles.webFallback,
            {
              backgroundColor: themeColors.white,
              borderColor: themeColors.border,
              borderWidth: isDark ? 1 : 0,
            },
          ]}
        >
          <Text style={[styles.webFallbackTitle, { color: themeColors.gray }]}>Mapa web interactivo (OpenStreetMap + Leaflet)</Text>
          <View style={styles.webMapContainer}>
            <WebLeafletMap
              points={pointsWithCoords}
              onSelect={(item) => navigation.navigate('NutritionistDetail', { nutritionist: item })}
            />
          </View>
          {pointsWithCoords.length === 0 ? (
            <EmptyState
              icon="location-outline"
              title="Sin coordenadas disponibles"
              description="Probá explorar perfiles para encontrar profesionales con ubicación publicada."
              ctaLabel="Explorar nutricionistas"
              onCta={() => navigation.navigate('Discover')}
              secondaryLabel="Reintentar"
              onSecondary={loadNutritionists}
            />
          ) : (
            pointsWithCoords.slice(0, 3).map((item) => (
              <Pressable
                key={item.id}
                style={({ hovered, focused, pressed }) => [
                  styles.webQuickItem,
                  styles.webCursor,
                  {
                    borderColor: themeColors.border,
                    backgroundColor: themeColors.white,
                  },
                  hovered && styles.interactiveHover,
                  focused && [styles.interactiveFocus, { borderColor: focusBorderColor }],
                  pressed && styles.interactivePressed,
                ]}
                onPress={() =>
                  Linking.openURL(
                    `https://www.google.com/maps/search/?api=1&query=${item.latitude},${item.longitude}`
                  )
                }
              >
                <Text style={[styles.webQuickName, { color: themeColors.primary }]}>{item.name}</Text>
                <Text style={[styles.webQuickText, { color: themeColors.darkMid }]}>Cómo llegar</Text>
              </Pressable>
            ))
          )}
        </AppCard>
      ) : (
        <>
          <View style={styles.actionsRow}>
            <PrimaryButton
              label="Mi ubicación"
              icon={<Ionicons name="locate-outline" size={14} color="#fff" />}
              onPress={centerOnMyLocation}
              gradient={themeColors.gradients.green}
              style={styles.actionButton}
            />
            <PrimaryButton
              label="Ver todos"
              icon={<Ionicons name="expand-outline" size={14} color="#fff" />}
              onPress={fitAllMarkers}
              gradient={themeColors.gradients.green}
              style={styles.actionButton}
            />
          </View>

          <MapView
            ref={mapRef}
            style={[styles.map, { borderColor: themeColors.border }]}
            initialRegion={DEFAULT_REGION}
            onRegionChangeComplete={setRegion}
          >
            {clusters.map((cluster) => {
              if (cluster.count === 1) {
                const item = cluster.items[0];
                return (
                  <Marker
                    key={item.id}
                    coordinate={{
                      latitude: Number(item.latitude),
                      longitude: Number(item.longitude),
                    }}
                    title={item.name}
                    description={`${item.specialty || 'Sin especialidad'} · $${item.consultationPrice || '-'}`}
                  >
                    <Callout
                      onPress={() =>
                        navigation.navigate('NutritionistDetail', { nutritionist: item })
                      }
                    >
                      <View style={[styles.callout, { backgroundColor: themeColors.white }]}>
                        <Text style={[styles.calloutTitle, { color: themeColors.primary }]}>{item.name}</Text>
                        <Text style={[styles.calloutText, { color: themeColors.darkMid }]}>{item.specialty || 'Sin especialidad'}</Text>
                        <Text style={[styles.calloutText, { color: themeColors.darkMid }]}>{item.address || 'Sin dirección'}</Text>
                        <Text style={[styles.calloutText, { color: themeColors.darkMid }]}>${item.consultationPrice || '-'}</Text>
                        <Text style={[styles.calloutTap, { color: themeColors.primary }]}>Toca para ver detalle</Text>
                      </View>
                    </Callout>
                  </Marker>
                );
              }

              return (
                <Marker
                  key={cluster.key}
                  coordinate={{
                    latitude: cluster.latitude,
                    longitude: cluster.longitude,
                  }}
                  onPress={() => {
                    const nextLatDelta = Math.max(
                      (region?.latitudeDelta || DEFAULT_REGION.latitudeDelta) / 2,
                      0.02
                    );
                    const nextLngDelta = Math.max(
                      (region?.longitudeDelta || DEFAULT_REGION.longitudeDelta) / 2,
                      0.02
                    );

                    mapRef.current?.animateToRegion(
                      {
                        latitude: cluster.latitude,
                        longitude: cluster.longitude,
                        latitudeDelta: nextLatDelta,
                        longitudeDelta: nextLngDelta,
                      },
                      250
                    );
                  }}
                >
                  <View style={[styles.clusterPin, { backgroundColor: themeColors.primary }]}>
                    <Text style={styles.clusterPinText}>{cluster.count}</Text>
                  </View>
                </Marker>
              );
            })}
          </MapView>
        </>
      )}

      <Text style={[styles.meta, { color: themeColors.gray }]}>
        Profesionales con coordenadas: {pointsWithCoords.length} / {nutritionists.length}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  webCursor: Platform.OS === 'web' ? { cursor: 'pointer' } : {},
  interactiveHover: { opacity: 0.96 },
  interactiveFocus: { borderWidth: 2, borderColor: '#111827' },
  interactivePressed: { opacity: 0.9, transform: [{ scale: 0.985 }] },
  container: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 16,
  },
  header: { marginBottom: 10 },
  actionsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  actionButton: { flex: 1 },
  map: {
    flex: 1,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#dfe6e1',
  },
  clusterPin: {
    minWidth: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#2b6cb0',
    borderWidth: 2,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  clusterPinText: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 12,
  },
  callout: {
    width: 220,
    padding: 6,
  },
  calloutTitle: {
    fontWeight: '700',
    color: '#2E8B57',
    marginBottom: 4,
  },
  calloutText: {
    color: '#333',
    fontSize: 12,
  },
  calloutTap: {
    marginTop: 6,
    color: '#2E8B57',
    fontSize: 11,
    fontWeight: '700',
  },
  meta: {
    marginTop: 10,
    color: '#596760',
    fontSize: 12,
  },
  webFallback: {
    flex: 1,
    paddingTop: 12,
    paddingHorizontal: 12,
    paddingBottom: 12,
  },
  webFallbackTitle: {
    fontSize: 13,
    color: '#666',
    marginBottom: 10,
  },
  webMapContainer: {
    flex: 1,
    minHeight: 360,
    marginBottom: 12,
  },
  webQuickItem: {
    borderWidth: 1,
    borderColor: '#dfe6e1',
    borderRadius: 10,
    padding: 10,
    marginBottom: 6,
    backgroundColor: '#f8fbf9',
  },
  webQuickName: {
    fontSize: 14,
    color: '#2E8B57',
    fontWeight: '700',
  },
  webQuickText: {
    marginTop: 3,
    color: '#405148',
    fontSize: 12,
  },
});
