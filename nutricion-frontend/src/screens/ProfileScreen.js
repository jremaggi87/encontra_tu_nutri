import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import PatientProfileForm from '../components/PatientProfileForm';
import NutritionistProfileForm from '../components/NutritionistProfileForm';
import { apiRequest } from '../services/api';
import { GENDER_OPTIONS } from '../services/profileOptions';
import { INSURANCE_OPTIONS } from '../services/insuranceOptions';

const parseStoredDietaryPreferences = (value) =>
  typeof value === 'string'
    ? value
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean)
    : [];

const getInitialForm = (user) => ({
  name: user?.name || '',
  email: user?.email || '',
  photoUrl: user?.photoUrl || '',
  age: user?.age ? String(user.age) : '',
  gender: user?.gender || '',
  address: user?.address || '',
  newPassword: '',
  phone: user?.phone || '',
  patientInsurance: user?.patientInsurance || '',
  dietaryPreferences: parseStoredDietaryPreferences(user?.dietaryPreferences),
  diseases: user?.diseases || '',
  searchGoal: user?.searchGoal || '',
  degree: user?.degree || '',
  specialty: user?.specialty || '',
  servicesOffered: Array.isArray(user?.servicesOffered) ? user.servicesOffered : [],
  insuranceOptions: Array.isArray(user?.insuranceOptions) ? user.insuranceOptions : [],
  consultationPrice:
    user?.consultationPrice !== null && user?.consultationPrice !== undefined
      ? String(user.consultationPrice)
      : '',
});

export default function ProfileScreen({ user, onProfileUpdated, onLogout, navigation }) {
  const [form, setForm] = useState(getInitialForm(user));
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);

  useEffect(() => {
    setForm(getInitialForm(user));
  }, [user]);

  useEffect(() => {
    const loadProfile = async () => {
      if (!user?.id) return;
      setIsLoading(true);
      try {
        const data = await apiRequest(`/users/${user.id}`);
        onProfileUpdated(data.user);
      } catch (error) {
        Alert.alert('Error', error instanceof Error ? error.message : 'No se pudo cargar perfil');
      } finally {
        setIsLoading(false);
      }
    };

    loadProfile();
  }, [user?.id]);

  const createdDateText = useMemo(() => {
    if (!user?.createdAt) return 'No disponible';
    return new Date(user.createdAt).toLocaleString();
  }, [user?.createdAt]);

  const handleSave = async () => {
    if (!user?.id) {
      Alert.alert('Error', 'No hay sesión activa');
      return;
    }

    const payload = {};
    if (form.name.trim() && form.name.trim() !== user.name) payload.name = form.name.trim();
    if (form.email.trim() && form.email.trim().toLowerCase() !== user.email) {
      payload.email = form.email.trim().toLowerCase();
    }
    if (form.age.trim()) payload.age = Number(form.age.trim());
    if (form.gender !== (user.gender || '')) payload.gender = form.gender;
    if (form.photoUrl.trim() !== (user.photoUrl || '')) payload.photoUrl = form.photoUrl.trim();
    if (form.address.trim() !== (user.address || '')) payload.address = form.address.trim();
    if (form.newPassword.trim()) payload.password = form.newPassword.trim();

    if (user.userType === 'patient') {
      payload.phone = form.phone.trim();
      payload.patientInsurance = form.patientInsurance;
      payload.dietaryPreferences = form.dietaryPreferences;
      payload.diseases = form.diseases.trim();
      payload.searchGoal = form.searchGoal;
    } else {
      payload.degree = form.degree.trim();
      payload.specialty = form.specialty.trim();
      payload.servicesOffered = form.servicesOffered;
      payload.insuranceOptions = form.insuranceOptions;
      payload.consultationPrice = Number(form.consultationPrice || 0);
    }

    setIsSaving(true);
    try {
      const data = await apiRequest(`/users/${user.id}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      onProfileUpdated(data.user);
      setForm((prev) => ({ ...prev, newPassword: '' }));
      Alert.alert('Éxito', 'Perfil actualizado');
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'No se pudo actualizar perfil');
    } finally {
      setIsSaving(false);
    }
  };

  const handleUploadPhoto = async () => {
    if (!user?.id) {
      Alert.alert('Error', 'No hay sesión activa');
      return;
    }

    setIsUploadingPhoto(true);
    try {
      const ImagePicker = await import('expo-image-picker');
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (permission.status !== 'granted') {
        Alert.alert('Permiso requerido', 'Debes habilitar permisos para elegir una imagen.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 0.9,
      });

      if (result.canceled || !result.assets?.[0]?.uri) {
        return;
      }

      const asset = result.assets[0];
      const Manipulator = await import('expo-image-manipulator');
      const { manipulateAsync, SaveFormat } = Manipulator;
      const manipulated = await manipulateAsync(asset.uri, [{ resize: { width: 900 } }], {
        compress: 0.7,
        format: SaveFormat.JPEG,
        base64: true,
      });

      if (!manipulated.base64) {
        return;
      }

      const data = await apiRequest(`/users/${user.id}/photo/upload`, {
        method: 'POST',
        body: JSON.stringify({
          userId: user.id,
          base64: manipulated.base64,
          mimeType: 'image/jpeg',
        }),
      });

      if (data?.user) {
        onProfileUpdated(data.user);
      } else if (data?.photoUrl) {
        onProfileUpdated({ ...user, photoUrl: data.photoUrl });
      }
      setForm((prev) => ({ ...prev, photoUrl: data?.photoUrl || prev.photoUrl }));
      Alert.alert('Listo', 'Foto de perfil actualizada');
    } catch (error) {
      Alert.alert(
        'Error',
        error instanceof Error
          ? error.message.includes('expo-image-picker') || error.message.includes('expo-image-manipulator')
            ? 'Instala dependencias: npx expo install expo-image-picker expo-image-manipulator'
            : error.message
          : 'No se pudo subir la foto'
      );
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.title}>Mi Perfil</Text>
      <Text style={styles.subtitle}>Administra tus datos personales</Text>

      <View style={styles.card}>
        <Text style={styles.label}>Tipo de cuenta</Text>
        <Text style={styles.badge}>
          {user?.userType === 'nutritionist' ? 'Nutricionista' : 'Paciente'}
        </Text>

        <Text style={styles.label}>Nombre</Text>
        <TextInput
          style={styles.input}
          value={form.name}
          onChangeText={(value) => setForm((prev) => ({ ...prev, name: value }))}
        />

        <Text style={styles.label}>Correo</Text>
        <TextInput
          style={styles.input}
          value={form.email}
          onChangeText={(value) => setForm((prev) => ({ ...prev, email: value }))}
          autoCapitalize="none"
          keyboardType="email-address"
        />

        <Text style={styles.label}>Edad</Text>
        <TextInput
          style={styles.input}
          value={form.age}
          onChangeText={(value) => setForm((prev) => ({ ...prev, age: value }))}
          keyboardType="numeric"
        />

        <Text style={styles.label}>Foto de perfil (URL)</Text>
        <TextInput
          style={styles.input}
          value={form.photoUrl}
          onChangeText={(value) => setForm((prev) => ({ ...prev, photoUrl: value }))}
          autoCapitalize="none"
        />
        {form.photoUrl ? (
          <Image source={{ uri: form.photoUrl }} style={styles.avatarPreview} resizeMode="cover" />
        ) : null}
        <TouchableOpacity
          style={[styles.secondaryButton, isUploadingPhoto && styles.buttonDisabled]}
          onPress={handleUploadPhoto}
          disabled={isUploadingPhoto}
        >
          <Text style={styles.secondaryButtonText}>
            {isUploadingPhoto ? 'Subiendo foto...' : 'Subir foto desde galería'}
          </Text>
        </TouchableOpacity>

        <Text style={styles.label}>Género</Text>
        <View style={styles.optionsWrap}>
          {GENDER_OPTIONS.map((option) => {
            const selected = form.gender === option;
            return (
              <TouchableOpacity
                key={option}
                style={[styles.optionChip, selected && styles.optionChipActive]}
                onPress={() => setForm((prev) => ({ ...prev, gender: option }))}
              >
                <Text style={[styles.optionChipText, selected && styles.optionChipTextActive]}>
                  {option}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={styles.label}>Dirección</Text>
        <TextInput
          style={styles.input}
          value={form.address}
          onChangeText={(value) => setForm((prev) => ({ ...prev, address: value }))}
        />

        {user?.userType === 'patient' ? (
          <>
            <Text style={styles.label}>Obra social / prepaga del paciente</Text>
            <View style={styles.optionsWrap}>
              {INSURANCE_OPTIONS.map((option) => {
                const selected = form.patientInsurance === option;
                return (
                  <TouchableOpacity
                    key={option}
                    style={[styles.optionChip, selected && styles.optionChipActive]}
                    onPress={() => setForm((prev) => ({ ...prev, patientInsurance: option }))}
                  >
                    <Text
                      style={[styles.optionChipText, selected && styles.optionChipTextActive]}
                    >
                      {option}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <PatientProfileForm form={form} setForm={setForm} styles={styles} />
          </>
        ) : (
          <>
            <NutritionistProfileForm form={form} setForm={setForm} styles={styles} />
            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={() => navigation.navigate('NutritionistAvailability')}
            >
              <Text style={styles.secondaryButtonText}>Gestionar disponibilidad</Text>
            </TouchableOpacity>
          </>
        )}

        <Text style={styles.label}>Nueva contraseña (opcional)</Text>
        <TextInput
          style={styles.input}
          value={form.newPassword}
          onChangeText={(value) => setForm((prev) => ({ ...prev, newPassword: value }))}
          secureTextEntry
        />

        <Text style={styles.meta}>Creado: {createdDateText}</Text>

        <TouchableOpacity
          style={[styles.primaryButton, (isLoading || isSaving) && styles.buttonDisabled]}
          onPress={handleSave}
          disabled={isLoading || isSaving}
        >
          <Text style={styles.primaryText}>
            {isSaving ? 'Guardando...' : isLoading ? 'Cargando...' : 'Guardar cambios'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.logoutButton} onPress={onLogout}>
          <Text style={styles.logoutText}>Cerrar sesión</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    backgroundColor: '#fff',
    padding: 20,
  },
  title: {
    fontSize: 30,
    fontWeight: 'bold',
    color: '#2E8B57',
    marginTop: 30,
  },
  subtitle: {
    color: '#666',
    marginTop: 8,
    marginBottom: 20,
    fontSize: 16,
  },
  card: {
    borderWidth: 1,
    borderColor: '#e4e4e4',
    borderRadius: 12,
    padding: 16,
  },
  label: {
    fontSize: 14,
    color: '#444',
    marginBottom: 6,
    marginTop: 12,
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: '#E8F5E9',
    color: '#2E8B57',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    fontWeight: '600',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    padding: 12,
    fontSize: 16,
  },
  avatarPreview: {
    width: 96,
    height: 96,
    borderRadius: 48,
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  optionsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 6,
  },
  optionChip: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  optionChipActive: {
    borderColor: '#2E8B57',
    backgroundColor: '#E8F5E9',
  },
  optionChipText: {
    color: '#666',
    fontSize: 13,
  },
  optionChipTextActive: {
    color: '#2E8B57',
    fontWeight: '700',
  },
  meta: {
    marginTop: 14,
    color: '#666',
    fontSize: 13,
  },
  primaryButton: {
    backgroundColor: '#2E8B57',
    padding: 16,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 18,
  },
  secondaryButton: {
    marginTop: 10,
    borderWidth: 1,
    borderColor: '#2E8B57',
    padding: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: '#2E8B57',
    fontWeight: '700',
  },
  primaryText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  logoutButton: {
    marginTop: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#cc3a3a',
    padding: 12,
    borderRadius: 10,
  },
  logoutText: {
    color: '#cc3a3a',
    fontWeight: '600',
  },
});
