// MealPlanScreen.js — Plan de comidas (nutricionista crea / paciente ve)
import { useMemo, useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { apiRequest } from '../services/api';
import { getThemeColors, radius, shadows, spacing } from '../theme';
import { useAppTheme } from '../components/theme/AppThemeProvider';

// ── constants ────────────────────────────────────────────────────────────────

const MEAL_TYPES = [
  { key: 'desayuno',  label: 'Desayuno',  icon: 'sunny-outline',        sort: 0 },
  { key: 'almuerzo',  label: 'Almuerzo',  icon: 'restaurant-outline',   sort: 1 },
  { key: 'merienda',  label: 'Merienda',  icon: 'cafe-outline',          sort: 2 },
  { key: 'colacion',  label: 'Colación',  icon: 'nutrition-outline',    sort: 3 },
  { key: 'cena',      label: 'Cena',      icon: 'moon-outline',          sort: 4 },
  { key: 'snack',     label: 'Snack',     icon: 'fast-food-outline',    sort: 5 },
];

function mealInfo(key) {
  return MEAL_TYPES.find((m) => m.key === key) || MEAL_TYPES[0];
}

// ── Edit modal ────────────────────────────────────────────────────────────────

function EditModal({ visible, initial, themeColors, onSave, onClose }) {
  const [mealType, setMealType] = useState(initial?.meal_type || 'desayuno');
  const [description, setDescription] = useState(initial?.description || '');
  const [suggestions, setSuggestions] = useState(initial?.suggestions || '');
  const [isSaving, setIsSaving] = useState(false);

  async function handleSave() {
    if (!description.trim()) { Alert.alert('Error', 'Ingresá una descripción'); return; }
    setIsSaving(true);
    await onSave({
      meal_type: mealType,
      description: description.trim(),
      suggestions: suggestions.trim() || null,
      sort_order: mealInfo(mealType).sort,
    });
    setIsSaving(false);
  }

  return (
    <Modal visible={visible} transparent animationType="fade">
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.overlay}>
        <ScrollView contentContainerStyle={styles.overlayScroll}>
          <View style={[styles.modalCard, { backgroundColor: themeColors.white }]}>
            <Text style={[styles.modalTitle, { color: themeColors.dark }]}>
              {initial ? 'Editar comida' : 'Agregar comida al plan'}
            </Text>

            <Text style={[styles.fieldLabel, { color: themeColors.gray }]}>Momento</Text>
            <View style={styles.typeGrid}>
              {MEAL_TYPES.map((m) => (
                <Pressable
                  key={m.key}
                  style={[
                    styles.typeChip,
                    { borderColor: mealType === m.key ? themeColors.primary : themeColors.border },
                    mealType === m.key && { backgroundColor: themeColors.primaryLight },
                  ]}
                  onPress={() => setMealType(m.key)}
                >
                  <Ionicons name={m.icon} size={14} color={mealType === m.key ? themeColors.primary : themeColors.gray} />
                  <Text style={[styles.typeChipText, { color: mealType === m.key ? themeColors.primary : themeColors.gray }]}>
                    {m.label}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={[styles.fieldLabel, { color: themeColors.gray }]}>Descripción</Text>
            <TextInput
              style={[styles.textArea, { borderColor: themeColors.border, color: themeColors.dark, backgroundColor: themeColors.background }]}
              value={description}
              onChangeText={setDescription}
              placeholder="Ej: 2 tostadas con palta, 1 huevo revuelto, café con leche descremada"
              placeholderTextColor={themeColors.grayMid}
              multiline
              autoFocus
            />

            <Text style={[styles.fieldLabel, { color: themeColors.gray }]}>Sugerencias / alternativas (opcional)</Text>
            <TextInput
              style={[styles.textArea, { borderColor: themeColors.border, color: themeColors.dark, backgroundColor: themeColors.background }]}
              value={suggestions}
              onChangeText={setSuggestions}
              placeholder="Ej: Podés reemplazar el café por té o mate cocido"
              placeholderTextColor={themeColors.grayMid}
              multiline
            />

            <View style={styles.modalActions}>
              <Pressable style={[styles.cancelBtn, { borderColor: themeColors.border }]} onPress={onClose}>
                <Text style={[styles.cancelBtnText, { color: themeColors.gray }]}>Cancelar</Text>
              </Pressable>
              <Pressable
                style={[styles.saveBtn, { backgroundColor: themeColors.primary }, isSaving && { opacity: 0.6 }]}
                onPress={handleSave}
                disabled={isSaving}
              >
                {isSaving ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.saveBtnText}>Guardar</Text>}
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// ── Main screen ───────────────────────────────────────────────────────────────

export default function MealPlanScreen({ route, user }) {
  // nutritionistId comes from route params when nutritionist opens this screen
  // patientId is always required; nutritionistId is required for nutritionist view
  const { patientId, patientName, nutritionistId } = route.params || {};
  const isNutritionist = user.userType === 'nutritionist';
  const nutId = nutritionistId || (isNutritionist ? user.id : null);

  const { resolvedTheme } = useAppTheme();
  const themeColors = useMemo(() => getThemeColors(resolvedTheme), [resolvedTheme]);

  const [items, setItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const endpoint = `/nutritionists/${nutId}/patients/${patientId}/meal-plan-items`;

  const load = useCallback(async () => {
    if (!nutId || !patientId) return;
    setIsLoading(true);
    try {
      const data = await apiRequest(endpoint);
      setItems(data.items || []);
    } catch {
      // silently fail
    } finally {
      setIsLoading(false);
    }
  }, [endpoint, nutId, patientId]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function handleCreate(fields) {
    try {
      const data = await apiRequest(endpoint, { method: 'POST', body: JSON.stringify(fields) });
      if (data.item) setItems((prev) => [...prev, data.item].sort((a, b) => a.sort_order - b.sort_order));
    } catch {
      Alert.alert('Error', 'No se pudo agregar');
    } finally {
      setShowModal(false);
      setEditing(null);
    }
  }

  async function handleUpdate(id, fields) {
    try {
      const data = await apiRequest(`${endpoint}/${id}`, { method: 'PATCH', body: JSON.stringify(fields) });
      if (data.item) {
        setItems((prev) => prev.map((it) => (it.id === id ? data.item : it)).sort((a, b) => a.sort_order - b.sort_order));
      }
    } catch {
      Alert.alert('Error', 'No se pudo actualizar');
    } finally {
      setShowModal(false);
      setEditing(null);
    }
  }

  async function handleDelete(id) {
    Alert.alert('Eliminar', '¿Eliminás este ítem del plan?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: async () => {
          setDeletingId(id);
          try {
            await apiRequest(`${endpoint}/${id}`, { method: 'DELETE' });
            setItems((prev) => prev.filter((it) => it.id !== id));
          } catch {
            Alert.alert('Error', 'No se pudo eliminar');
          } finally {
            setDeletingId(null);
          }
        },
      },
    ]);
  }

  const grouped = useMemo(() => {
    const map = {};
    for (const it of items) {
      if (!map[it.meal_type]) map[it.meal_type] = [];
      map[it.meal_type].push(it);
    }
    return MEAL_TYPES.filter((m) => map[m.key]).map((m) => ({ ...m, items: map[m.key] }));
  }, [items]);

  if (!nutId || !patientId) {
    return (
      <View style={[styles.center, { backgroundColor: themeColors.background }]}>
        <Text style={[styles.emptyText, { color: themeColors.gray }]}>Parámetros incompletos.</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: themeColors.background }]}>
      {/* Header */}
      <View style={[styles.headerStrip, { backgroundColor: themeColors.white, borderBottomColor: themeColors.border }]}>
        <View>
          <Text style={[styles.headerTitle, { color: themeColors.dark }]}>Plan de comidas</Text>
          {patientName && <Text style={[styles.headerSub, { color: themeColors.gray }]}>{patientName}</Text>}
        </View>
        {isNutritionist && (
          <Pressable style={[styles.addBtn, { backgroundColor: themeColors.primary }]} onPress={() => { setEditing(null); setShowModal(true); }}>
            <Ionicons name="add" size={20} color="#fff" />
            <Text style={styles.addBtnText}>Agregar</Text>
          </Pressable>
        )}
      </View>

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={themeColors.primary} />
        </View>
      ) : items.length === 0 ? (
        <View style={styles.center}>
          <Ionicons name="restaurant-outline" size={52} color={themeColors.grayMid} />
          <Text style={[styles.emptyTitle, { color: themeColors.dark }]}>Sin plan definido</Text>
          <Text style={[styles.emptyText, { color: themeColors.gray }]}>
            {isNutritionist
              ? 'Creá el plan de comidas para que el paciente lo vea como referencia al registrar.'
              : 'Tu nutricionista aún no creó un plan de comidas para vos.'}
          </Text>
          {isNutritionist && (
            <Pressable style={[styles.emptyBtn, { backgroundColor: themeColors.primary }]} onPress={() => setShowModal(true)}>
              <Text style={styles.emptyBtnText}>Crear plan</Text>
            </Pressable>
          )}
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scroll}>
          {!isNutritionist && (
            <View style={[styles.infoBox, { backgroundColor: themeColors.primaryLight, borderColor: themeColors.primary }]}>
              <Ionicons name="information-circle-outline" size={16} color={themeColors.primary} />
              <Text style={[styles.infoText, { color: themeColors.primary }]}>
                Este es tu plan de referencia. Úsalo como guía al registrar tus comidas.
              </Text>
            </View>
          )}

          {grouped.map((group) => (
            <View key={group.key} style={styles.mealGroup}>
              <View style={[styles.mealGroupHeader, { backgroundColor: themeColors.primaryLight }]}>
                <Ionicons name={group.icon} size={16} color={themeColors.primary} />
                <Text style={[styles.mealGroupTitle, { color: themeColors.primary }]}>{group.label}</Text>
              </View>
              {group.items.map((item) => (
                <View
                  key={item.id}
                  style={[styles.itemCard, { backgroundColor: themeColors.white, borderColor: themeColors.border }, shadows.sm]}
                >
                  <View style={styles.itemContent}>
                    <Text style={[styles.itemDesc, { color: themeColors.dark }]}>{item.description}</Text>
                    {item.suggestions ? (
                      <View style={[styles.suggestionsBox, { backgroundColor: themeColors.grayLight, borderLeftColor: themeColors.grayMid }]}>
                        <Text style={[styles.suggestionsLabel, { color: themeColors.grayMid }]}>Sugerencias</Text>
                        <Text style={[styles.suggestionsText, { color: themeColors.darkMid }]}>{item.suggestions}</Text>
                      </View>
                    ) : null}
                  </View>
                  {isNutritionist && (
                    <View style={styles.itemActions}>
                      <Pressable onPress={() => { setEditing(item); setShowModal(true); }} style={styles.actionBtn}>
                        <Ionicons name="pencil-outline" size={16} color={themeColors.gray} />
                      </Pressable>
                      {deletingId === item.id ? (
                        <ActivityIndicator size="small" color={themeColors.accent} />
                      ) : (
                        <Pressable onPress={() => handleDelete(item.id)} style={styles.actionBtn}>
                          <Ionicons name="trash-outline" size={16} color={themeColors.accent} />
                        </Pressable>
                      )}
                    </View>
                  )}
                </View>
              ))}
            </View>
          ))}
        </ScrollView>
      )}

      {isNutritionist && (
        <EditModal
          visible={showModal}
          initial={editing}
          themeColors={themeColors}
          onSave={(fields) => editing ? handleUpdate(editing.id, fields) : handleCreate(fields)}
          onClose={() => { setShowModal(false); setEditing(null); }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.md, gap: 12 },
  headerStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 16, fontWeight: '700' },
  headerSub: { fontSize: 12 },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 7, borderRadius: radius.full },
  addBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  emptyTitle: { fontSize: 18, fontWeight: '700', textAlign: 'center' },
  emptyText: { textAlign: 'center', fontSize: 14, lineHeight: 22 },
  emptyBtn: { paddingHorizontal: 24, paddingVertical: 11, borderRadius: radius.full, marginTop: 4 },
  emptyBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },

  scroll: { padding: spacing.md, gap: 16, paddingBottom: 40 },
  infoBox: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, padding: 12, borderRadius: radius.md, borderWidth: 1 },
  infoText: { flex: 1, fontSize: 13, lineHeight: 18 },

  mealGroup: { gap: 8 },
  mealGroupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.md,
  },
  mealGroupTitle: { fontWeight: '700', fontSize: 14 },

  itemCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    borderRadius: radius.md,
    borderWidth: 1,
    padding: 12,
  },
  itemContent: { flex: 1, gap: 8 },
  itemDesc: { fontSize: 14, lineHeight: 20 },
  suggestionsBox: { borderLeftWidth: 3, paddingLeft: 10, paddingVertical: 4, borderRadius: 4 },
  suggestionsLabel: { fontSize: 10, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.4 },
  suggestionsText: { fontSize: 13, lineHeight: 18 },
  itemActions: { flexDirection: 'row', gap: 4 },
  actionBtn: { padding: 6 },

  // Modal
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center' },
  overlayScroll: { flexGrow: 1, justifyContent: 'center', padding: spacing.md },
  modalCard: { borderRadius: radius.xl, padding: spacing.md, gap: 12 },
  modalTitle: { fontSize: 18, fontWeight: '700', marginBottom: 4 },
  fieldLabel: { fontSize: 13, fontWeight: '600' },
  typeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  typeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1.5,
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  typeChipText: { fontSize: 12, fontWeight: '600' },
  textArea: {
    borderWidth: 1.5,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    minHeight: 80,
    textAlignVertical: 'top',
  },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 4 },
  cancelBtn: { flex: 1, borderWidth: 1.5, borderRadius: radius.full, alignItems: 'center', paddingVertical: 11 },
  cancelBtnText: { fontWeight: '600', fontSize: 14 },
  saveBtn: { flex: 1, borderRadius: radius.full, alignItems: 'center', paddingVertical: 11 },
  saveBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
});
