import { useCallback, useMemo, useState } from 'react';
import { Alert, FlatList, Modal, Platform, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { apiRequest } from '../services/api';
import SubscriptionGate from '../components/ui/SubscriptionGate';
import { showToast } from '../services/feedback';
import { getHttpErrorState } from '../services/httpErrors';
import { exportSectionsToPdf } from '../utils/pdfExport';
import { colors, getThemeColors, radius, shadows } from '../theme';
import { useAppTheme } from '../components/theme/AppThemeProvider';
import AppCard from '../components/ui/AppCard';
import EmptyState from '../components/ui/EmptyState';
import PrimaryButton from '../components/ui/PrimaryButton';
import ScreenErrorState from '../components/ui/ScreenErrorState';

const STOCK_FILTERS = [
  { key: 'all', label: 'Todos' },
  { key: 'low', label: 'Stock bajo' },
  { key: 'ok', label: 'Stock OK' },
  { key: 'out', label: 'Sin stock' },
];

const EXPIRY_FILTERS = [
  { key: 'all', label: 'Todos' },
  { key: 'expiring', label: 'Vence ≤7d' },
  { key: 'expired', label: 'Vencidos' },
  { key: 'none', label: 'Sin venc.' },
];

const toDayStart = (date) => { const parsed = new Date(date); parsed.setHours(0, 0, 0, 0); return parsed; };

const expiryLabel = (item) => {
  if (!item.expires_at) return 'Sin vencimiento';
  const today = toDayStart(new Date());
  const expires = toDayStart(new Date(`${item.expires_at}T00:00:00`));
  const diffDays = Math.floor((expires.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return `Vencido (${Math.abs(diffDays)} día(s))`;
  if (diffDays <= 7) return `Vence en ${diffDays} día(s)`;
  return `Vence ${item.expires_at}`;
};

const expiryStatus = (item) => {
  if (!item.expires_at) return 'none';
  const today = toDayStart(new Date());
  const expires = toDayStart(new Date(`${item.expires_at}T00:00:00`));
  const diffDays = Math.floor((expires.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return 'expired';
  if (diffDays <= 7) return 'expiring';
  return 'ok';
};

function ActionPressable({ style, activeOpacity, children, accessibilityRole = 'button', focusBorderColor = '#111827', ...props }) {
  return (
    <Pressable
      {...props}
      accessibilityRole={accessibilityRole}
      style={({ hovered, focused, pressed }) => [
        style,
        styles.webCursor,
        hovered && styles.interactiveHover,
        focused && [styles.interactiveFocus, { borderColor: focusBorderColor }],
        pressed && styles.interactivePressed,
      ]}
    >
      {children}
    </Pressable>
  );
}

function InventoryScreenInner({ user }) {
  const navigation = useNavigation();
  const { resolvedTheme, isDark } = useAppTheme();
  const themeColors = getThemeColors(resolvedTheme);
  const focusBorderColor = isDark ? themeColors.darkMid : '#111827';
  const { width } = useWindowDimensions();
  const contentMaxWidth = width >= 1280 ? 1040 : width >= 1024 ? 920 : '100%';
  const [items, setItems] = useState([]);
  const [editingItemId, setEditingItemId] = useState(null);
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState('unidad');
  const [minQuantity, setMinQuantity] = useState('');
  const [category, setCategory] = useState('');
  const [provider, setProvider] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [movementItemId, setMovementItemId] = useState(null);
  const [movementType, setMovementType] = useState('entry');
  const [movementQuantity, setMovementQuantity] = useState('1');
  const [search, setSearch] = useState('');
  const [stockFilter, setStockFilter] = useState('all');
  const [expiryFilter, setExpiryFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [showNewItemForm, setShowNewItemForm] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [movementsModalVisible, setMovementsModalVisible] = useState(false);
  const [movementsData, setMovementsData] = useState([]);
  const [movementsForItem, setMovementsForItem] = useState(null);
  const [itemDropdownVisible, setItemDropdownVisible] = useState(false);
  const toastError = (title, message) => showToast({ type: 'error', title, message });
  const toastSuccess = (title, message) => showToast({ type: 'success', title, message });
  const toastWarning = (title, message) => showToast({ type: 'warning', title, message });
  const toastInfo = (title, message) => showToast({ type: 'info', title, message });

  const loadItems = async () => {
    if (user?.userType !== 'nutritionist') return;
    setIsLoading(true);
    try {
      setLoadError(null);
      const data = await apiRequest(`/nutritionists/${user.id}/inventory`);
      setItems(data.items || []);
    } catch (error) {
      setLoadError(getHttpErrorState(error, 'No se pudieron cargar insumos'));
      toastError('No se pudieron cargar insumos', error instanceof Error ? error.message : 'Intentá nuevamente.');
    } finally {
      setIsLoading(false);
    }
  };

  useFocusEffect(useCallback(() => { loadItems(); }, [user?.id, user?.userType]));

  const resetForm = () => {
    setEditingItemId(null); setName(''); setQuantity(''); setUnit('unidad');
    setMinQuantity(''); setCategory(''); setProvider(''); setExpiresAt('');
    setEditModalVisible(false);
    setShowNewItemForm(false);
  };

  const createOrUpdateItem = async () => {
    const trimmedName = name.trim();
    if (!trimmedName) {
      toastWarning('Insumos', 'Ingresá un nombre.');
      return;
    }
    if (expiresAt.trim() && !/^\d{4}-\d{2}-\d{2}$/.test(expiresAt.trim())) {
      toastWarning('Insumos', 'Vencimiento debe ser YYYY-MM-DD.');
      return;
    }
    try {
      const isEditing = Boolean(editingItemId);
      const url = isEditing ? `/nutritionists/${user.id}/inventory/${editingItemId}` : `/nutritionists/${user.id}/inventory`;
      await apiRequest(url, {
        method: isEditing ? 'PATCH' : 'POST',
        body: JSON.stringify({ requesterId: user.id, name: trimmedName, quantity: Number(quantity || 0), unit, minQuantity: Number(minQuantity || 0), category: category.trim() || null, provider: provider.trim() || null, expiresAt: expiresAt.trim() || null }),
      });
      resetForm();
      await loadItems();
      toastSuccess('Insumos', isEditing ? 'Insumo actualizado' : 'Insumo creado');
    } catch (error) {
      toastError('No se pudo guardar insumo', error instanceof Error ? error.message : 'Intentá nuevamente.');
    }
  };

  const applyMovement = async (item, type, amount) => {
    try {
      await apiRequest(`/nutritionists/${user.id}/inventory/${item.id}/movements`, {
        method: 'POST',
        body: JSON.stringify({ requesterId: user.id, movementType: type, quantity: amount, note: type === 'entry' ? 'Entrada rápida +1' : 'Salida rápida -1' }),
      });
      await loadItems();
    } catch (error) {
      toastError('No se pudo registrar movimiento', error instanceof Error ? error.message : 'Intentá nuevamente.');
    }
  };

  const applyCustomMovement = async () => {
    if (!movementItemId) {
      toastWarning('Movimiento', 'Seleccioná un insumo.');
      return;
    }
    const amount = Number(movementQuantity || 0);
    if (!Number.isFinite(amount) || amount <= 0) {
      toastWarning('Movimiento', 'La cantidad debe ser mayor a 0.');
      return;
    }
    const item = items.find((entry) => entry.id === movementItemId);
    if (!item) {
      toastWarning('Movimiento', 'Insumo no encontrado.');
      return;
    }
    await applyMovement(item, movementType, amount);
    setMovementQuantity('1');
    toastSuccess('Movimiento registrado', 'El stock fue actualizado.');
  };

  const startEditItem = (item) => {
    setEditingItemId(item.id); setName(item.name || ''); setQuantity(String(item.quantity ?? ''));
    setUnit(item.unit || 'unidad'); setMinQuantity(String(item.min_quantity ?? ''));
    setCategory(item.category || ''); setProvider(item.provider || ''); setExpiresAt(item.expires_at || '');
    setEditModalVisible(true);
  };

  const deleteItem = (item) => {
    Alert.alert('Eliminar insumo', `¿Seguro que querés eliminar "${item.name}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: async () => {
        try {
          await apiRequest(`/nutritionists/${user.id}/inventory/${item.id}`, { method: 'DELETE', body: JSON.stringify({ requesterId: user.id }) });
          if (editingItemId === item.id) resetForm();
          if (movementItemId === item.id) setMovementItemId(null);
          await loadItems();
          toastSuccess('Insumo eliminado', 'Se eliminó correctamente.');
        } catch (error) {
          toastError('No se pudo eliminar insumo', error instanceof Error ? error.message : 'Intentá nuevamente.');
        }
      }},
    ]);
  };

  const showMovements = async (item) => {
    try {
      const data = await apiRequest(`/nutritionists/${user.id}/inventory/${item.id}/movements`);
      const movements = data.movements || [];
      setMovementsForItem(item);
      setMovementsData(movements);
      setMovementsModalVisible(true);
    } catch (error) {
      toastError('No se pudieron obtener movimientos', error instanceof Error ? error.message : 'Intentá nuevamente.');
    }
  };

  const categories = useMemo(() => {
    const list = Array.from(new Set(items.map((item) => (item.category || '').trim()).filter(Boolean)));
    return list.sort((a, b) => a.localeCompare(b));
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      const qty = Number(item.quantity || 0);
      const min = Number(item.min_quantity || 0);
      const lowStock = qty <= min;
      const outOfStock = qty <= 0;
      if (stockFilter === 'low' && !lowStock) return false;
      if (stockFilter === 'ok' && lowStock) return false;
      if (stockFilter === 'out' && !outOfStock) return false;
      const es = expiryStatus(item);
      if (expiryFilter === 'expiring' && es !== 'expiring') return false;
      if (expiryFilter === 'expired' && es !== 'expired') return false;
      if (expiryFilter === 'none' && es !== 'none') return false;
      if (categoryFilter !== 'all' && (item.category || '').toLowerCase() !== categoryFilter.toLowerCase()) return false;
      if (!q) return true;
      return `${item.name || ''} ${item.unit || ''} ${item.category || ''} ${item.provider || ''}`.toLowerCase().includes(q);
    });
  }, [items, search, stockFilter, expiryFilter, categoryFilter]);

  const summary = useMemo(() => ({
    total: items.length,
    low: items.filter((item) => Number(item.quantity) <= Number(item.min_quantity)).length,
    out: items.filter((item) => Number(item.quantity) <= 0).length,
    expiring: items.filter((item) => expiryStatus(item) === 'expiring').length,
  }), [items]);

  const exportInventoryPdf = async () => {
    try {
      await exportSectionsToPdf({
        fileName: `insumos-${user?.name || 'nutricionista'}`,
        title: 'Gestión de insumos',
        sections: filteredItems.length > 0
          ? filteredItems.map((item) => ({ heading: item.name || 'Insumo', body: `Categoría: ${item.category || 'Sin categoría'}\nProveedor: ${item.provider || 'Sin proveedor'}\nStock: ${item.quantity} ${item.unit}\nMínimo: ${item.min_quantity}\nVencimiento: ${item.expires_at || 'Sin vencimiento'}\nEstado: ${Number(item.quantity) <= Number(item.min_quantity) ? 'Stock bajo' : 'Stock OK'}` }))
          : [{ heading: 'Sin resultados', body: 'No hay insumos para exportar con los filtros actuales.' }],
      });
      toastSuccess('PDF generado', 'La descarga debería iniciar en breve.');
    } catch (error) {
      toastError('No se pudo descargar el PDF', error instanceof Error ? error.message : 'Intentá nuevamente.');
    }
  };

  if (user?.userType !== 'nutritionist') {
    return (
      <SafeAreaView style={[styles.root, { backgroundColor: themeColors.background }]}>
        <EmptyState
          icon="cube-outline"
          title="Solo para nutricionistas"
          description="Esta pantalla está disponible únicamente para cuentas profesionales."
          ctaLabel="Volver al inicio"
          onCta={() => navigation.navigate('Dashboard')}
          secondaryLabel={user?.userType === 'patient' ? 'Buscar nutricionista' : undefined}
          onSecondary={user?.userType === 'patient' ? () => navigation.navigate('Discover') : undefined}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: themeColors.background }]}>
      <FlatList
        data={filteredItems}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <>
            <LinearGradient colors={themeColors.gradients.green} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.header}>
              <Ionicons name="cube-outline" size={28} color="#fff" />
              <Text style={styles.headerTitle}>Gestión de Insumos</Text>
            </LinearGradient>
            <View style={[styles.contentWrap, { maxWidth: contentMaxWidth }]}>
              <View style={styles.summaryRow}>
                {[
                  { label: 'Total', value: summary.total, icon: 'layers-outline', color: themeColors.primary },
                  { label: 'Bajo stock', value: summary.low, icon: 'warning-outline', color: '#F59E0B' },
                  { label: 'Por vencer', value: summary.expiring, icon: 'time-outline', color: themeColors.error },
                ].map((s) => (
                  <AppCard
                    key={s.label}
                    style={[
                      styles.summaryCard,
                      {
                        backgroundColor: themeColors.white,
                        borderColor: themeColors.border,
                        borderWidth: isDark ? 1 : 0,
                      },
                    ]}
                  >
                    <Ionicons name={s.icon} size={18} color={s.color} />
                    <Text style={[styles.summaryValue, { color: s.color }]}>{s.value}</Text>
                    <Text style={[styles.summaryLabel, { color: themeColors.gray }]}>{s.label}</Text>
                  </AppCard>
                ))}
              </View>

              <ActionPressable
                style={[styles.newItemToggle, { borderColor: themeColors.primary, backgroundColor: themeColors.primary }]}
                onPress={() => { resetForm(); setShowNewItemForm((v) => !v); }}
                focusBorderColor={focusBorderColor}
              >
                <Ionicons name={showNewItemForm ? 'close-outline' : 'add-outline'} size={16} color="#fff" />
                <Text style={styles.newItemToggleText}>{showNewItemForm ? 'Cancelar' : '+ Nuevo insumo'}</Text>
              </ActionPressable>

              {showNewItemForm ? (
                <AppCard
                  style={[
                    styles.formCard,
                    {
                      backgroundColor: themeColors.white,
                      borderColor: themeColors.border,
                      borderWidth: isDark ? 1 : 0,
                    },
                  ]}
                >
                  <Text style={[styles.sectionTitle, { color: themeColors.dark }]}>Nuevo insumo</Text>
                  <TextInput style={[styles.input, { borderColor: themeColors.border, backgroundColor: themeColors.background, color: themeColors.dark }]} placeholder="Nombre del insumo" placeholderTextColor={themeColors.grayMid} value={name} onChangeText={setName} />
                  <TextInput style={[styles.input, { borderColor: themeColors.border, backgroundColor: themeColors.background, color: themeColors.dark }]} placeholder="Cantidad inicial" placeholderTextColor={themeColors.grayMid} value={quantity} onChangeText={setQuantity} keyboardType="decimal-pad" />
                  <View style={styles.row}>
                    <TextInput style={[styles.input, styles.half, { borderColor: themeColors.border, backgroundColor: themeColors.background, color: themeColors.dark }]} placeholder="Unidad" placeholderTextColor={themeColors.grayMid} value={unit} onChangeText={setUnit} />
                    <TextInput style={[styles.input, styles.half, { borderColor: themeColors.border, backgroundColor: themeColors.background, color: themeColors.dark }]} placeholder="Stock mínimo" placeholderTextColor={themeColors.grayMid} value={minQuantity} onChangeText={setMinQuantity} keyboardType="decimal-pad" />
                  </View>
                  <View style={styles.row}>
                    <TextInput style={[styles.input, styles.half, { borderColor: themeColors.border, backgroundColor: themeColors.background, color: themeColors.dark }]} placeholder="Categoría" placeholderTextColor={themeColors.grayMid} value={category} onChangeText={setCategory} />
                    <TextInput style={[styles.input, styles.half, { borderColor: themeColors.border, backgroundColor: themeColors.background, color: themeColors.dark }]} placeholder="Proveedor" placeholderTextColor={themeColors.grayMid} value={provider} onChangeText={setProvider} />
                  </View>
                  <TextInput style={[styles.input, { borderColor: themeColors.border, backgroundColor: themeColors.background, color: themeColors.dark }]} placeholder="Vencimiento (YYYY-MM-DD)" placeholderTextColor={themeColors.grayMid} value={expiresAt} onChangeText={setExpiresAt} />
                  <PrimaryButton
                    label="Agregar insumo"
                    icon={<Ionicons name="add-outline" size={16} color="#fff" />}
                    onPress={createOrUpdateItem}
                    gradient={themeColors.gradients.green}
                    style={styles.primaryButton}
                  />
                </AppCard>
              ) : null}

              <AppCard
                style={[
                  styles.filtersCard,
                  {
                    backgroundColor: themeColors.white,
                    borderColor: themeColors.border,
                    borderWidth: isDark ? 1 : 0,
                  },
                ]}
              >
                <Text style={[styles.sectionTitle, { color: themeColors.dark }]}>Buscar y filtrar</Text>
                <TextInput style={[styles.input, { borderColor: themeColors.border, backgroundColor: themeColors.background, color: themeColors.dark }]} placeholder="Buscar por nombre, categoría, proveedor..." placeholderTextColor={themeColors.grayMid} value={search} onChangeText={setSearch} />
                <Text style={[styles.filterLabel, { color: themeColors.gray }]}>Stock</Text>
                <View style={styles.chipsRow}>
                  {STOCK_FILTERS.map((f) => (
                    <ActionPressable
                      key={f.key}
                      style={[
                        styles.chip,
                        { borderColor: themeColors.border, backgroundColor: themeColors.white },
                        stockFilter === f.key && [styles.chipActive, { borderColor: themeColors.primary, backgroundColor: themeColors.primary }],
                      ]}
                      onPress={() => setStockFilter(f.key)}
                      activeOpacity={0.85}
                      focusBorderColor={focusBorderColor}
                    >
                      <Text style={[styles.chipText, { color: themeColors.darkMid }, stockFilter === f.key && styles.chipTextActive]}>{f.label}</Text>
                    </ActionPressable>
                  ))}
                </View>
                <Text style={[styles.filterLabel, { color: themeColors.gray }]}>Vencimiento</Text>
                <View style={styles.chipsRow}>
                  {EXPIRY_FILTERS.map((f) => (
                    <ActionPressable
                      key={f.key}
                      style={[
                        styles.chip,
                        { borderColor: themeColors.border, backgroundColor: themeColors.white },
                        expiryFilter === f.key && [styles.chipActive, { borderColor: themeColors.primary, backgroundColor: themeColors.primary }],
                      ]}
                      onPress={() => setExpiryFilter(f.key)}
                      activeOpacity={0.85}
                      focusBorderColor={focusBorderColor}
                    >
                      <Text style={[styles.chipText, { color: themeColors.darkMid }, expiryFilter === f.key && styles.chipTextActive]}>{f.label}</Text>
                    </ActionPressable>
                  ))}
                </View>
                <Text style={[styles.filterLabel, { color: themeColors.gray }]}>Categoría</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
                  <ActionPressable
                    style={[
                      styles.chip,
                      { borderColor: themeColors.border, backgroundColor: themeColors.white },
                      categoryFilter === 'all' && [styles.chipActive, { borderColor: themeColors.primary, backgroundColor: themeColors.primary }],
                    ]}
                    onPress={() => setCategoryFilter('all')}
                    activeOpacity={0.85}
                    focusBorderColor={focusBorderColor}
                  >
                    <Text style={[styles.chipText, { color: themeColors.darkMid }, categoryFilter === 'all' && styles.chipTextActive]}>Todas</Text>
                  </ActionPressable>
                  {categories.map((cat) => (
                    <ActionPressable
                      key={cat}
                      style={[
                        styles.chip,
                        { borderColor: themeColors.border, backgroundColor: themeColors.white },
                        categoryFilter === cat && [styles.chipActive, { borderColor: themeColors.primary, backgroundColor: themeColors.primary }],
                      ]}
                      onPress={() => setCategoryFilter(cat)}
                      activeOpacity={0.85}
                      focusBorderColor={focusBorderColor}
                    >
                      <Text style={[styles.chipText, { color: themeColors.darkMid }, categoryFilter === cat && styles.chipTextActive]}>{cat}</Text>
                    </ActionPressable>
                  ))}
                </ScrollView>
                <ActionPressable style={[styles.exportBtn, { borderColor: themeColors.primary }]} onPress={exportInventoryPdf} activeOpacity={0.85} focusBorderColor={focusBorderColor}>
                  <Ionicons name="download-outline" size={14} color={themeColors.primary} />
                  <Text style={[styles.exportBtnText, { color: themeColors.primary }]}>Descargar PDF</Text>
                </ActionPressable>
              </AppCard>

              <AppCard
                style={[
                  styles.filtersCard,
                  {
                    backgroundColor: themeColors.white,
                    borderColor: themeColors.border,
                    borderWidth: isDark ? 1 : 0,
                  },
                ]}
              >
                <Text style={[styles.sectionTitle, { color: themeColors.dark }]}>Movimiento personalizado</Text>
                <Text style={[styles.filterLabel, { color: themeColors.gray }]}>Insumo</Text>
                <ActionPressable
                  style={[styles.dropdownBtn, { borderColor: themeColors.border, backgroundColor: themeColors.background }]}
                  onPress={() => setItemDropdownVisible(true)}
                  focusBorderColor={focusBorderColor}
                >
                  <Text style={[styles.dropdownBtnText, { color: movementItemId ? themeColors.dark : themeColors.grayMid }]} numberOfLines={1}>
                    {movementItemId ? (items.find((i) => i.id === movementItemId)?.name || 'Seleccioná un insumo') : 'Seleccioná un insumo'}
                  </Text>
                  <Ionicons name="chevron-down" size={14} color={themeColors.grayMid} />
                </ActionPressable>
                <View style={styles.row}>
                  <ActionPressable
                    style={[
                      styles.movTypeBtn,
                      { borderColor: themeColors.border, backgroundColor: themeColors.white },
                      movementType === 'entry' && [styles.movTypeBtnActive, { borderColor: themeColors.primary, backgroundColor: themeColors.primary }],
                    ]}
                    onPress={() => setMovementType('entry')}
                    activeOpacity={0.85}
                    focusBorderColor={focusBorderColor}
                  >
                    <Text style={[styles.movTypeText, { color: themeColors.darkMid }, movementType === 'entry' && styles.movTypeTextActive]}>Entrada</Text>
                  </ActionPressable>
                  <ActionPressable
                    style={[
                      styles.movTypeBtn,
                      { borderColor: themeColors.border, backgroundColor: themeColors.white },
                      movementType === 'exit' && [styles.movTypeBtnActive, { borderColor: themeColors.primary, backgroundColor: themeColors.primary }],
                    ]}
                    onPress={() => setMovementType('exit')}
                    activeOpacity={0.85}
                    focusBorderColor={focusBorderColor}
                  >
                    <Text style={[styles.movTypeText, { color: themeColors.darkMid }, movementType === 'exit' && styles.movTypeTextActive]}>Salida</Text>
                  </ActionPressable>
                </View>
                <TextInput style={[styles.input, { borderColor: themeColors.border, backgroundColor: themeColors.background, color: themeColors.dark }]} placeholder="Cantidad" placeholderTextColor={themeColors.grayMid} value={movementQuantity} onChangeText={setMovementQuantity} keyboardType="decimal-pad" />
                <ActionPressable style={[styles.exportBtn, { borderColor: themeColors.primary }]} onPress={applyCustomMovement} activeOpacity={0.85} focusBorderColor={focusBorderColor}>
                  <Ionicons name="swap-horizontal-outline" size={14} color={themeColors.primary} />
                  <Text style={[styles.exportBtnText, { color: themeColors.primary }]}>Registrar movimiento</Text>
                </ActionPressable>
              </AppCard>

              <Text style={[styles.listTitle, { color: themeColors.dark }]}>Insumos ({filteredItems.length})</Text>
            </View>
          </>
        }
        renderItem={({ item }) => {
          const lowStock = Number(item.quantity) <= Number(item.min_quantity);
          const expStatus = expiryStatus(item);
          return (
            <View style={[styles.contentWrap, { maxWidth: contentMaxWidth }]}>
              <AppCard
                style={[
                  styles.card,
                  {
                    backgroundColor: themeColors.white,
                    borderColor: themeColors.border,
                    borderWidth: isDark ? 1 : 0,
                  },
                ]}
              >
                <View style={styles.cardHeader}>
                  <Text style={[styles.itemName, { color: themeColors.dark }]}>{item.name}</Text>
                  <View style={[styles.catBadge, { borderColor: themeColors.border }]}><Text style={[styles.catBadgeText, { color: themeColors.gray }]}>{item.category || 'Sin categoría'}</Text></View>
                </View>
                <Text style={[styles.itemText, { color: themeColors.darkMid }]}>Stock: {item.quantity} {item.unit} (mín. {item.min_quantity})</Text>
                <Text style={[styles.itemText, { color: themeColors.darkMid }]}>Proveedor: {item.provider || 'Sin proveedor'}</Text>
                <Text style={[styles.itemText, { color: themeColors.darkMid }]}>Vencimiento: {expiryLabel(item)}</Text>
                <View style={styles.statusRow}>
                  <View style={[styles.statusBadge, lowStock ? styles.statusWarning : styles.statusOk]}>
                    <Text style={[styles.statusText, lowStock ? styles.statusTextWarning : styles.statusTextOk]}>{lowStock ? 'Stock bajo' : 'Stock OK'}</Text>
                  </View>
                  {expStatus === 'expired' ? <View style={styles.statusBadge}><Text style={styles.statusTextWarning}>Vencido</Text></View> : null}
                  {expStatus === 'expiring' ? <View style={styles.statusBadge}><Text style={styles.statusTextWarning}>Por vencer</Text></View> : null}
                </View>
                <View style={styles.actionsRow}>
                  <ActionPressable style={[styles.actionBtn, styles.actionPositive]} onPress={() => applyMovement(item, 'entry', 1)} activeOpacity={0.85} focusBorderColor={focusBorderColor}>
                    <Ionicons name="add-outline" size={13} color="#059669" /><Text style={styles.actionBtnTextPositive}>+1</Text>
                  </ActionPressable>
                  <ActionPressable style={[styles.actionBtn, styles.actionNegative]} onPress={() => applyMovement(item, 'exit', 1)} activeOpacity={0.85} focusBorderColor={focusBorderColor}>
                    <Ionicons name="remove-outline" size={13} color={themeColors.error} /><Text style={[styles.actionBtnTextNegative, { color: themeColors.error }]}>-1</Text>
                  </ActionPressable>
                  <ActionPressable style={[styles.actionBtn, styles.actionNeutral, { borderColor: themeColors.border, backgroundColor: themeColors.white }]} onPress={() => showMovements(item)} activeOpacity={0.85} focusBorderColor={focusBorderColor}>
                    <Ionicons name="list-outline" size={13} color={themeColors.darkMid} /><Text style={[styles.actionBtnTextNeutral, { color: themeColors.darkMid }]}>Movim.</Text>
                  </ActionPressable>
                  <ActionPressable style={[styles.actionBtn, styles.actionNeutral, { borderColor: themeColors.border, backgroundColor: themeColors.white }]} onPress={() => startEditItem(item)} activeOpacity={0.85} focusBorderColor={focusBorderColor}>
                    <Ionicons name="pencil-outline" size={13} color={themeColors.darkMid} /><Text style={[styles.actionBtnTextNeutral, { color: themeColors.darkMid }]}>Editar</Text>
                  </ActionPressable>
                  <ActionPressable style={[styles.actionBtn, styles.actionNegative]} onPress={() => deleteItem(item)} activeOpacity={0.85} focusBorderColor={focusBorderColor}>
                    <Ionicons name="trash-outline" size={13} color={themeColors.error} /><Text style={[styles.actionBtnTextNegative, { color: themeColors.error }]}>Elim.</Text>
                  </ActionPressable>
                </View>
              </AppCard>
            </View>
          );
        }}
        ListEmptyComponent={
          !isLoading && loadError ? (
            <View style={[styles.contentWrap, { maxWidth: contentMaxWidth }]}>
              <ScreenErrorState
                title={loadError.title}
                description={loadError.description}
                icon={loadError.icon}
                retryLabel={loadError.retryLabel}
                onRetry={loadItems}
                secondaryLabel="Volver al inicio"
                onSecondary={() => navigation.navigate('Dashboard')}
              />
            </View>
          ) : !isLoading ? (
            <View style={[styles.contentWrap, { maxWidth: contentMaxWidth }]}>
              <EmptyState
                icon="cube-outline"
                title="Sin insumos para este filtro"
                description="Probá con otra búsqueda o limpiá los filtros."
                ctaLabel="Limpiar filtros"
                onCta={() => {
                  setSearch('');
                  setStockFilter('all');
                  setExpiryFilter('all');
                  setCategoryFilter('all');
                }}
                secondaryLabel="Volver al inicio"
                onSecondary={() => navigation.navigate('Dashboard')}
              />
            </View>
          ) : null
        }
      />

      {/* Edit item modal */}
      <Modal visible={editModalVisible} transparent animationType="fade" onRequestClose={resetForm}>
        <Pressable style={styles.modalOverlay} onPress={resetForm}>
          <Pressable style={[styles.modalBox, { backgroundColor: themeColors.white }]} onPress={(e) => e.stopPropagation()}>
            <View style={styles.modalHeader}>
              <Text style={[styles.sectionTitle, { color: themeColors.dark, marginBottom: 0 }]}>Editar insumo</Text>
              <ActionPressable onPress={resetForm} focusBorderColor={focusBorderColor} style={styles.modalCloseBtn}>
                <Ionicons name="close" size={20} color={themeColors.gray} />
              </ActionPressable>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              <TextInput style={[styles.input, { borderColor: themeColors.border, backgroundColor: themeColors.background, color: themeColors.dark }]} placeholder="Nombre del insumo" placeholderTextColor={themeColors.grayMid} value={name} onChangeText={setName} />
              <TextInput style={[styles.input, { borderColor: themeColors.border, backgroundColor: themeColors.background, color: themeColors.dark }]} placeholder="Cantidad" placeholderTextColor={themeColors.grayMid} value={quantity} onChangeText={setQuantity} keyboardType="decimal-pad" />
              <View style={styles.row}>
                <TextInput style={[styles.input, styles.half, { borderColor: themeColors.border, backgroundColor: themeColors.background, color: themeColors.dark }]} placeholder="Unidad" placeholderTextColor={themeColors.grayMid} value={unit} onChangeText={setUnit} />
                <TextInput style={[styles.input, styles.half, { borderColor: themeColors.border, backgroundColor: themeColors.background, color: themeColors.dark }]} placeholder="Stock mínimo" placeholderTextColor={themeColors.grayMid} value={minQuantity} onChangeText={setMinQuantity} keyboardType="decimal-pad" />
              </View>
              <View style={styles.row}>
                <TextInput style={[styles.input, styles.half, { borderColor: themeColors.border, backgroundColor: themeColors.background, color: themeColors.dark }]} placeholder="Categoría" placeholderTextColor={themeColors.grayMid} value={category} onChangeText={setCategory} />
                <TextInput style={[styles.input, styles.half, { borderColor: themeColors.border, backgroundColor: themeColors.background, color: themeColors.dark }]} placeholder="Proveedor" placeholderTextColor={themeColors.grayMid} value={provider} onChangeText={setProvider} />
              </View>
              <TextInput style={[styles.input, { borderColor: themeColors.border, backgroundColor: themeColors.background, color: themeColors.dark }]} placeholder="Vencimiento (YYYY-MM-DD)" placeholderTextColor={themeColors.grayMid} value={expiresAt} onChangeText={setExpiresAt} />
              <PrimaryButton
                label="Guardar cambios"
                icon={<Ionicons name="checkmark-outline" size={16} color="#fff" />}
                onPress={createOrUpdateItem}
                gradient={themeColors.gradients.green}
                style={styles.primaryButton}
              />
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Movements modal */}
      <Modal visible={movementsModalVisible} transparent animationType="fade" onRequestClose={() => setMovementsModalVisible(false)}>
        <Pressable style={styles.modalOverlay} onPress={() => setMovementsModalVisible(false)}>
          <Pressable style={[styles.modalBox, { backgroundColor: themeColors.white }]} onPress={(e) => e.stopPropagation()}>
            <View style={styles.modalHeader}>
              <Text style={[styles.sectionTitle, { color: themeColors.dark, marginBottom: 0, flex: 1 }]} numberOfLines={1}>{movementsForItem?.name || 'Movimientos'}</Text>
              <ActionPressable onPress={() => setMovementsModalVisible(false)} focusBorderColor={focusBorderColor} style={styles.modalCloseBtn}>
                <Ionicons name="close" size={20} color={themeColors.gray} />
              </ActionPressable>
            </View>
            {movementsData.length === 0 ? (
              <Text style={[styles.filterLabel, { color: themeColors.gray, textAlign: 'center', paddingVertical: 20 }]}>Sin movimientos registrados</Text>
            ) : (
              <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 360 }}>
                {movementsData.map((mov, idx) => {
                  const delta = Number(mov.delta_quantity || 0);
                  const sign = delta >= 0 ? '+' : '';
                  const date = new Date(mov.created_at).toLocaleString('es-AR');
                  return (
                    <View key={mov.id || idx} style={[styles.movRow, { borderColor: themeColors.border }]}>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.movType, { color: themeColors.dark }]}>{mov.movement_type === 'entry' ? 'Entrada' : 'Salida'}</Text>
                        <Text style={[styles.movDate, { color: themeColors.gray }]}>{date}</Text>
                        {mov.note ? <Text style={[styles.movNote, { color: themeColors.gray }]} numberOfLines={1}>{mov.note}</Text> : null}
                      </View>
                      <Text style={[styles.movDelta, { color: delta >= 0 ? '#16A34A' : '#EF4444' }]}>{sign}{delta}</Text>
                    </View>
                  );
                })}
              </ScrollView>
            )}
          </Pressable>
        </Pressable>
      </Modal>

      {/* Item dropdown modal */}
      <Modal visible={itemDropdownVisible} transparent animationType="fade" onRequestClose={() => setItemDropdownVisible(false)}>
        <Pressable style={styles.modalOverlay} onPress={() => setItemDropdownVisible(false)}>
          <Pressable style={[styles.modalBox, { backgroundColor: themeColors.white }]} onPress={(e) => e.stopPropagation()}>
            <View style={styles.modalHeader}>
              <Text style={[styles.sectionTitle, { color: themeColors.dark, marginBottom: 0 }]}>Seleccionar insumo</Text>
              <ActionPressable onPress={() => setItemDropdownVisible(false)} focusBorderColor={focusBorderColor} style={styles.modalCloseBtn}>
                <Ionicons name="close" size={20} color={themeColors.gray} />
              </ActionPressable>
            </View>
            <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 360 }}>
              {items.map((item) => (
                <ActionPressable
                  key={item.id}
                  style={[styles.dropdownItem, { borderColor: themeColors.border, backgroundColor: movementItemId === item.id ? themeColors.primary + '22' : themeColors.background }]}
                  onPress={() => { setMovementItemId(item.id); setItemDropdownVisible(false); }}
                  focusBorderColor={focusBorderColor}
                >
                  <Text style={[styles.dropdownItemText, { color: movementItemId === item.id ? themeColors.primary : themeColors.dark }]} numberOfLines={1}>{item.name}</Text>
                  <Text style={[styles.dropdownItemSub, { color: themeColors.gray }]}>{item.quantity} {item.unit}</Text>
                </ActionPressable>
              ))}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  webCursor: Platform.OS === 'web' ? { cursor: 'pointer' } : {},
  interactiveHover: { opacity: 0.96 },
  interactiveFocus: { borderWidth: 2, borderColor: '#111827' },
  interactivePressed: { opacity: 0.9, transform: [{ scale: 0.985 }] },
  root: { flex: 1, backgroundColor: colors.background },
  list: { paddingBottom: 24 },
  contentWrap: { width: '100%', alignSelf: 'center' },
  header: { paddingTop: 24, paddingBottom: 36, paddingHorizontal: 24, alignItems: 'center', gap: 6 },
  headerTitle: { fontSize: 22, fontWeight: '900', color: '#fff' },
  summaryRow: { flexDirection: 'row', gap: 8, marginHorizontal: 16, marginTop: -18, marginBottom: 12 },
  summaryCard: { flex: 1, backgroundColor: colors.white, borderRadius: radius.xl, padding: 12, alignItems: 'center', gap: 2, ...shadows.card },
  summaryValue: { fontSize: 22, fontWeight: '900' },
  summaryLabel: { color: colors.gray, fontSize: 11, fontWeight: '600' },
  formCard: { backgroundColor: colors.white, borderRadius: radius.xl, marginHorizontal: 16, marginBottom: 12, padding: 14, ...shadows.sm },
  filtersCard: { backgroundColor: colors.white, borderRadius: radius.xl, marginHorizontal: 16, marginBottom: 12, padding: 14, ...shadows.sm },
  sectionTitle: { fontSize: 14, fontWeight: '800', color: colors.dark, marginBottom: 10 },
  input: { borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.md, padding: 11, marginBottom: 8, backgroundColor: colors.background, color: colors.dark, fontSize: 13 },
  row: { flexDirection: 'row', gap: 8 },
  half: { flex: 1 },
  primaryButton: { marginTop: 4 },
  cancelBtn: { alignItems: 'center', borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.md, paddingVertical: 10, marginTop: 8 },
  cancelBtnText: { color: colors.darkMid, fontWeight: '700', fontSize: 13 },
  filterLabel: { color: colors.gray, fontWeight: '700', fontSize: 12, marginTop: 6, marginBottom: 6 },
  chipsRow: { flexDirection: 'row', gap: 6, marginBottom: 4 },
  chip: { borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.full, paddingHorizontal: 10, paddingVertical: 5, backgroundColor: colors.white },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { color: colors.darkMid, fontWeight: '700', fontSize: 12 },
  chipTextActive: { color: '#fff' },
  exportBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderWidth: 1.5, borderColor: colors.primary, borderRadius: radius.md, paddingVertical: 9, marginTop: 6 },
  exportBtnText: { color: colors.primary, fontWeight: '700', fontSize: 13 },
  movTypeBtn: { flex: 1, borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.md, paddingVertical: 9, alignItems: 'center', marginBottom: 8, backgroundColor: colors.white },
  movTypeBtnActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  movTypeText: { color: colors.darkMid, fontWeight: '700', fontSize: 13 },
  movTypeTextActive: { color: '#fff' },
  listTitle: { fontSize: 15, fontWeight: '800', color: colors.dark, marginHorizontal: 16, marginBottom: 8 },
  card: { backgroundColor: colors.white, borderRadius: radius.xl, marginHorizontal: 16, marginBottom: 10, padding: 14, ...shadows.card },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  itemName: { color: colors.dark, fontWeight: '800', fontSize: 15, flex: 1, paddingRight: 8 },
  catBadge: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.full, paddingHorizontal: 8, paddingVertical: 2 },
  catBadgeText: { color: colors.gray, fontSize: 11, fontWeight: '700' },
  itemText: { color: colors.darkMid, fontSize: 13, marginTop: 3 },
  statusRow: { flexDirection: 'row', gap: 6, marginTop: 8, flexWrap: 'wrap' },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.full, backgroundColor: '#FEF2F2' },
  statusWarning: { backgroundColor: '#FEF2F2' },
  statusOk: { backgroundColor: '#ECFDF5' },
  statusText: { fontSize: 11, fontWeight: '700' },
  statusTextWarning: { color: colors.error, fontWeight: '700', fontSize: 11 },
  statusTextOk: { color: colors.success, fontWeight: '700', fontSize: 11 },
  actionsRow: { flexDirection: 'row', gap: 6, marginTop: 10 },
  actionBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 2, borderRadius: radius.md, paddingVertical: 7 },
  actionPositive: { backgroundColor: '#ECFDF5', borderWidth: 1, borderColor: '#A7F3D0' },
  actionNegative: { backgroundColor: '#FEF2F2', borderWidth: 1, borderColor: '#FECACA' },
  actionNeutral: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border },
  actionBtnTextPositive: { color: '#059669', fontWeight: '700', fontSize: 11 },
  actionBtnTextNegative: { color: colors.error, fontWeight: '700', fontSize: 11 },
  actionBtnTextNeutral: { color: colors.darkMid, fontWeight: '700', fontSize: 11 },
  empty: { alignItems: 'center', paddingTop: 40, gap: 10 },
  emptyText: { color: colors.gray, fontSize: 14, textAlign: 'center' },

  newItemToggle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: radius.md, paddingVertical: 11, marginHorizontal: 16, marginBottom: 10 },
  newItemToggleText: { color: '#fff', fontWeight: '800', fontSize: 14 },

  dropdownBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderWidth: 1.5, borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 10, marginBottom: 8 },
  dropdownBtnText: { fontSize: 13, flex: 1 },
  dropdownItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, paddingVertical: 12, paddingHorizontal: 4 },
  dropdownItemText: { fontSize: 14, fontWeight: '700', flex: 1 },
  dropdownItemSub: { fontSize: 12 },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalBox: { width: '100%', maxWidth: 480, borderRadius: radius.xl, padding: 18, ...shadows.card },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  modalCloseBtn: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },

  movRow: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, paddingVertical: 10, gap: 10 },
  movType: { fontSize: 13, fontWeight: '700' },
  movDate: { fontSize: 12, marginTop: 2 },
  movNote: { fontSize: 12, marginTop: 2 },
  movDelta: { fontSize: 16, fontWeight: '900' },
});

export default function InventoryScreen(props) {
  return (
    <SubscriptionGate moduleKey="inventory">
      <InventoryScreenInner {...props} />
    </SubscriptionGate>
  );
}
