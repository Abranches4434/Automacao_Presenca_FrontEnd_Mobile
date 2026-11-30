import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { errMsg } from '../../../src/api/client';
import { RECURSOS } from '../../../src/admin/recursos';
import { contexto, selecao } from '../../../src/admin/store';
import { executarAcao } from '../../../src/admin/executar';
import type { Acao } from '../../../src/admin/tipos';
import { Button, Card, ScreenHeader, Tag } from '../../../src/components/ui';
import { colors } from '../../../src/theme';

export default function DetalheAdmin() {
  const { recurso: chave } = useLocalSearchParams<{ recurso: string }>();
  const r = RECURSOS[chave];
  const item = selecao.get();
  const router = useRouter();
  const [executando, setExecutando] = useState<string | null>(null);
  if (!r || !item) return <View style={st.c}><ScreenHeader title="Registro não encontrado" onBack={() => router.back()} /></View>;

  const marca = r.marca?.(item);
  const acoes = r.acoes.filter((a) => !a.visivel || a.visivel(item));
  const irParaForm = () => router.push({ pathname: '/admin/[recurso]/form', params: { recurso: chave } });

  const rodar = (a: Acao) => {
    if (a.campos) { contexto.set({ tipo: 'acao', recurso: r, item, acao: a }); irParaForm(); return; }
    const executar = async () => {
      setExecutando(a.id);
      try {
        const dados = await executarAcao(a, item);
        Alert.alert(a.rotulo, a.resposta ? a.resposta(dados, item) : 'Concluído com sucesso.', [{ text: 'OK', onPress: () => { if (a.metodo !== 'GET') router.back(); } }]);
      } catch (e) { Alert.alert('Não foi possível concluir', errMsg(e)); }
      finally { setExecutando(null); }
    };
    if (a.confirmar) Alert.alert(a.rotulo, a.confirmar, [{ text: 'Cancelar', style: 'cancel' }, { text: 'Confirmar', style: a.perigo ? 'destructive' : 'default', onPress: executar }]);
    else executar();
  };
  const botao = (a: Acao) => (
    <Button key={a.id} title={a.rotulo} variant={a.perigo ? 'danger' : 'outline'} loading={executando === a.id} onPress={() => rodar(a)} />
  );

  return (
    <View style={st.c}>
      <ScreenHeader subtitle={r.titulo} title={r.tituloItem(item)} onBack={() => router.back()} />
      <ScrollView contentContainerStyle={st.corpo}>
        <Card style={{ gap: 12 }}>
          {marca ? <View style={{ alignSelf: 'flex-start' }}><Tag texto={marca.texto} tom={marca.tom} /></View> : null}
          {r.detalhes(item).map(([k, v]) => (
            <View key={k}>
              <Text style={st.k}>{k}</Text>
              <Text selectable style={st.v}>{v}</Text>
            </View>
          ))}
        </Card>

        {r.subitens?.(item).map((s) => (
          <Card key={s.id} style={{ gap: 10 }}>
            <Text style={st.v}>{s.titulo}</Text>
            {s.sub ? <Text style={st.k}>{s.sub}</Text> : null}
            {s.acoes.map(botao)}
          </Card>
        ))}

        {r.editar && !r.somenteLeitura && (
          <Button title="Editar" onPress={() => { contexto.set({ tipo: 'editar', recurso: r, item }); irParaForm(); }} />
        )}
        {acoes.map(botao)}
      </ScrollView>
    </View>
  );
}
const st = StyleSheet.create({
  c: { flex: 1, backgroundColor: colors.bg }, corpo: { padding: 16, gap: 12, paddingBottom: 40 },
  k: { fontSize: 12, color: colors.muted, fontWeight: '600' }, v: { fontSize: 15, color: colors.text, fontWeight: '600' },
});
