import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  Alert,
  Platform,
  ScrollView,
  Image,
} from 'react-native';
import { INSURANCE_OPTIONS } from '../services/insuranceOptions';
import {
  DIETARY_PREFERENCE_OPTIONS,
  GENDER_OPTIONS,
  SPECIALTY_OPTIONS,
} from '../services/profileOptions';

const API_BASE_URL =
  Platform.OS === 'android' ? 'http://10.0.2.2:3001' : 'http://localhost:3001';

export default function RegisterScreen({ navigation }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [userType, setUserType] = useState('patient');
  const [photoUrl, setPhotoUrl] = useState('');

  const [age, setAge] = useState('');
  const [gender, setGender] = useState('');
  const [address, setAddress] = useState('');

  const [phone, setPhone] = useState('');
  const [patientInsurance, setPatientInsurance] = useState('');
  const [dietaryPreferences, setDietaryPreferences] = useState([]);
  const [diseases, setDiseases] = useState('');
  const [searchGoal, setSearchGoal] = useState('');

  const [degree, setDegree] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [insuranceOptions, setInsuranceOptions] = useState([]);
  const [consultationPrice, setConsultationPrice] = useState('');

  const [isLoading, setIsLoading] = useState(false);

  const resetForm = () => {
    setName('');
    setEmail('');
    setPassword('');
    setUserType('patient');
    setPhotoUrl('');
    setAge('');
    setGender('');
    setAddress('');
    setPhone('');
    setPatientInsurance('');
    setDietaryPreferences([]);
    setDiseases('');
    setSearchGoal('');
    setDegree('');
    setSpecialty('');
    setInsuranceOptions([]);
    setConsultationPrice('');
  };

  const validateForm = () => {
    if (!name || !email || !password || !age || !gender || !address) {
      return 'Completa nombre, mail, contraseña, edad, género y dirección';
    }

    if (userType === 'patient') {
      if (!phone || !patientInsurance || dietaryPreferences.length === 0 || !diseases || !searchGoal) {
        return 'Para paciente completa teléfono, preferencias alimentarias, enfermedades y qué buscás';
      }
    }

    if (userType === 'nutritionist') {
      if (!degree || !specialty || !consultationPrice || insuranceOptions.length === 0) {
        return 'Para nutricionista completa título, especialidad, obra social/prepaga y precio';
      }
    }

    return null;
  };

  const handleRegister = async () => {
    const validationError = validateForm();
    if (validationError) {
      Alert.alert('Error', validationError);
      return;
    }

    setIsLoading(true);
    try {
      const payload = {
        name,
        email,
        password,
        userType,
        photoUrl,
        age: Number(age),
        gender,
        address,
        ...(userType === 'patient'
          ? {
              phone,
              patientInsurance,
              dietaryPreferences,
              diseases,
              searchGoal,
            }
          : {
              degree,
              specialty,
              insuranceOptions,
              consultationPrice: Number(consultationPrice),
            }),
      };

      const response = await fetch(`${API_BASE_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        const detail = data?.supabaseError ? `\nDetalle: ${data.supabaseError}` : '';
        Alert.alert('Error', `${data.message || 'No se pudo crear la cuenta'}${detail}`);
        return;
      }

      Alert.alert(
        'Éxito',
        `Cuenta creada como ${userType === 'patient' ? 'Paciente' : 'Nutricionista'}`,
        [{ text: 'Continuar', onPress: () => navigation.replace('Login') }]
      );

      resetForm();
    } catch (error) {
      Alert.alert(
        'Error de red',
        'No fue posible conectar con el servidor. Verifica que el backend esté corriendo.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Crear Cuenta</Text>

      <Text style={styles.label}>Soy:</Text>
      <View style={styles.userTypeContainer}>
        <TouchableOpacity
          style={[styles.userTypeButton, userType === 'patient' && styles.userTypeButtonActive]}
          onPress={() => setUserType('patient')}
        >
          <Text style={[styles.userTypeText, userType === 'patient' && styles.userTypeTextActive]}>
            Paciente
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.userTypeButton,
            userType === 'nutritionist' && styles.userTypeButtonActive,
          ]}
          onPress={() => setUserType('nutritionist')}
        >
          <Text
            style={[
              styles.userTypeText,
              userType === 'nutritionist' && styles.userTypeTextActive,
            ]}
          >
            Nutricionista
          </Text>
        </TouchableOpacity>
      </View>

      <TextInput style={styles.input} placeholder="Nombre completo" value={name} onChangeText={setName} />
      <TextInput
        style={styles.input}
        placeholder="Correo electrónico"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
      />
      <TextInput
        style={styles.input}
        placeholder="Contraseña"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
      />
      <TextInput
        style={styles.input}
        placeholder="Foto de perfil (URL)"
        value={photoUrl}
        onChangeText={setPhotoUrl}
        autoCapitalize="none"
      />
      {photoUrl ? (
        <Image source={{ uri: photoUrl }} style={styles.avatarPreview} resizeMode="cover" />
      ) : null}

      <TextInput
        style={styles.input}
        placeholder="Edad"
        value={age}
        onChangeText={setAge}
        keyboardType="numeric"
      />
      <Text style={styles.label}>Género</Text>
      <View style={styles.optionsWrap}>
        {GENDER_OPTIONS.map((option) => {
          const selected = gender === option;
          return (
            <TouchableOpacity
              key={option}
              style={[styles.optionChip, selected && styles.optionChipActive]}
              onPress={() => setGender(option)}
            >
              <Text style={[styles.optionChipText, selected && styles.optionChipTextActive]}>
                {option}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
      <TextInput style={styles.input} placeholder="Dirección" value={address} onChangeText={setAddress} />

      {userType === 'patient' ? (
        <>
          <TextInput
            style={styles.input}
            placeholder="Teléfono"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
          />
          <Text style={styles.label}>Obra social / prepaga del paciente</Text>
          <View style={styles.optionsWrap}>
            {INSURANCE_OPTIONS.map((option) => {
              const selected = patientInsurance === option;
              return (
                <TouchableOpacity
                  key={option}
                  style={[styles.optionChip, selected && styles.optionChipActive]}
                  onPress={() => setPatientInsurance(option)}
                >
                  <Text style={[styles.optionChipText, selected && styles.optionChipTextActive]}>
                    {option}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          <Text style={styles.label}>Preferencias alimentarias</Text>
          <View style={styles.optionsWrap}>
            {DIETARY_PREFERENCE_OPTIONS.map((option) => {
              const selected = dietaryPreferences.includes(option);
              return (
                <TouchableOpacity
                  key={option}
                  style={[styles.optionChip, selected && styles.optionChipActive]}
                  onPress={() =>
                    setDietaryPreferences((prev) =>
                      prev.includes(option)
                        ? prev.filter((item) => item !== option)
                        : [...prev, option]
                    )
                  }
                >
                  <Text style={[styles.optionChipText, selected && styles.optionChipTextActive]}>
                    {option}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          <TextInput
            style={styles.input}
            placeholder="Enfermedades"
            value={diseases}
            onChangeText={setDiseases}
          />
          <Text style={styles.label}>¿Qué buscás?</Text>
          <View style={styles.optionsWrap}>
            {SPECIALTY_OPTIONS.map((option) => {
              const selected = searchGoal === option;
              return (
                <TouchableOpacity
                  key={option}
                  style={[styles.optionChip, selected && styles.optionChipActive]}
                  onPress={() => setSearchGoal(option)}
                >
                  <Text style={[styles.optionChipText, selected && styles.optionChipTextActive]}>
                    {option}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </>
      ) : (
        <>
          <TextInput style={styles.input} placeholder="Título" value={degree} onChangeText={setDegree} />
          <Text style={styles.label}>Especialidad</Text>
          <View style={styles.optionsWrap}>
            {SPECIALTY_OPTIONS.map((option) => {
              const selected = specialty === option;
              return (
                <TouchableOpacity
                  key={option}
                  style={[styles.optionChip, selected && styles.optionChipActive]}
                  onPress={() => setSpecialty(option)}
                >
                  <Text style={[styles.optionChipText, selected && styles.optionChipTextActive]}>
                    {option}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={styles.label}>Obra social / prepaga que atiende</Text>
          <View style={styles.optionsWrap}>
            {INSURANCE_OPTIONS.map((option) => {
              const selected = insuranceOptions.includes(option);
              return (
                <TouchableOpacity
                  key={option}
                  style={[styles.optionChip, selected && styles.optionChipActive]}
                  onPress={() =>
                    setInsuranceOptions((prev) =>
                      prev.includes(option)
                        ? prev.filter((item) => item !== option)
                        : [...prev, option]
                    )
                  }
                >
                  <Text style={[styles.optionChipText, selected && styles.optionChipTextActive]}>
                    {option}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <TextInput
            style={styles.input}
            placeholder="Precio de consulta"
            value={consultationPrice}
            onChangeText={setConsultationPrice}
            keyboardType="decimal-pad"
          />
        </>
      )}

      <TouchableOpacity
        style={[styles.registerButton, isLoading && styles.registerButtonDisabled]}
        onPress={handleRegister}
        disabled={isLoading}
      >
        <Text style={styles.registerButtonText}>
          {isLoading ? 'Creando cuenta...' : 'Crear Cuenta'}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.linkButton} onPress={() => navigation.navigate('Login')}>
        <Text style={styles.linkText}>¿Ya tienes cuenta? Inicia sesión</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
        <Text style={styles.backButtonText}>← Volver al inicio</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#fff',
    padding: 20,
    paddingTop: 40,
    paddingBottom: 40,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#2E8B57',
    marginBottom: 20,
    textAlign: 'center',
  },
  label: {
    fontSize: 16,
    color: '#333',
    marginBottom: 10,
  },
  userTypeContainer: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
  },
  userTypeButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    padding: 15,
    alignItems: 'center',
  },
  userTypeButtonActive: {
    borderColor: '#2E8B57',
    backgroundColor: '#E8F5E9',
  },
  userTypeText: {
    fontSize: 16,
    color: '#666',
  },
  userTypeTextActive: {
    color: '#2E8B57',
    fontWeight: '600',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    padding: 15,
    marginBottom: 14,
    fontSize: 16,
  },
  optionsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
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
  avatarPreview: {
    width: 96,
    height: 96,
    borderRadius: 48,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  registerButton: {
    backgroundColor: '#2E8B57',
    padding: 18,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 10,
  },
  registerButtonDisabled: {
    opacity: 0.7,
  },
  registerButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '600',
  },
  linkButton: {
    alignItems: 'center',
    marginTop: 20,
  },
  linkText: {
    color: '#2E8B57',
    fontSize: 16,
  },
  backButton: {
    marginTop: 20,
    alignItems: 'center',
  },
  backButtonText: {
    color: '#666',
    fontSize: 16,
  },
});
