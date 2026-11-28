import { useCallback, useState } from 'react';
import { Alert, FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useAuth } from '../../src/context/AuthContext';
import { abrirChamada, abrirChamadaReal, aulasHoje, aulasReais, detectarPresencasBle, fecharChamada, fecharChamadaReal } from '../../src/api/services';
import { errMsg } from '../../src/api/client';
import { Aula, AulaBackend, ResultadoDeteccaoBle } from '../../src/api/types';
import { usePresenceScanner } from '../../src/ble/usePresenceScanner';
import { Button, Card, CheckinIcon, ScreenHeader } from '../../src/components/ui';
import { colors } from '../../src/theme';

export default function Professor() {
  const { sessao, sair } = useAuth();
  const router = useRouter();
  const [aulas, setAulas] = useState<Aula[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [aulasBle, setAulasBle] = useState<AulaBackend[]>([]);
  const [busyBle, setBusyBle] = useState<string | null>(null);
  const [aulaVarreduraId, setAulaVarreduraId] = useState<string | null>(null);
  const [resultados, setResultados] = useState<ResultadoDeteccaoBle[]>([]);

  const carregar = useCallback(() => aulasHoje().then(setAulas).catch((e) => Alert.alert('Erro', String(errMsg(e)))), []);
  const carregarBle = useCallback(() => aulasReais().then(setAulasBle).catch((e) => Alert.alert('Erro', String(errMsg(e)))), []);
  useFocusEffect(useCallback(() => { carregar(); carregarBle(); }, [carregar, carregarBle]));

  const aoDetectar = useCallback(async (deteccoes: { identificador: string; rssi: number }[]) => {
    if (!aulaVarreduraId) return;
    try {
      const itens = await detectarPresencasBle(aulaVarreduraId, deteccoes);
      setResultados(itens);
      Alert.alert('Varredura concluída', `${itens.filter((i) => i.status === 'REGISTRADA').length} presença(s) registrada(s).`);
      await carregarBle();
    } catch (e) {
      Alert.alert('Erro na varredura', String(errMsg(e)));
    }
  }, [aulaVarreduraId, carregarBle]);

  const { scanning, erro: erroScan, iniciar, parar } = usePresenceScanner(aoDetectar);

  const alternarBle = async (a: AulaBackend) => {
    setBusyBle(a.id);
    try {
      if (a.status === 'CHAMADA_ABERTA') {
        if (aulaVarreduraId === a.id) { parar(); setAulaVarreduraId(null); }
        await fecharChamadaReal(a.id);
      } else {
        await abrirChamadaReal(a.id);
      }
      await carregarBle();
    } catch (e) {
      Alert.alert('Erro', String(errMsg(e)));
    } finally {
      setBusyBle(null);
    }
  };

  const varrer = async (a: AulaBackend) => {
    setAulaVarreduraId(a.id);
    setResultados([]);
    await iniciar();
  };

  const alternar = async (a: Aula) => {
    setBusy(a.id);
    try {
      if (a.aberta) await fecharChamada(a.id);
      else await abrirChamada(a.id);
      await carregar();
    }
    catch (e) { Alert.alert('Erro', String(errMsg(e))); }
    finally { setBusy(null); }
  };

  return (
    <View style={st.c}>
      <ScreenHeader subtitle="Professor(a)" title={sessao?.nome ?? ''}
        right={<Pressable onPress={() => { sair(); router.replace('/'); }} hitSlop={10}><Ionicons name="log-out-outline" size={26} color="#fff" /></Pressable>} />
      <View style={st.body}>
        <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
          <Text style={st.h}>Aulas de hoje (simulação)</Text>
          <FlatList data={aulas} keyExtractor={(a) => a.id} scrollEnabled={false} contentContainerStyle={{ gap: 12 }}
            renderItem={({ item }) => (
              <Pressable onPress={() => router.push({ pathname: '/professor/aula/[id]', params: { id: item.id } })}>
                <Card style={{ gap: 12 }}>
                  <View style={st.top}>
                    <View style={{ ...st.icon, ...(item.aberta ? { backgroundColor: colors.primary } : {}) }}>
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

          <Text style={st.h}>Presença BLE (backend real)</Text>
          {aulasBle.length === 0 && <Text style={st.vazio}>Nenhuma aula real retornada para hoje.</Text>}
          {aulasBle.map((a) => (
            <Card key={a.id} style={{ gap: 10, marginBottom: 12 }}>
              <Text style={st.disc}>Turma {a.turmaId?.slice(0, 8) ?? '—'} · {a.horaInicio}–{a.horaFim}</Text>
              <Text style={{ color: colors.muted }}>{a.status}{a.sala ? ` · ${a.sala}` : ''}</Text>
              <View style={st.rowButtons}>
                <Button title={a.status === 'CHAMADA_ABERTA' ? 'Fechar chamada' : 'Abrir chamada'}
                  variant={a.status === 'CHAMADA_ABERTA' ? 'danger' : 'primary'}
                  loading={busyBle === a.id} onPress={() => alternarBle(a)} />
                {a.status === 'CHAMADA_ABERTA' && (
                  <Button title={scanning && aulaVarreduraId === a.id ? 'Parar varredura' : 'Varrer BLE'}
                    variant="outline"
                    onPress={() => {
                      if (scanning && aulaVarreduraId === a.id) parar();
                      else void varrer(a);
                    }} />
                )}
              </View>
            </Card>
          ))}
          {erroScan && <Text style={st.erro}>{erroScan}</Text>}
          {resultados.map((r) => (
            <Text key={r.identificador} style={st.resultado}>
              {r.nome ?? r.identificador.slice(0, 8)}: {r.status} — {r.mensagem}
            </Text>
          ))}
        </ScrollView>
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
  rowButtons: { flexDirection: 'row', gap: 8 },
  vazio: { color: colors.muted, marginBottom: 12 },
  erro: { color: colors.danger, marginBottom: 8 },
  resultado: { color: colors.text, fontSize: 12, marginBottom: 4 },
});
