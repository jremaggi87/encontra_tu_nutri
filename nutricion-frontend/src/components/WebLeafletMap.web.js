import React, { useEffect, useRef } from 'react';

let leafletLoader = null;

const loadLeaflet = async () => {
  if (window.L) return window.L;
  if (leafletLoader) return leafletLoader;

  leafletLoader = new Promise((resolve, reject) => {
    const ensureCss = () => {
      const existing = document.querySelector('link[data-leaflet="true"]');
      if (existing) return;

      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      link.integrity = 'sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=';
      link.crossOrigin = '';
      link.dataset.leaflet = 'true';
      document.head.appendChild(link);
    };

    const ensureScript = () => {
      const existing = document.querySelector('script[data-leaflet="true"]');
      if (existing) {
        existing.addEventListener('load', () => resolve(window.L));
        return;
      }

      const script = document.createElement('script');
      script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
      script.integrity = 'sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=';
      script.crossOrigin = '';
      script.dataset.leaflet = 'true';
      script.onload = () => resolve(window.L);
      script.onerror = () => reject(new Error('No se pudo cargar Leaflet'));
      document.body.appendChild(script);
    };

    ensureCss();
    ensureScript();
  });

  return leafletLoader;
};

export default function WebLeafletMap({ points, onSelect }) {
  const rootRef = useRef(null);
  const mapRef = useRef(null);
  const markersLayerRef = useRef(null);

  useEffect(() => {
    let cancelled = false;

    const init = async () => {
      const L = await loadLeaflet();
      if (cancelled || !rootRef.current || mapRef.current) return;

      const map = L.map(rootRef.current, {
        center: [-38.4161, -63.6167],
        zoom: 4,
        zoomControl: true,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap contributors',
      }).addTo(map);

      mapRef.current = map;
      markersLayerRef.current = L.layerGroup().addTo(map);
    };

    init().catch(() => {});

    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
      markersLayerRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!mapRef.current || !markersLayerRef.current || !window.L) return;

    const L = window.L;
    const layer = markersLayerRef.current;
    layer.clearLayers();

    const validPoints = (points || []).filter(
      (item) =>
        Number.isFinite(Number(item.latitude)) && Number.isFinite(Number(item.longitude))
    );

    const bounds = [];

    validPoints.forEach((item) => {
      const lat = Number(item.latitude);
      const lng = Number(item.longitude);
      bounds.push([lat, lng]);

      const marker = L.marker([lat, lng]).addTo(layer);
      marker.bindPopup(
        `<strong>${item.name || 'Nutricionista'}</strong><br/>${item.specialty || 'Sin especialidad'}`
      );
      marker.on('click', () => {
        if (typeof onSelect === 'function') onSelect(item);
      });
    });

    if (bounds.length === 1) {
      mapRef.current.setView(bounds[0], 13);
    } else if (bounds.length > 1) {
      mapRef.current.fitBounds(bounds, { padding: [30, 30] });
    }
  }, [points, onSelect]);

  return (
    <div
      ref={rootRef}
      style={{
        width: '100%',
        height: '100%',
        borderRadius: 12,
        border: '1px solid #dfe6e1',
        overflow: 'hidden',
      }}
    />
  );
}
