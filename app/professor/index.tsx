import { useCallback, useEffect, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useAuth } from '../../src/context/AuthContext';
import { abrirChamada, aulasHoje, encerrarChamada } from '../../src/api/services';
import { errMsg } from '../../src/api/client';
import { Aula } from '../../src/api/types';
import { Button, Card, CheckinIcon, ScreenHeader } from '../../src/components/ui';
import { colors } from '../../src/theme';
import { fmtHora } from '../../src/utils/format';

export default function Professor() {
  const { sessao, sair } = useAuth();
  const router = useRouter();
  const [aulas, setAulas] = useState<Aula[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  useEffect(() => { if (!sessao) router.replace('/'); }, [sessao]);

  const carregar = useCallback(async () => {
    if (!sessao) return; // ao sair, a sessão some: não pode buscar nada
    try { setAulas(await aulasHoje()); } catch (e) { Alert.alert('Erro', errMsg(e)); }
  }, [sessao]);
  useFocusEffect(useCallback(() => { carregar(); }, [carregar]));
  const atualizar = async () => { setRefreshing(true); await carregar(); setRefreshing(false); };

  const alternar = async (a: Aula) => {
    setBusy(a.id);
    try {
      if (a.aberta) await encerrarChamada(a.id);
      else await abrirChamada(a.id);
      await carregar();
    }
    catch (e) { Alert.alert('Erro', errMsg(e)); }
    finally { setBusy(null); }
  };

  return (
    <View style={st.c}>
      <ScreenHeader subtitle="Professor(a)" title={sessao?.nome ?? ''}
        right={<Pressable onPress={sair} hitSlop={10}><Ionicons name="log-out-outline" size={26} color="#fff" /></Pressable>} />
      <View style={st.body}>
        <Text style={st.h}>Aulas de hoje</Text>
        <FlatList data={aulas} keyExtractor={(a) => a.id} contentContainerStyle={{ gap: 12, paddingBottom: 24 }}
          refreshing={refreshing} onRefresh={atualizar}
          ListEmptyComponent={<Text style={{ color: colors.muted }}>Nenhuma aula hoje.</Text>}
          renderItem={({ item }) => (
            <Pressable onPress={() => router.push({ pathname: '/professor/aula/[id]', params: { id: item.id } })}>
              <Card style={{ gap: 12 }}>
                <View style={st.top}>
                  <View style={[st.icon, item.aberta && { backgroundColor: colors.primary }]}>
                    <CheckinIcon marcada={item.aberta} size={26} color={item.aberta ? '#fff' : colors.accent} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={st.disc}>{item.disciplina}</Text>
                    <Text style={{ color: colors.muted }}>{item.horario}{item.turmaCodigo ? ` · ${item.turmaCodigo}` : ''}</Text>
                    <Text style={{ color: colors.muted, fontSize: 12 }}>Toque para ver a chamada e a varredura Bluetooth</Text>
                  </View>
                  {item.aberta ? <View style={st.live}><Text style={st.liveTxt}>● AO VIVO</Text></View>
                    : <Ionicons name="chevron-forward" size={22} color={colors.accent} />}
                </View>
                {item.aberta && (item.codigo ? (
                  <View style={st.codeBox}>
                    <Text style={st.codeLbl}>Código da chamada</Text>
                    <Text selectable style={st.code}>{item.codigo}</Text>
                    {item.expiraEm && <Text style={st.codeLbl}>Expira às {fmtHora(item.expiraEm)}</Text>}
                  </View>
                ) : <Text style={st.note}>Chamada aberta, mas o código expirou. Encerre e abra a chamada de novo.</Text>)}
                {item.status === 'AGENDADA' && <Button title="Abrir chamada" loading={busy === item.id} onPress={() => alternar(item)} />}
                {item.aberta && <Button title="Encerrar chamada" variant="danger" loading={busy === item.id} onPress={() => alternar(item)} />}
                {item.status === 'ENCERRADA' && <Text style={st.note}>Chamada encerrada.</Text>}
                {item.status === 'CANCELADA' && <Text style={st.note}>Aula cancelada.</Text>}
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
  codeBox: { backgroundColor: colors.primarySoft, borderRadius: 12, padding: 12, alignItems: 'center', gap: 2 },
  codeLbl: { color: colors.muted, fontSize: 12 },
  code: { fontSize: 34, fontWeight: '800', letterSpacing: 6, color: colors.primaryDark },
  note: { color: colors.muted, fontSize: 12 },
});
