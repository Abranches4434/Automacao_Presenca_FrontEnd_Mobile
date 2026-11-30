// app/index.tsx
import React, { useState } from 'react';
import { 
  StyleSheet, Text, View, TextInput, TouchableOpacity, 
  KeyboardAvoidingView, Platform, ScrollView, Alert 
} from 'react-native';
import { useAuth } from '../src/context/AuthContext';
import { useRouter } from 'expo-router';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const { signIn } = useAuth();
  const router = useRouter();

  async function handleLogin() {
    try {
      const data = await signIn(email, senha);
      const role = data.usuario.role || data.usuario.tipo;

      if (role === 'ADMIN') router.replace('/admin');
      else if (role === 'PROFESSOR') router.replace('/professor');
      else router.replace('/aluno');
    } catch (err: any) {
      Alert.alert('Erro no Login', err.message);
    }
  }

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'} 
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
        <View style={styles.formContainer}>
          <Text style={styles.title}>Automação de Presença</Text>
          
          <TextInput
            style={styles.input}
            placeholder="E-mail institucional"
            placeholderTextColor="#888"
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
          />

          <TextInput
            style={styles.input}
            placeholder="Senha"
            placeholderTextColor="#888"
            secureTextEntry
            value={senha}
            onChangeText={setSenha}
          />

          <TouchableOpacity style={styles.button} onPress={handleLogin}>
            <Text style={styles.buttonText}>Entrar</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f6fa' },
  scrollContainer: { flexGrow: 1, justifyContent: 'center', padding: 20 },
  formContainer: { backgroundColor: '#fff', padding: 24, borderRadius: 12, elevation: 4 },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 24, textAlign: 'center', color: '#2f3640' },
  input: { borderWidth: 1, borderColor: '#dcdde1', padding: 12, borderRadius: 8, marginBottom: 16, fontSize: 16, backgroundColor: '#fbc53110' },
  button: { backgroundColor: '#40739e', padding: 14, borderRadius: 8, alignItems: 'center' },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
});