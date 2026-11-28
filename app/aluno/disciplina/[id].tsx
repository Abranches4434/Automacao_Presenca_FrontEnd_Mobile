import { useCallback, useState } from 'react';
import { Alert, FlatList, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { presencasDaDisciplina } from '../../../src/api/services';
import { errMsg } from '../../../src/api/client';
import { Presenca } from '../../../src/api/types';
import { Badge, Card, CheckinIcon, ScreenHeader } from '../../../src/components/ui';
import { colors } from '../../../src/theme';
import { fmtData, fmtHM, fmtHora } from '../../../src/utils/format';

export default function DisciplinaAluno() {
  const { id, nome } = useLocalSearchParams<{ id: string; nome: string }>();
  const router = useRouter();
  const [lista, setLista] = useState<Presenca[]>([]);
  useFocusEffect(useCallback(() => {
    presencasDaDisciplina(id).then(setLista).catch((e) => Alert.alert('Erro', String(errMsg(e))));
  }, [id]));

  const presentes = lista.filter((p) => p.status !== 'FALTA').length;
  const pct = lista.length ? Math.round((presentes / lista.length) * 100) : 100;

  return (
    <View style={st.c}>
      <ScreenHeader subtitle="Disciplina" title={nome ?? ''} onBack={() => router.back()} />
      <View style={st.body}>
        <View style={st.stats}>
          <Card style={st.stat}><Text style={st.num}>{pct}%</Text><Text style={st.lbl}>Frequência</Text></Card>
          <Card style={st.stat}><Text style={st.num}>{presentes}</Text><Text style={st.lbl}>Presenças</Text></Card>
          <Card style={st.stat}><Text style={[st.num, { color: colors.danger }]}>{lista.length - presentes}</Text><Text style={st.lbl}>Faltas</Text></Card>
        </View>
        <Text style={st.h}>Registros de presença</Text>
        <FlatList data={lista} keyExtractor={(p) => p.id} contentContainerStyle={{ gap: 10, paddingBottom: 24 }}
          ListEmptyComponent={<Text style={{ color: colors.muted }}>Nenhuma aula registrada ainda.</Text>}
          renderItem={({ item }) => {
            const ok = item.status !== 'FALTA';
            return (
              <Card style={{ ...st.row, ...(ok ? {} : st.rowOff) }}>
                <View style={[st.icon, ok ? st.iconOn : st.iconOff]}><CheckinIcon marcada={ok} size={26} color={ok ? '#fff' : colors.muted} /></View>
                <View style={{ flex: 1 }}>
                  <Text style={st.date}>{fmtData(item.aulaInicio)} · aula às {fmtHM(item.aulaInicio)}</Text>
                  <Text style={{ color: colors.muted }}>
                    {item.registradoEm ? `Registrado às ${fmtHora(item.registradoEm)}` : 'Sem registro de presença'}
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
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 }, rowOff: { backgroundColor: '#F9FBFC', shadowOpacity: 0.04 },
  icon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  iconOn: { backgroundColor: colors.primary }, iconOff: { backgroundColor: colors.primarySoft },
  date: { fontWeight: '700', color: colors.text },
});
