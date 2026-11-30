import { useCallback, useEffect, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { detectarPresencas, lancarPresenca, pautaDaAula } from '../../../src/api/services';
import { errMsg } from '../../../src/api/client';
import { AlunoPauta, DeteccaoBle, Pauta, ResultadoDeteccaoBle } from '../../../src/api/types';
import { usePresenceScanner } from '../../../src/ble/usePresenceScanner';
import { Badge, Button, Card, CheckinIcon, ScreenHeader } from '../../../src/components/ui';
import { colors } from '../../../src/theme';
import { fmtData, fmtHora } from '../../../src/utils/format';

export default function PautaProfessor() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [pauta, setPauta] = useState<Pauta | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [resultados, setResultados] = useState<ResultadoDeteccaoBle[]>([]);

  const carregar = useCallback(async () => {
    try { setPauta(await pautaDaAula(id)); } catch (e) { Alert.alert('Erro', errMsg(e)); }
  }, [id]);
  useFocusEffect(useCallback(() => { carregar(); }, [carregar]));
  const atualizar = async () => { setRefreshing(true); await carregar(); setRefreshing(false); };

  // A cada janela de varredura o scanner entrega os identificadores detectados; enviamos ao back e atualizamos a pauta.
  const aoDetectar = useCallback(async (deteccoes: DeteccaoBle[]) => {
    try { setResultados(await detectarPresencas(id, deteccoes)); await carregar(); }
    catch (e) { Alert.alert('Erro na varredura', errMsg(e)); }
  }, [id, carregar]);
  const { scanning, erro: erroScan, iniciar, parar } = usePresenceScanner(aoDetectar);
  const aberta = !!pauta?.aula.aberta;
  useEffect(() => { if (!aberta && scanning) parar(); }, [aberta, scanning, parar]); // chamada encerrada: para de escanear

  const presente = (a: AlunoPauta) => a.status === 'PRESENTE' || a.status === 'MANUAL';
  const alunos = pauta?.alunos ?? [];
  const presentes = alunos.filter(presente).length;
  const registradas = resultados.filter((r) => r.status === 'REGISTRADA').length;
  const falhas = resultados.filter((r) => r.status !== 'REGISTRADA' && r.status !== 'DUPLICADA');

  const lancar = (a: AlunoPauta) => {
    if (presente(a)) return;
    Alert.alert('Presença manual', `Lançar presença para ${a.nome}?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Lançar presença', onPress: async () => {
        try { await lancarPresenca(id, a.matriculaId); await carregar(); } catch (e) { Alert.alert('Não foi possível lançar', errMsg(e)); }
      } },
    ]);
  };

  return (
    <View style={st.c}>
      <ScreenHeader subtitle={pauta ? `Chamada · ${pauta.aula.horario}` : 'Chamada'} title={pauta?.disciplina ?? ''} onBack={() => router.back()} />
      <View style={st.body}>
        <FlatList data={alunos} keyExtractor={(a) => a.matriculaId} contentContainerStyle={{ gap: 10, paddingBottom: 24 }}
          refreshing={refreshing} onRefresh={atualizar}
          ListHeaderComponent={
            <View>
              <View style={st.stats}>
                <Card style={st.stat}><Text style={st.num}>{presentes}</Text><Text style={st.lbl}>Presentes</Text></Card>
                <Card style={st.stat}><Text style={[st.num, { color: colors.danger }]}>{alunos.length - presentes}</Text><Text style={st.lbl}>Ausentes</Text></Card>
                <Card style={st.stat}><Text style={st.num}>{alunos.length}</Text><Text style={st.lbl}>Matriculados</Text></Card>
              </View>
              {aberta && (
                <Card style={{ marginTop: 14, gap: 10 }}>
                  <Text style={st.h2}>Varredura Bluetooth</Text>
                  <Text style={st.hint}>
                    {scanning ? 'Escaneando os alunos ao redor. Os identificadores detectados são enviados ao servidor a cada poucos segundos.'
                      : 'Escaneia os identificadores que os alunos transmitem e registra a presença deles.'}
                  </Text>
                  <Button title={scanning ? 'Parar varredura' : 'Iniciar varredura'} variant={scanning ? 'danger' : 'primary'} onPress={() => (scanning ? parar() : iniciar())} />
                  {erroScan && <Text style={st.erro}>{erroScan}</Text>}
                  {resultados.length > 0 && <Text style={st.hint}>Última leitura: {registradas} presença(s) registrada(s) em {resultados.length} identificador(es).</Text>}
                  {falhas.slice(0, 4).map((r, i) => <Text key={i} style={st.erro}>• {r.nome ?? 'Desconhecido'}: {r.mensagem ?? r.status}</Text>)}
                </Card>
              )}
              <Text style={st.h}>Pauta completa</Text>
            </View>
          }
          ListEmptyComponent={<Text style={{ color: colors.muted }}>Nenhum aluno matriculado nesta turma.</Text>}
          ListFooterComponent={alunos.some((a) => !presente(a)) ? <Text style={st.tip}>Toque em um aluno ausente para lançar presença manual.</Text> : undefined}
          renderItem={({ item }) => {
            const ok = presente(item);
            return (
              <Pressable onPress={() => lancar(item)}>
                <Card style={st.row}>
                  <View style={[st.icon, ok ? st.iconOn : st.iconOff]}><CheckinIcon marcada={ok} size={24} color={ok ? '#fff' : colors.muted} /></View>
                  <View style={{ flex: 1 }}>
                    <Text style={st.name}>{item.nome}</Text>
                    <Text style={{ color: colors.muted, fontSize: 12 }}>
                      Matrícula {item.matricula}{item.registradoEm ? `\n${fmtData(item.registradoEm)} às ${fmtHora(item.registradoEm)}` : '\nSem registro'}
                    </Text>
                  </View>
                  <Badge status={item.status} />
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
  stats: { flexDirection: 'row', gap: 10, marginTop: 16 },
  stat: { flex: 1, alignItems: 'center', paddingVertical: 12 },
  num: { fontSize: 22, fontWeight: '800', color: colors.primary }, lbl: { color: colors.muted, fontSize: 12 },
  h: { fontSize: 18, fontWeight: '700', marginVertical: 14, color: colors.text },
  h2: { fontSize: 16, fontWeight: '700', color: colors.text }, hint: { color: colors.muted, fontSize: 12 }, erro: { color: colors.danger, fontSize: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 }, name: { fontWeight: '700', color: colors.text, fontSize: 15 },
  icon: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  iconOn: { backgroundColor: colors.primary }, iconOff: { backgroundColor: colors.primarySoft },
  tip: { color: colors.muted, fontSize: 12, textAlign: 'center', marginTop: 4 },
});
