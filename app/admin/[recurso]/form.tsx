import { useState } from 'react';
import { Alert, KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { api, errMsg } from '../../../src/api/client';
import { contexto } from '../../../src/admin/store';
import { executarAcao, montarCorpo, validar } from '../../../src/admin/executar';
import type { Campo } from '../../../src/admin/tipos';
import { FormCampo } from '../../../src/components/FormCampo';
import { Button, Card, ScreenHeader } from '../../../src/components/ui';
import { colors } from '../../../src/theme';

// Formulário único do admin: serve para criar, editar e para ações que pedem dados (ex.: cancelar aula com motivo).
export default function FormAdmin() {
  const { recurso: chave } = useLocalSearchParams<{ recurso: string }>();
  const ctx = contexto.get();
  const router = useRouter();
  const campos: Campo[] = !ctx ? [] : ctx.tipo === 'novo' ? ctx.recurso.criar ?? [] : ctx.tipo === 'editar' ? ctx.recurso.editar!.campos : ctx.acao.campos ?? [];
  const [valores, setValores] = useState<Record<string, any>>(() => {
    if (!ctx) return {};
    const base: Record<string, any> = Object.fromEntries(campos.filter((c) => c.padrao).map((c) => [c.chave, c.padrao!()]));
    if (ctx.tipo === 'editar') return { ...base, ...ctx.recurso.editar!.preencher(ctx.item) };
    if (ctx.tipo === 'acao') return { ...base, ...(ctx.acao.preencher?.(ctx.item) ?? {}) };
    return base;
  });
  const [salvando, setSalvando] = useState(false);
  if (!ctx) return <View style={st.c}><ScreenHeader title="Formulário indisponível" onBack={() => router.back()} /></View>;

  const titulo = ctx.tipo === 'novo' ? `Novo(a): ${ctx.recurso.titulo}` : ctx.tipo === 'editar' ? 'Editar' : ctx.acao.rotulo;
  const subtitulo = ctx.tipo === 'novo' ? 'Cadastro' : ctx.recurso.tituloItem(ctx.item);

  const salvar = async () => {
    const problema = validar(campos, valores);
    if (problema) { Alert.alert('Atenção', problema); return; }
    setSalvando(true);
    try {
      let dados: any;
      if (ctx.tipo === 'novo') dados = (await api.post(ctx.recurso.caminho, montarCorpo(campos, valores))).data;
      else if (ctx.tipo === 'editar') dados = (await api.request({ method: ctx.recurso.editar!.metodo, url: ctx.recurso.editar!.caminho(ctx.item), data: montarCorpo(campos, valores) })).data;
      else dados = await executarAcao(ctx.acao, ctx.item, valores);
      const msg = ctx.tipo === 'acao' && ctx.acao.resposta ? ctx.acao.resposta(dados, ctx.item) : 'Salvo com sucesso.';
      Alert.alert('Pronto', msg, [{ text: 'OK', onPress: () => { if (ctx.tipo === 'novo') router.back(); else router.navigate({ pathname: '/admin/[recurso]', params: { recurso: chave } }); } }]);
    } catch (e) { Alert.alert('Não foi possível salvar', errMsg(e)); }
    finally { setSalvando(false); }
  };

  // KeyboardAvoidingView + ScrollView: o teclado nunca cobre o campo em edição.
  return (
    <KeyboardAvoidingView style={st.c} behavior="padding">
      <ScreenHeader subtitle={subtitulo} title={titulo} onBack={() => router.back()} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={st.corpo}>
        <Card style={{ gap: 16 }}>
          {campos.map((c) => <FormCampo key={c.chave} campo={c} valor={valores[c.chave]} onChange={(v) => setValores((s) => ({ ...s, [c.chave]: v }))} />)}
          <Button title={ctx.tipo === 'acao' ? 'Confirmar' : 'Salvar'} onPress={salvar} loading={salvando} />
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
const st = StyleSheet.create({ c: { flex: 1, backgroundColor: colors.bg }, corpo: { padding: 16, paddingBottom: 60 } });
