import React, { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { apiRequest } from '../services/api';
import { exportSectionsToPdf } from '../utils/pdfExport';

const STOCK_FILTERS = [
  { key: 'all', label: 'Todos' },
  { key: 'low', label: 'Stock bajo' },
  { key: 'ok', label: 'Stock OK' },
  { key: 'out', label: 'Sin stock' },
];

const EXPIRY_FILTERS = [
  { key: 'all', label: 'Todos' },
  { key: 'expiring', label: 'Vence <= 7 días' },
  { key: 'expired', label: 'Vencidos' },
  { key: 'none', label: 'Sin vencimiento' },
];

const toDayStart = (date) => {
  const parsed = new Date(date);
  parsed.setHours(0, 0, 0, 0);
  return parsed;
};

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

export default function InventoryScreen({ user }) {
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

  const loadItems = async () => {
    if (user?.userType !== 'nutritionist') return;
    try {
      const data = await apiRequest(`/nutritionists/${user.id}/inventory`);
      setItems(data.items || []);
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'No se pudieron cargar insumos');
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadItems();
    }, [user?.id, user?.userType])
  );

  const resetForm = () => {
    setEditingItemId(null);
    setName('');
    setQuantity('');
    setUnit('unidad');
    setMinQuantity('');
    setCategory('');
    setProvider('');
    setExpiresAt('');
  };

  const createOrUpdateItem = async () => {
    const trimmedName = name.trim();
    if (!trimmedName) {
      Alert.alert('Insumos', 'Ingresa un nombre');
      return;
    }
    if (expiresAt.trim() && !/^\d{4}-\d{2}-\d{2}$/.test(expiresAt.trim())) {
      Alert.alert('Insumos', 'Vencimiento debe ser YYYY-MM-DD');
      return;
    }

    try {
      const isEditing = Boolean(editingItemId);
      const url = isEditing
        ? `/nutritionists/${user.id}/inventory/${editingItemId}`
        : `/nutritionists/${user.id}/inventory`;
      const method = isEditing ? 'PATCH' : 'POST';

      await apiRequest(url, {
        method,
        body: JSON.stringify({
          requesterId: user.id,
          name: trimmedName,
          quantity: Number(quantity || 0),
          unit,
          minQuantity: Number(minQuantity || 0),
          category: category.trim() || null,
          provider: provider.trim() || null,
          expiresAt: expiresAt.trim() || null,
        }),
      });
      resetForm();
      await loadItems();
      Alert.alert('Listo', isEditing ? 'Insumo actualizado' : 'Insumo creado');
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'No se pudo guardar insumo');
    }
  };

  const applyMovement = async (item, movementType, amount) => {
    try {
      await apiRequest(`/nutritionists/${user.id}/inventory/${item.id}/movements`, {
        method: 'POST',
        body: JSON.stringify({
          requesterId: user.id,
          movementType,
          quantity: amount,
          note: movementType === 'entry' ? 'Entrada rápida +1' : 'Salida rápida -1',
        }),
      });
      await loadItems();
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'No se pudo registrar movimiento');
    }
  };

  const applyCustomMovement = async () => {
    if (!movementItemId) {
      Alert.alert('Movimiento', 'Selecciona un insumo');
      return;
    }
    const amount = Number(movementQuantity || 0);
    if (!Number.isFinite(amount) || amount <= 0) {
      Alert.alert('Movimiento', 'La cantidad debe ser mayor a 0');
      return;
    }
    const item = items.find((entry) => entry.id === movementItemId);
    if (!item) {
      Alert.alert('Movimiento', 'Insumo no encontrado');
      return;
    }
    await applyMovement(item, movementType, amount);
    setMovementQuantity('1');
  };

  const startEditItem = (item) => {
    setEditingItemId(item.id);
    setName(item.name || '');
    setQuantity(String(item.quantity ?? ''));
    setUnit(item.unit || 'unidad');
    setMinQuantity(String(item.min_quantity ?? ''));
    setCategory(item.category || '');
    setProvider(item.provider || '');
    setExpiresAt(item.expires_at || '');
  };

  const deleteItem = (item) => {
    Alert.alert('Eliminar insumo', `¿Seguro que querés eliminar "${item.name}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: async () => {
          try {
            await apiRequest(`/nutritionists/${user.id}/inventory/${item.id}`, {
              method: 'DELETE',
              body: JSON.stringify({ requesterId: user.id }),
            });
            if (editingItemId === item.id) {
              resetForm();
            }
            if (movementItemId === item.id) {
              setMovementItemId(null);
            }
            await loadItems();
            Alert.alert('Listo', 'Insumo eliminado');
          } catch (error) {
            Alert.alert('Error', error instanceof Error ? error.message : 'No se pudo eliminar insumo');
          }
        },
      },
    ]);
  };

  const showMovements = async (item) => {
    try {
      const data = await apiRequest(`/nutritionists/${user.id}/inventory/${item.id}/movements`);
      const movements = data.movements || [];
      if (!movements.length) {
        Alert.alert(item.name, 'Aún no hay movimientos');
        return;
      }
      const preview = movements.slice(0, 5).map((movement) => {
        const sign = Number(movement.delta_quantity) >= 0 ? '+' : '';
        const date = new Date(movement.created_at).toLocaleString('es-AR');
        return `${date} · ${movement.movement_type} · ${sign}${movement.delta_quantity}`;
      });
      Alert.alert(item.name, preview.join('\n'));
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'No se pudieron obtener movimientos');
    }
  };

  const categories = useMemo(() => {
    const list = Array.from(
      new Set(items.map((item) => (item.category || '').trim()).filter((value) => Boolean(value)))
    );
    return list.sort((a, b) => a.localeCompare(b));
  }, [items]);

  const filteredItems = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return items.filter((item) => {
      const quantityValue = Number(item.quantity || 0);
      const minValue = Number(item.min_quantity || 0);
      const lowStock = quantityValue <= minValue;
      const outOfStock = quantityValue <= 0;

      if (stockFilter === 'low' && !lowStock) return false;
      if (stockFilter === 'ok' && lowStock) return false;
      if (stockFilter === 'out' && !outOfStock) return false;

      const itemExpiryStatus = expiryStatus(item);
      if (expiryFilter === 'expiring' && itemExpiryStatus !== 'expiring') return false;
      if (expiryFilter === 'expired' && itemExpiryStatus !== 'expired') return false;
      if (expiryFilter === 'none' && itemExpiryStatus !== 'none') return false;

      if (categoryFilter !== 'all' && (item.category || '').toLowerCase() !== categoryFilter.toLowerCase()) {
        return false;
      }

      if (!normalizedSearch) return true;
      const haystack = `${item.name || ''} ${item.unit || ''} ${item.category || ''} ${item.provider || ''}`.toLowerCase();
      return haystack.includes(normalizedSearch);
    });
  }, [items, search, stockFilter, expiryFilter, categoryFilter]);

  const summary = useMemo(() => {
    const low = items.filter((item) => Number(item.quantity) <= Number(item.min_quantity)).length;
    const out = items.filter((item) => Number(item.quantity) <= 0).length;
    const expiring = items.filter((item) => expiryStatus(item) === 'expiring').length;
    return { total: items.length, low, out, expiring };
  }, [items]);

  const exportInventoryPdf = async () => {
    try {
      await exportSectionsToPdf({
        fileName: `insumos-${user?.name || 'nutricionista'}`,
        title: 'Gestión de insumos',
        sections:
          filteredItems.length > 0
            ? filteredItems.map((item) => {
                const lowStock = Number(item.quantity) <= Number(item.min_quantity);
                return {
                  heading: item.name || 'Insumo',
                  body:
                    `Categoría: ${item.category || 'Sin categoría'}\n` +
                    `Proveedor: ${item.provider || 'Sin proveedor'}\n` +
                    `Stock: ${item.quantity} ${item.unit}\n` +
                    `Mínimo: ${item.min_quantity}\n` +
                    `Vencimiento: ${item.expires_at || 'Sin vencimiento'}\n` +
                    `Estado: ${lowStock ? 'Stock bajo' : 'Stock OK'}`,
                };
              })
            : [{ heading: 'Sin resultados', body: 'No hay insumos para exportar con los filtros actuales.' }],
      });
    } catch (error) {
      Alert.alert('PDF', error instanceof Error ? error.message : 'No se pudo descargar el PDF');
    }
  };

  if (user?.userType !== 'nutritionist') {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Insumos</Text>
        <Text style={styles.empty}>Esta pantalla es solo para nutricionistas.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Gestión de Insumos</Text>

      <View style={styles.summaryRow}>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Total</Text>
          <Text style={styles.summaryValue}>{summary.total}</Text>
        </View>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Bajo stock</Text>
          <Text style={styles.summaryValue}>{summary.low}</Text>
        </View>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Por vencer</Text>
          <Text style={styles.summaryValue}>{summary.expiring}</Text>
        </View>
      </View>

      <View style={styles.formCard}>
        <Text style={styles.sectionTitle}>{editingItemId ? 'Editar insumo' : 'Nuevo insumo'}</Text>
        <TextInput style={styles.input} placeholder="Nombre del insumo" value={name} onChangeText={setName} />
        <TextInput
          style={styles.input}
          placeholder="Cantidad inicial"
          value={quantity}
          onChangeText={setQuantity}
          keyboardType="decimal-pad"
        />
        <View style={styles.row}>
          <TextInput style={[styles.input, styles.half]} placeholder="Unidad" value={unit} onChangeText={setUnit} />
          <TextInput
            style={[styles.input, styles.half]}
            placeholder="Stock mínimo"
            value={minQuantity}
            onChangeText={setMinQuantity}
            keyboardType="decimal-pad"
          />
        </View>
        <View style={styles.row}>
          <TextInput
            style={[styles.input, styles.half]}
            placeholder="Categoría"
            value={category}
            onChangeText={setCategory}
          />
          <TextInput
            style={[styles.input, styles.half]}
            placeholder="Proveedor"
            value={provider}
            onChangeText={setProvider}
          />
        </View>
        <TextInput
          style={styles.input}
          placeholder="Vencimiento (YYYY-MM-DD)"
          value={expiresAt}
          onChangeText={setExpiresAt}
        />

        <TouchableOpacity style={styles.button} onPress={createOrUpdateItem}>
          <Text style={styles.buttonText}>{editingItemId ? 'Guardar cambios' : 'Agregar insumo'}</Text>
        </TouchableOpacity>
        {editingItemId ? (
          <TouchableOpacity style={styles.cancelButton} onPress={resetForm}>
            <Text style={styles.cancelButtonText}>Cancelar edición</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      <View style={styles.filtersCard}>
        <Text style={styles.sectionTitle}>Buscar y filtrar</Text>
        <TextInput
          style={styles.input}
          placeholder="Buscar por nombre, categoría, proveedor o unidad"
          value={search}
          onChangeText={setSearch}
        />

        <Text style={styles.filterLabel}>Stock</Text>
        <View style={styles.chipsRow}>
          {STOCK_FILTERS.map((filter) => (
            <TouchableOpacity
              key={filter.key}
              style={[styles.chip, stockFilter === filter.key ? styles.chipActive : null]}
              onPress={() => setStockFilter(filter.key)}
            >
              <Text style={[styles.chipText, stockFilter === filter.key ? styles.chipTextActive : null]}>
                {filter.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.filterLabel}>Vencimiento</Text>
        <View style={styles.chipsRow}>
          {EXPIRY_FILTERS.map((filter) => (
            <TouchableOpacity
              key={filter.key}
              style={[styles.chip, expiryFilter === filter.key ? styles.chipActive : null]}
              onPress={() => setExpiryFilter(filter.key)}
            >
              <Text style={[styles.chipText, expiryFilter === filter.key ? styles.chipTextActive : null]}>
                {filter.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.filterLabel}>Categoría</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
          <TouchableOpacity
            style={[styles.chip, categoryFilter === 'all' ? styles.chipActive : null]}
            onPress={() => setCategoryFilter('all')}
          >
            <Text style={[styles.chipText, categoryFilter === 'all' ? styles.chipTextActive : null]}>Todas</Text>
          </TouchableOpacity>
          {categories.map((itemCategory) => (
            <TouchableOpacity
              key={itemCategory}
              style={[styles.chip, categoryFilter === itemCategory ? styles.chipActive : null]}
              onPress={() => setCategoryFilter(itemCategory)}
            >
              <Text style={[styles.chipText, categoryFilter === itemCategory ? styles.chipTextActive : null]}>
                {itemCategory}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <TouchableOpacity style={styles.exportButton} onPress={exportInventoryPdf}>
          <Text style={styles.exportButtonText}>Descargar PDF</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.filtersCard}>
        <Text style={styles.sectionTitle}>Movimiento personalizado</Text>
        <Text style={styles.filterLabel}>Insumo</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
          {items.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={[styles.chip, movementItemId === item.id ? styles.chipActive : null]}
              onPress={() => setMovementItemId(item.id)}
            >
              <Text style={[styles.chipText, movementItemId === item.id ? styles.chipTextActive : null]}>
                {item.name}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
        <View style={styles.row}>
          <TouchableOpacity
            style={[styles.movementTypeButton, movementType === 'entry' ? styles.movementTypeButtonActive : null]}
            onPress={() => setMovementType('entry')}
          >
            <Text
              style={[
                styles.movementTypeText,
                movementType === 'entry' ? styles.movementTypeTextActive : null,
              ]}
            >
              Entrada
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.movementTypeButton, movementType === 'exit' ? styles.movementTypeButtonActive : null]}
            onPress={() => setMovementType('exit')}
          >
            <Text
              style={[
                styles.movementTypeText,
                movementType === 'exit' ? styles.movementTypeTextActive : null,
              ]}
            >
              Salida
            </Text>
          </TouchableOpacity>
        </View>
        <TextInput
          style={styles.input}
          placeholder="Cantidad"
          value={movementQuantity}
          onChangeText={setMovementQuantity}
          keyboardType="decimal-pad"
        />
        <TouchableOpacity style={styles.exportButton} onPress={applyCustomMovement}>
          <Text style={styles.exportButtonText}>Registrar movimiento</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={filteredItems}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => {
          const lowStock = Number(item.quantity) <= Number(item.min_quantity);
          const expStatus = expiryStatus(item);
          return (
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={styles.name}>{item.name}</Text>
                <Text style={styles.categoryBadge}>{item.category || 'Sin categoría'}</Text>
              </View>

              <Text style={styles.text}>
                Stock: {item.quantity} {item.unit} (mínimo {item.min_quantity})
              </Text>
              <Text style={styles.text}>Proveedor: {item.provider || 'Sin proveedor'}</Text>
              <Text style={styles.text}>Vencimiento: {expiryLabel(item)}</Text>

              <View style={styles.statusRow}>
                {lowStock ? <Text style={styles.warning}>Stock bajo</Text> : <Text style={styles.ok}>Stock OK</Text>}
                {expStatus === 'expired' ? <Text style={styles.warning}>Vencido</Text> : null}
                {expStatus === 'expiring' ? <Text style={styles.warning}>Por vencer</Text> : null}
              </View>

              <View style={styles.actionsRow}>
                <TouchableOpacity style={[styles.actionButton, styles.actionPositive]} onPress={() => applyMovement(item, 'entry', 1)}>
                  <Text style={styles.actionButtonText}>Entrada +1</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.actionButton, styles.actionNegative]} onPress={() => applyMovement(item, 'exit', 1)}>
                  <Text style={styles.actionButtonText}>Salida -1</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.actionButton, styles.actionNeutral]} onPress={() => showMovements(item)}>
                  <Text style={[styles.actionButtonText, styles.actionButtonTextNeutral]}>Movimientos</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.actionsRow}>
                <TouchableOpacity style={[styles.actionButton, styles.actionNeutral]} onPress={() => startEditItem(item)}>
                  <Text style={[styles.actionButtonText, styles.actionButtonTextNeutral]}>Editar</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.actionButton, styles.actionNegative]} onPress={() => deleteItem(item)}>
                  <Text style={styles.actionButtonText}>Eliminar</Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        }}
        ListEmptyComponent={<Text style={styles.empty}>No hay insumos para los filtros aplicados.</Text>}
        contentContainerStyle={{ paddingBottom: 20 }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', padding: 16 },
  title: { fontSize: 24, fontWeight: '800', color: '#2E8B57', marginBottom: 10 },
  sectionTitle: { color: '#205c3b', fontWeight: '700', marginBottom: 8 },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
    backgroundColor: '#fff',
  },
  row: { flexDirection: 'row', gap: 8 },
  half: { flex: 1 },
  formCard: {
    borderWidth: 1,
    borderColor: '#e4ece7',
    borderRadius: 12,
    padding: 10,
    marginBottom: 10,
    backgroundColor: '#f7fbf8',
  },
  button: {
    backgroundColor: '#2E8B57',
    borderRadius: 10,
    padding: 12,
    alignItems: 'center',
    marginTop: 2,
  },
  buttonText: { color: '#fff', fontWeight: '700' },
  cancelButton: {
    borderWidth: 1,
    borderColor: '#2E8B57',
    borderRadius: 10,
    padding: 10,
    alignItems: 'center',
    marginTop: 8,
    backgroundColor: '#fff',
  },
  cancelButtonText: { color: '#2E8B57', fontWeight: '700' },
  summaryRow: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  summaryCard: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#dbe8e0',
    borderRadius: 10,
    padding: 10,
    backgroundColor: '#f8fbf9',
  },
  summaryLabel: { color: '#4a6658', fontSize: 12, fontWeight: '600' },
  summaryValue: { color: '#1f5f3c', fontSize: 20, fontWeight: '800', marginTop: 2 },
  filtersCard: {
    borderWidth: 1,
    borderColor: '#e4ece7',
    borderRadius: 12,
    padding: 10,
    marginBottom: 10,
    backgroundColor: '#f7fbf8',
  },
  filterLabel: { color: '#4e6759', fontWeight: '700', marginTop: 4, marginBottom: 6, fontSize: 12 },
  chipsRow: { flexDirection: 'row', gap: 8, marginBottom: 6 },
  chip: {
    borderWidth: 1,
    borderColor: '#cfe0d6',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: '#fff',
  },
  chipActive: { backgroundColor: '#2E8B57', borderColor: '#2E8B57' },
  chipText: { color: '#315644', fontWeight: '700', fontSize: 12 },
  chipTextActive: { color: '#fff' },
  exportButton: {
    borderWidth: 1,
    borderColor: '#2E8B57',
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: 'center',
    backgroundColor: '#fff',
    marginTop: 4,
  },
  exportButtonText: { color: '#2E8B57', fontWeight: '700' },
  card: {
    borderWidth: 1,
    borderColor: '#e4e4e4',
    borderRadius: 10,
    padding: 10,
    marginBottom: 8,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { color: '#2E8B57', fontWeight: '700', flex: 1, paddingRight: 8 },
  categoryBadge: {
    borderWidth: 1,
    borderColor: '#d3e3d9',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
    color: '#40604f',
    fontSize: 11,
    fontWeight: '700',
    backgroundColor: '#f9fcfa',
  },
  text: { color: '#444', marginTop: 4 },
  statusRow: { flexDirection: 'row', gap: 8, marginTop: 6, flexWrap: 'wrap' },
  warning: { color: '#c0392b', fontWeight: '700' },
  ok: { color: '#2f8d5f', fontWeight: '700' },
  actionsRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  actionButton: { flex: 1, borderRadius: 8, paddingVertical: 8, alignItems: 'center' },
  actionPositive: { backgroundColor: '#e7f5ec', borderWidth: 1, borderColor: '#b9dfc8' },
  actionNegative: { backgroundColor: '#fdecec', borderWidth: 1, borderColor: '#f2c5c5' },
  actionNeutral: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#dce5df' },
  actionButtonText: { color: '#275c3d', fontWeight: '700', fontSize: 12 },
  actionButtonTextNeutral: { color: '#4b5e53' },
  movementTypeButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#cfe0d6',
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: 'center',
    marginBottom: 8,
    backgroundColor: '#fff',
  },
  movementTypeButtonActive: {
    backgroundColor: '#2E8B57',
    borderColor: '#2E8B57',
  },
  movementTypeText: { color: '#315644', fontWeight: '700' },
  movementTypeTextActive: { color: '#fff' },
  empty: { color: '#777', textAlign: 'center', marginTop: 18 },
});
