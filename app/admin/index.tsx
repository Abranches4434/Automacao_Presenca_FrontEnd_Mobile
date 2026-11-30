import React, { useEffect, useState } from 'react';
import { Alert, FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { api, errMsg } from '../../src/api/client';
import { useAuth } from '../../src/context/AuthContext';

type Usuario = {
  id: string;
  nome: string;
  email: string;
  administrador: boolean;
  status: boolean;
};

export default function AdminScreen() {
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const { sair } = useAuth();
  const router = useRouter();

  useEffect(() => {
    api.get('/usuarios', { params: { size: 50 } })
      .then((response) => {
        const content = response.data?.content;
        if (Array.isArray(content)) setUsuarios(content);
      })
      .catch((e) => Alert.alert('Erro', String(errMsg(e))));
  }, []);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Painel do Administrador</Text>
        <TouchableOpacity onPress={() => { sair(); router.replace('/'); }}>
          <Text style={styles.logoutText}>Sair</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.subtitle}>Usuários cadastrados no sistema:</Text>

      <FlatList
        data={usuarios}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{item.nome}</Text>
            <Text style={styles.cardSubtitle}>{item.email}</Text>
            <Text style={styles.cardBadge}>
              {item.administrador ? 'ADMIN' : item.status ? 'ATIVO' : 'INATIVO'}
            </Text>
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
  cardBadge: { fontSize: 12, color: '#40739e', fontWeight: 'bold', marginTop: 6 },
});
