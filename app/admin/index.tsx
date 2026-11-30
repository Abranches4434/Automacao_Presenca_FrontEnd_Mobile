import { useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuth } from '../../src/context/AuthContext';
import { GRUPOS, LISTA } from '../../src/admin/recursos';
import { Card, ScreenHeader } from '../../src/components/ui';
import { colors } from '../../src/theme';

export default function AdminInicio() {
  const { sessao, sair } = useAuth();
  const router = useRouter();
  useEffect(() => { if (!sessao) router.replace('/'); }, [sessao]);

  return (
    <View style={st.c}>
      <ScreenHeader subtitle="Administração" title={sessao?.nome ?? ''}
        right={<Pressable onPress={sair} hitSlop={10}><Ionicons name="log-out-outline" size={26} color="#fff" /></Pressable>} />
      <ScrollView contentContainerStyle={st.corpo}>
        {GRUPOS.map((g) => (
          <View key={g} style={{ gap: 10 }}>
            <Text style={st.grupo}>{g}</Text>
            {LISTA.filter((r) => r.grupo === g).map((r) => (
              <Pressable key={r.chave} onPress={() => router.push({ pathname: '/admin/[recurso]', params: { recurso: r.chave } })}>
                <Card style={st.linha}>
                  <View style={st.icone}><Ionicons name={r.icone} size={22} color={colors.primary} /></View>
                  <Text style={st.titulo}>{r.titulo}</Text>
                  <Ionicons name="chevron-forward" size={20} color={colors.accent} />
                </Card>
              </Pressable>
            ))}
          </View>
        ))}
        <View style={{ gap: 10 }}>
          <Text style={st.grupo}>Minha conta</Text>
          <Pressable onPress={() => router.push({ pathname: '/trocar-senha', params: { modo: 'menu' } })}>
            <Card style={st.linha}>
              <View style={st.icone}><Ionicons name="key-outline" size={22} color={colors.primary} /></View>
              <Text style={st.titulo}>Alterar minha senha</Text>
              <Ionicons name="chevron-forward" size={20} color={colors.accent} />
            </Card>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}
const st = StyleSheet.create({
  c: { flex: 1, backgroundColor: colors.bg }, corpo: { padding: 16, gap: 20, paddingBottom: 40 },
  grupo: { fontSize: 14, fontWeight: '800', color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.5 },
  linha: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 },
  icone: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  titulo: { flex: 1, fontSize: 16, fontWeight: '700', color: colors.text },
});
