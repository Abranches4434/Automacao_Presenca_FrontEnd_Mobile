// app/admin/index.tsx
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View, FlatList, TouchableOpacity, Alert } from 'react-native';
import { apiClient } from '../../src/api/client';
import { useAuth } from '../../src/context/AuthContext';
import { useRouter } from 'expo-router';

export default function AdminScreen() {
  const [usuarios, setUsuarios] = useState([]);
  const { signOut } = useAuth();
  const router = useRouter();

  useEffect(() => {
    carregarUsuarios();
  }, []);

  async function carregarUsuarios() {
    try {
      const response = await apiClient.get('/api/usuarios');
      setUsuarios(response.data);
    } catch (e) {
      Alert.alert('Erro', 'Não foi possível carregar os usuários.');
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Painel do Administrador</Text>
        <TouchableOpacity onPress={() => { signOut(); router.replace('/'); }}>
          <Text style={styles.logoutText}>Sair</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.subtitle}>Usuários Cadastrados no Sistema:</Text>
      
      <FlatList
        data={usuarios}
        keyExtractor={(item: any) => item.id.toString()}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{item.nome}</Text>
            <Text style={styles.cardSubtitle}>{item.email} - [{item.role}]</Text>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f1f2f6', padding: 16, paddingTop: 48 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: '#222' },
  logoutText: { color: '#eb4d4b', fontWeight: 'bold', fontSize: 16 },
  subtitle: { fontSize: 16, fontWeight: '600', marginBottom: 12, color: '#555' },
  card: { backgroundColor: '#fff', padding: 16, borderRadius: 8, marginBottom: 10, elevation: 2 },
  cardTitle: { fontSize: 16, fontWeight: 'bold', color: '#333' },
  cardSubtitle: { fontSize: 14, color: '#666', marginTop: 4 },
});