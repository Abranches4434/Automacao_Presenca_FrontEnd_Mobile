import { useCallback, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useAuth } from '../../src/context/AuthContext';
import { useBeaconScanner } from '../../src/ble/useBeaconScanner';
import { minhasDisciplinas, registrarPresenca } from '../../src/api/services';
import { errMsg } from '../../src/api/client';
import { Disciplina } from '../../src/api/types';
import { Card, ScreenHeader } from '../../src/components/ui';
import { colors } from '../../src/theme';
import { fmtData, fmtHora } from '../../src/utils/format';

export default function Aluno() {
  const { sessao, sair } = useAuth();
  const router = useRouter();
  const [disc, setDisc] = useState<Disciplina[]>([]);
  const carregar = useCallback(() => minhasDisciplinas().then(setDisc).catch((e) => Alert.alert('Erro', String(errMsg(e)))), []);
  useFocusEffect(useCallback(() => { carregar(); }, [carregar]));

  const onToken = useCallback(async (token: string) => {
    try { await registrarPresenca(token); Alert.alert('✅ Presença registrada!'); }
    catch (e) { Alert.alert('Não foi possível registrar', String(errMsg(e))); }
    carregar();
  }, [carregar]);
  const { scanning, start } = useBeaconScanner(onToken);

  const atual = disc.find((d) => d.aulaAtual);
  const aula = atual?.aulaAtual;
  const marcada = !!aula?.registradoEm;

  return (
    <View style={st.c}>
      <ScreenHeader subtitle="Olá," title={sessao?.nome ?? ''} style={{ paddingBottom: 90 }}
        right={<Pressable onPress={() => { sair(); router.replace('/'); }} hitSlop={10}><Ionicons name="log-out-outline" size={26} color="#fff" /></Pressable>} />

      <View style={st.body}>
        <Card style={[st.checkin, marcada && st.checkinOn]}>
          <Pressable onPress={start} disabled={scanning || marcada || !aula}
            style={[st.circle, marcada ? st.circleOn : st.circleOff]}>
            <MaterialCommunityIcons size={52}
              name={marcada ? 'map-marker-check' : scanning ? 'map-marker-radius' : 'map-marker-outline'}
              color={marcada ? colors.primary : colors.accent} />
          </Pressable>
          <Text style={[st.cTitle, marcada && st.onDark]}>
            {!aula ? 'Nenhuma aula agora' : marcada ? 'Presença registrada' : scanning ? 'Procurando a sala...' : 'Presença não registrada'}
          </Text>
          <Text style={[st.cSub, marcada && { color: colors.onPrimarySoft }]}>
            {!aula ? 'Quando houver chamada aberta, ela aparece aqui'
              : marcada ? `${fmtData(aula.registradoEm!)} às ${fmtHora(aula.registradoEm!)} · ${atual!.nome}`
              : `${atual!.nome} · ${aula.horario}\nToque no marcador para registrar`}
          </Text>
        </Card>

        <Text style={st.h}>Minhas disciplinas</Text>
        <FlatList data={disc} keyExtractor={(d) => d.id} contentContainerStyle={{ gap: 10, paddingBottom: 24 }}
          renderItem={({ item }) => {
            const pct = item.totalAulas ? Math.round((item.presencas / item.totalAulas) * 100) : 100;
            return (
              <Pressable onPress={() => router.push({ pathname: '/aluno/disciplina/[id]', params: { id: item.id, nome: item.nome } })}>
                <Card style={{ gap: 10 }}>
                  <View style={st.row}>
                    <View style={{ flex: 1 }}>
                      <Text style={st.disc}>{item.nome}</Text>
                      <Text style={{ color: colors.muted }}>{item.professor}</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={22} color={colors.accent} />
                  </View>
                  <View style={st.bar}><View style={[st.barFill, { width: `${pct}%` }]} /></View>
                  <Text style={{ color: colors.muted, fontSize: 12 }}>{pct}% de frequência · {item.presencas}/{item.totalAulas} aulas</Text>
                </Card>
              </Pressable>
            );
          }} />
      </View>
    </View>
  );
}
const st = StyleSheet.create({
  c: { flex: 1, backgroundColor: colors.bg }, body: { flex: 1, paddingHorizontal: 16 },
  checkin: { marginTop: -62, alignItems: 'center', paddingVertical: 22, gap: 6 },
  checkinOn: { backgroundColor: colors.primary },
  circle: { width: 104, height: 104, borderRadius: 52, alignItems: 'center', justifyContent: 'center' },
  circleOff: { backgroundColor: colors.primarySoft, borderWidth: 2.5, borderStyle: 'dashed', borderColor: colors.accent },
  circleOn: { backgroundColor: '#fff' },
  cTitle: { fontSize: 18, fontWeight: '800', marginTop: 8, color: colors.text }, onDark: { color: '#fff' },
  cSub: { color: colors.muted, textAlign: 'center', fontSize: 13 },
  h: { fontSize: 18, fontWeight: '700', marginVertical: 14, color: colors.text },
  row: { flexDirection: 'row', alignItems: 'center' }, disc: { fontWeight: '700', fontSize: 15, color: colors.text },
  bar: { height: 8, borderRadius: 4, backgroundColor: colors.primarySoft, overflow: 'hidden' },
  barFill: { height: 8, borderRadius: 4, backgroundColor: colors.accent },
});
