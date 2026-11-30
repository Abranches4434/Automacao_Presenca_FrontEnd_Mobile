import { useCallback, useEffect, useState } from 'react';
import { Alert, FlatList, KeyboardAvoidingView, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useAuth } from '../../src/context/AuthContext';
import { useBeaconAdvertiser } from '../../src/ble/useBeaconAdvertiser';
import { emitirTokenBle, minhasDisciplinas, registrarPresenca } from '../../src/api/services';
import { errMsg } from '../../src/api/client';
import { Disciplina } from '../../src/api/types';
import { Button, Card, Field, ScreenHeader } from '../../src/components/ui';
import { colors } from '../../src/theme';
import { fmtData, fmtHora } from '../../src/utils/format';

export default function Aluno() {
  const { sessao, sair } = useAuth();
  const router = useRouter();
  const [disc, setDisc] = useState<Disciplina[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [codigo, setCodigo] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [expiraEm, setExpiraEm] = useState<string | null>(null);
  const { status: statusBle, erro: erroBle, iniciar, parar } = useBeaconAdvertiser();
  useEffect(() => { if (!sessao) router.replace('/'); }, [sessao]);

  const carregar = useCallback(async () => {
    if (!sessao) return; // ao sair, a sessão some: não pode buscar nada
    try { setDisc(await minhasDisciplinas()); } catch (e) { Alert.alert('Erro', errMsg(e)); }
  }, [sessao]);
  useFocusEffect(useCallback(() => { carregar(); }, [carregar]));
  const atualizar = async () => { setRefreshing(true); await carregar(); setRefreshing(false); };

  // Aula em foco: chamada aberta que falta registrar > aula já registrada hoje > chamada aberta.
  const atual = disc.find((d) => d.aulaAtual?.aberta && !d.aulaAtual.presente) ?? disc.find((d) => d.aulaAtual?.presente) ?? disc.find((d) => d.aulaAtual?.aberta);
  const aula = atual?.aulaAtual;
  const marcada = !!aula?.presente;
  const transmitindo = statusBle === 'anunciando';

  const pararBle = useCallback(async () => { await parar(); setExpiraEm(null); }, [parar]);
  const transmitir = async () => {
    try { const t = await emitirTokenBle(); setExpiraEm(t.expiraEm); await iniciar(t.identificador); }
    catch (e) { Alert.alert('Bluetooth', errMsg(e)); }
  };
  // Enquanto transmite, confere a cada 4 s se o professor já registrou; para ao registrar ou ao expirar o identificador.
  useEffect(() => {
    if (!transmitindo) return;
    const t = setInterval(() => { if (expiraEm && Date.parse(expiraEm) < Date.now()) pararBle(); else carregar(); }, 4000);
    return () => clearInterval(t);
  }, [transmitindo, expiraEm, carregar, pararBle]);
  useEffect(() => { if (marcada && transmitindo) pararBle(); }, [marcada, transmitindo, pararBle]);

  const confirmar = async () => {
    setEnviando(true);
    try { await registrarPresenca(aula!.aulaId, codigo); setCodigo(''); Alert.alert('✅ Presença registrada!'); }
    catch (e) { Alert.alert('Não foi possível registrar', errMsg(e)); }
    finally { setEnviando(false); carregar(); }
  };

  return (
    <KeyboardAvoidingView style={st.c} behavior="padding">
      <ScreenHeader subtitle="Olá," title={sessao?.nome ?? ''} style={{ paddingBottom: 90 }}
        right={<Pressable onPress={sair} hitSlop={10}><Ionicons name="log-out-outline" size={26} color="#fff" /></Pressable>} />

      <View style={st.body}>
        <FlatList data={disc} keyExtractor={(d) => d.id} contentContainerStyle={{ gap: 10, paddingBottom: 24 }}
          refreshing={refreshing} onRefresh={atualizar} keyboardShouldPersistTaps="handled"
          ListHeaderComponent={
            <View>
              <Card style={[st.checkin, marcada && st.checkinOn]}>
                <View style={[st.circle, marcada ? st.circleOn : st.circleOff]}>
                  <MaterialCommunityIcons size={52} name={marcada ? 'map-marker-check' : transmitindo ? 'map-marker-radius' : 'map-marker-outline'}
                    color={marcada ? colors.primary : colors.accent} />
                </View>
                <Text style={[st.cTitle, marcada && st.onDark]}>
                  {!aula ? 'Nenhuma chamada aberta' : marcada ? 'Presença registrada' : 'Presença não registrada'}
                </Text>
                <Text style={[st.cSub, marcada && { color: colors.onPrimarySoft }]}>
                  {!aula ? 'Quando o professor abrir a chamada, ela aparece aqui.\nPuxe a tela para baixo para atualizar.'
                    : marcada ? (aula.registradoEm ? `${fmtData(aula.registradoEm)} às ${fmtHora(aula.registradoEm)} · ${atual!.nome}`
                      : `${atual!.nome} · aula às ${aula.horario}`)
                    : `${atual!.nome} · aula às ${aula.horario}\nUse o Bluetooth ou digite o código do professor`}
                </Text>
                {aula && !marcada && aula.aberta && (
                  <View style={st.box}>
                    {statusBle === 'erro' && <Text style={st.erro}>{erroBle}</Text>}
                    {transmitindo ? (
                      <>
                        <Text style={st.cSub}>Transmitindo seu identificador por Bluetooth até {expiraEm ? fmtHora(expiraEm) : '—'}.{'\n'}Fique perto do professor com o app aberto.</Text>
                        <Button title="Parar transmissão" variant="outline" onPress={pararBle} />
                      </>
                    ) : <Button title="Registrar por Bluetooth" loading={statusBle === 'preparando'} onPress={transmitir} />}
                    <Text style={[st.cSub, { marginTop: 4 }]}>ou digite o código da chamada</Text>
                    <Field label="Código da chamada" placeholder="Ex.: A1B2C3" autoCapitalize="characters" autoCorrect={false} maxLength={20} value={codigo} onChangeText={setCodigo} />
                    <Button title="Registrar com o código" variant="outline" onPress={confirmar} loading={enviando} disabled={!codigo.trim()} />
                  </View>
                )}
              </Card>
              <Text style={st.h}>Minhas disciplinas</Text>
            </View>
          }
          ListEmptyComponent={<Text style={{ color: colors.muted }}>Nenhuma matrícula ativa encontrada.</Text>}
          renderItem={({ item }) => {
            const pct = item.frequencia != null ? Math.round(item.frequencia) : 100;
            return (
              <Pressable onPress={() => router.push({ pathname: '/aluno/disciplina/[id]', params: { id: item.id, nome: item.nome, freq: String(pct) } })}>
                <Card style={{ gap: 10 }}>
                  <View style={st.row}>
                    <View style={{ flex: 1 }}>
                      <Text style={st.disc}>{item.nome}</Text>
                      <Text style={{ color: colors.muted }}>{item.professor}</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={22} color={colors.accent} />
                  </View>
                  <View style={st.bar}><View style={[st.barFill, { width: `${Math.min(pct, 100)}%` }]} /></View>
                  <Text style={{ color: colors.muted, fontSize: 12 }}>{pct}% de frequência · {item.presencas}/{item.totalAulas} aulas</Text>
                  {item.emRisco && <Text style={st.risk}>⚠ Frequência em risco</Text>}
                </Card>
              </Pressable>
            );
          }} />
      </View>
    </KeyboardAvoidingView>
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
  box: { alignSelf: 'stretch', gap: 12, marginTop: 10 }, erro: { color: colors.danger, fontSize: 12, textAlign: 'center' },
  h: { fontSize: 18, fontWeight: '700', marginVertical: 14, color: colors.text },
  row: { flexDirection: 'row', alignItems: 'center' }, disc: { fontWeight: '700', fontSize: 15, color: colors.text },
  bar: { height: 8, borderRadius: 4, backgroundColor: colors.primarySoft, overflow: 'hidden' },
  barFill: { height: 8, borderRadius: 4, backgroundColor: colors.accent },
  risk: { color: colors.danger, fontWeight: '700', fontSize: 12 },
});
