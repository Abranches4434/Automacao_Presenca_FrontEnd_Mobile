import { useCallback, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useAuth } from '../../src/context/AuthContext';
import { abrirChamada, aulasHoje, fecharChamada } from '../../src/api/services';
import { errMsg } from '../../src/api/client';
import { Aula } from '../../src/api/types';
import { Button, Card, CheckinIcon, ScreenHeader } from '../../src/components/ui';
import { colors } from '../../src/theme';

export default function Professor() {
  const { sessao, sair } = useAuth();
  const router = useRouter();
  const [aulas, setAulas] = useState<Aula[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const carregar = useCallback(() => aulasHoje().then(setAulas).catch((e) => Alert.alert('Erro', String(errMsg(e)))), []);
  useFocusEffect(useCallback(() => { carregar(); }, [carregar]));

  const alternar = async (a: Aula) => {
    setBusy(a.id);
    try { a.aberta ? await fecharChamada(a.id) : await abrirChamada(a.id); await carregar(); }
    catch (e) { Alert.alert('Erro', String(errMsg(e))); }
    finally { setBusy(null); }
  };

  return (
    <View style={st.c}>
      <ScreenHeader subtitle="Professor(a)" title={sessao?.nome ?? ''}
        right={<Pressable onPress={() => { sair(); router.replace('/'); }} hitSlop={10}><Ionicons name="log-out-outline" size={26} color="#fff" /></Pressable>} />
      <View style={st.body}>
        <Text style={st.h}>Aulas de hoje</Text>
        <FlatList data={aulas} keyExtractor={(a) => a.id} contentContainerStyle={{ gap: 12, paddingBottom: 24 }}
          renderItem={({ item }) => (
            <Pressable onPress={() => router.push({ pathname: '/professor/aula/[id]', params: { id: item.id } })}>
              <Card style={{ gap: 12 }}>
                <View style={st.top}>
                  <View style={[st.icon, item.aberta && { backgroundColor: colors.primary }]}>
                    <CheckinIcon marcada={item.aberta} size={26} color={item.aberta ? '#fff' : colors.accent} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={st.disc}>{item.disciplina}</Text>
                    <Text style={{ color: colors.muted }}>{item.horario} · toque para ver a chamada</Text>
                  </View>
                  {item.aberta ? <View style={st.live}><Text style={st.liveTxt}>● AO VIVO</Text></View>
                    : <Ionicons name="chevron-forward" size={22} color={colors.accent} />}
                </View>
                {item.aberta && <Text selectable style={st.token}>Token BLE: {item.tokenBle}</Text>}
                <Button title={item.aberta ? 'Fechar chamada' : 'Abrir chamada'} variant={item.aberta ? 'danger' : 'primary'}
                  loading={busy === item.id} onPress={() => alternar(item)} />
              </Card>
            </Pressable>
          )} />
      </View>
    </View>
  );
}
const st = StyleSheet.create({
  c: { flex: 1, backgroundColor: colors.bg }, body: { flex: 1, paddingHorizontal: 16 },
  h: { fontSize: 18, fontWeight: '700', marginVertical: 16, color: colors.text },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 }, disc: { fontWeight: '700', fontSize: 16, color: colors.text },
  icon: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  live: { backgroundColor: colors.primarySoft, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99 },
  liveTxt: { color: colors.primary, fontWeight: '800', fontSize: 11 },
  token: { fontFamily: 'monospace', fontSize: 11, backgroundColor: colors.bg, padding: 8, borderRadius: 8, color: colors.muted },
});
