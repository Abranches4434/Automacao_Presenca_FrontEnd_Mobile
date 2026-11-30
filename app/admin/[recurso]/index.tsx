import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, KeyboardAvoidingView, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { api, errMsg } from '../../../src/api/client';
import { RECURSOS } from '../../../src/admin/recursos';
import { contexto, selecao } from '../../../src/admin/store';
import { montarCorpo } from '../../../src/admin/executar';
import type { Campo } from '../../../src/admin/tipos';
import { FormCampo } from '../../../src/components/FormCampo';
import { Button, Card, Field, ScreenHeader, Tag } from '../../../src/components/ui';
import { colors } from '../../../src/theme';

type StatusSel = 'todos' | 'ativos' | 'inativos';
const iniciais = (campos?: Campo[]) => Object.fromEntries((campos ?? []).filter((c) => c.padrao).map((c) => [c.chave, c.padrao!()]));

export default function ListaAdmin() {
  const { recurso: chave } = useLocalSearchParams<{ recurso: string }>();
  const r = RECURSOS[chave];
  const router = useRouter();
  const [itens, setItens] = useState<any[]>([]);
  const [pagina, setPagina] = useState(0);
  const [ultima, setUltima] = useState(true);
  const [carregando, setCarregando] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [mostrarFiltros, setMostrarFiltros] = useState(false);
  // valores digitados (ainda não aplicados) e valores aplicados na busca
  const [busca, setBusca] = useState('');
  const [statusSel, setStatusSel] = useState<StatusSel>('ativos');
  const [filtros, setFiltros] = useState<Record<string, any>>(() => iniciais(r?.filtros));
  const [aplicado, setAplicado] = useState({ busca: '', status: 'ativos' as StatusSel, filtros: iniciais(r?.filtros) });

  const buscar = useCallback(async (p: number, reset: boolean) => {
    if (!r) return;
    setCarregando(true);
    try {
      const params: any = { page: p, size: 20, ...montarCorpo(r.filtros ?? [], aplicado.filtros) };
      if (r.busca && aplicado.busca) params.q = aplicado.busca;
      if (r.filtroStatus && aplicado.status !== 'todos') params.status = aplicado.status === 'ativos';
      const { data } = await api.get(r.caminho, { params });
      const lista = Array.isArray(data) ? data : data.content ?? [];
      setItens((prev) => (reset ? lista : [...prev, ...lista]));
      setPagina(p);
      setUltima(Array.isArray(data) ? true : !!data.last);
    } catch (e) { Alert.alert('Erro', errMsg(e)); }
    finally { setCarregando(false); setRefreshing(false); }
  }, [r, aplicado]);
  useFocusEffect(useCallback(() => { buscar(0, true); }, [buscar]));

  if (!r) return <View style={st.c}><ScreenHeader title="Recurso não encontrado" onBack={() => router.back()} /></View>;

  const aplicar = (status: StatusSel = statusSel) => setAplicado({ busca: busca.trim(), status, filtros });
  const limpar = () => { const f = iniciais(r.filtros); setFiltros(f); setBusca(''); setStatusSel('ativos'); setAplicado({ busca: '', status: 'ativos', filtros: f }); };
  const novo = () => { contexto.set({ tipo: 'novo', recurso: r }); router.push({ pathname: '/admin/[recurso]/form', params: { recurso: r.chave } }); };
  const abrir = (item: any) => { selecao.set(item); router.push({ pathname: '/admin/[recurso]/detalhe', params: { recurso: r.chave } }); };

  return (
    <KeyboardAvoidingView style={st.c} behavior="padding">
      <ScreenHeader subtitle="Administração" title={r.titulo} onBack={() => router.back()}
        right={r.criar && !r.somenteLeitura ? <Pressable onPress={novo} hitSlop={10}><Ionicons name="add-circle-outline" size={30} color="#fff" /></Pressable> : undefined} />
      <FlatList data={itens} keyExtractor={(i) => i.id} contentContainerStyle={st.lista} keyboardShouldPersistTaps="handled"
        refreshing={refreshing} onRefresh={() => { setRefreshing(true); buscar(0, true); }}
        ListHeaderComponent={
          <View style={{ gap: 10 }}>
            {r.busca && (
              <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end' }}>
                <View style={{ flex: 1 }}><Field label="Buscar" value={busca} onChangeText={setBusca} onSubmitEditing={() => aplicar()} returnKeyType="search" autoCorrect={false} placeholder="Nome, e-mail, código..." /></View>
                <Pressable onPress={() => aplicar()} style={st.lupa}><Ionicons name="search" size={22} color="#fff" /></Pressable>
              </View>
            )}
            {r.filtroStatus && (
              <View style={st.chips}>
                {(['ativos', 'inativos', 'todos'] as StatusSel[]).map((s) => (
                  <Pressable key={s} onPress={() => { setStatusSel(s); aplicar(s); }} style={[st.chip, statusSel === s ? st.chipSel : undefined]}>
                    <Text style={[st.chipTxt, statusSel === s ? { color: '#fff' } : undefined]}>{s[0].toUpperCase() + s.slice(1)}</Text>
                  </Pressable>
                ))}
              </View>
            )}
            {r.filtros && r.filtros.length > 0 && (
              <>
                <Pressable onPress={() => setMostrarFiltros((v) => !v)} style={st.filtroBtn}>
                  <Ionicons name="options-outline" size={18} color={colors.primary} />
                  <Text style={{ color: colors.primary, fontWeight: '700' }}>{mostrarFiltros ? 'Ocultar filtros' : 'Filtros'}</Text>
                </Pressable>
                {mostrarFiltros && (
                  <Card style={{ gap: 12 }}>
                    {r.filtros.map((c) => <FormCampo key={c.chave} campo={{ ...c, obrigatorio: false }} valor={filtros[c.chave]} onChange={(v) => setFiltros((f) => ({ ...f, [c.chave]: v }))} />)}
                    <Button title="Aplicar filtros" onPress={() => aplicar()} />
                    <Button title="Limpar" variant="outline" onPress={limpar} />
                  </Card>
                )}
              </>
            )}
          </View>
        }
        ListEmptyComponent={!carregando ? <Text style={{ color: colors.muted, textAlign: 'center', marginTop: 20 }}>Nenhum registro encontrado.</Text> : undefined}
        ListFooterComponent={carregando ? <ActivityIndicator color={colors.primary} style={{ marginTop: 12 }} />
          : !ultima ? <Button title="Carregar mais" variant="outline" onPress={() => buscar(pagina + 1, false)} /> : undefined}
        renderItem={({ item }) => {
          const m = r.marca?.(item);
          return (
            <Pressable onPress={() => abrir(item)}>
              <Card style={st.linha}>
                <View style={{ flex: 1 }}>
                  <Text style={st.titulo} numberOfLines={2}>{r.tituloItem(item)}</Text>
                  <Text style={st.sub} numberOfLines={2}>{r.subItem(item)}</Text>
                </View>
                {m ? <Tag texto={m.texto} tom={m.tom} /> : null}
                <Ionicons name="chevron-forward" size={20} color={colors.accent} />
              </Card>
            </Pressable>
          );
        }} />
    </KeyboardAvoidingView>
  );
}
const st = StyleSheet.create({
  c: { flex: 1, backgroundColor: colors.bg }, lista: { padding: 16, gap: 10, paddingBottom: 40 },
  lupa: { width: 48, height: 48, borderRadius: 14, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  chips: { flexDirection: 'row', gap: 8 }, chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 99, backgroundColor: colors.primarySoft },
  chipSel: { backgroundColor: colors.primary }, chipTxt: { color: colors.primary, fontWeight: '700', fontSize: 13 },
  filtroBtn: { flexDirection: 'row', gap: 6, alignItems: 'center', alignSelf: 'flex-start', paddingVertical: 4 },
  linha: { flexDirection: 'row', alignItems: 'center', gap: 10 }, titulo: { fontWeight: '700', fontSize: 15, color: colors.text }, sub: { color: colors.muted, fontSize: 12, marginTop: 2 },
});
