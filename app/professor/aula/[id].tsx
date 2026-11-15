import { useCallback, useState } from 'react';
import { Alert, FlatList, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { pautaDaAula } from '../../../src/api/services';
import { errMsg } from '../../../src/api/client';
import { Pauta } from '../../../src/api/types';
import { Badge, Card, CheckinIcon, ScreenHeader } from '../../../src/components/ui';
import { colors } from '../../../src/theme';
import { fmtData, fmtHora } from '../../../src/utils/format';

export default function PautaProfessor() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [pauta, setPauta] = useState<Pauta | null>(null);
  useFocusEffect(useCallback(() => {
    pautaDaAula(id).then(setPauta).catch((e) => Alert.alert('Erro', String(errMsg(e))));
  }, [id]));

  const alunos = pauta?.alunos ?? [];
  const presentes = alunos.filter((a) => a.status !== 'FALTA').length;

  return (
    <View style={st.c}>
      <ScreenHeader subtitle={pauta ? `Chamada · ${pauta.aula.horario}` : 'Chamada'} title={pauta?.aula.disciplina ?? ''} onBack={() => router.back()} />
      <View style={st.body}>
        <View style={st.stats}>
          <Card style={st.stat}><Text style={st.num}>{presentes}</Text><Text style={st.lbl}>Presentes</Text></Card>
          <Card style={st.stat}><Text style={[st.num, { color: colors.danger }]}>{alunos.length - presentes}</Text><Text style={st.lbl}>Ausentes</Text></Card>
          <Card style={st.stat}><Text style={st.num}>{alunos.length}</Text><Text style={st.lbl}>Matriculados</Text></Card>
        </View>
        <Text style={st.h}>Pauta completa</Text>
        <FlatList data={alunos} keyExtractor={(a) => a.estudanteId} contentContainerStyle={{ gap: 10, paddingBottom: 24 }}
          renderItem={({ item }) => {
            const ok = item.status !== 'FALTA';
            return (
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
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 }, name: { fontWeight: '700', color: colors.text, fontSize: 15 },
  icon: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  iconOn: { backgroundColor: colors.primary }, iconOff: { backgroundColor: colors.primarySoft },
});
