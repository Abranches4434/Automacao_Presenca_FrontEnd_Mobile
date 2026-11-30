import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Modal, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { api, errMsg } from '../api/client';
import { RECURSOS } from '../admin/recursos';
import type { Campo } from '../admin/tipos';
import { bonito, DIAS } from '../admin/executar';
import { Field } from './ui';
import { colors, radius } from '../theme';

// Renderiza um campo de formulário conforme o tipo (texto, data, hora, número, senha, sim/não, lista fixa ou registro de outro cadastro).
export function FormCampo({ campo, valor, onChange }: { campo: Campo; valor: any; onChange: (v: any) => void }) {
  const rotulo = `${campo.rotulo}${campo.obrigatorio ? ' *' : ''}`;
  switch (campo.tipo) {
    case 'bool':
      return (
        <View style={st.linha}>
          <Text style={[st.rotulo, { flex: 1 }]}>{campo.rotulo}</Text>
          <Switch value={!!valor} onValueChange={onChange} trackColor={{ true: colors.accent }} thumbColor={valor ? colors.primary : '#f4f4f4'} />
        </View>
      );
    case 'enum':
      return (
        <View style={{ gap: 6 }}>
          <Text style={st.rotulo}>{rotulo}</Text>
          <View style={st.chips}>
            {(campo.opcoes ?? []).map((o) => {
              const sel = valor === o;
              return (
                <Pressable key={o} onPress={() => onChange(sel && !campo.obrigatorio ? '' : o)} style={[st.chip, sel ? st.chipSel : undefined]}>
                  <Text style={[st.chipTxt, sel ? { color: '#fff' } : undefined]}>{DIAS[o] ?? bonito(o)}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      );
    case 'ref':
      return <Seletor campo={campo} rotulo={rotulo} valor={valor} onChange={onChange} />;
    default:
      return (
        <View style={{ gap: 4 }}>
          <Field label={rotulo} value={valor == null ? '' : String(valor)} onChangeText={onChange}
            placeholder={campo.tipo === 'data' ? 'dd/mm/aaaa' : campo.tipo === 'hora' ? 'HH:mm' : undefined}
            secureTextEntry={campo.tipo === 'senha'} autoCapitalize={campo.tipo === 'email' || campo.tipo === 'senha' ? 'none' : 'sentences'} autoCorrect={false}
            keyboardType={campo.teclado ?? (campo.tipo === 'numero' ? 'numeric' : campo.tipo === 'data' || campo.tipo === 'hora' ? 'numbers-and-punctuation' : 'default')}
            maxLength={campo.maxLength} multiline={campo.tipo === 'multilinha'} style={campo.tipo === 'multilinha' ? { minHeight: 90, textAlignVertical: 'top' } : undefined} />
          {campo.dica ? <Text style={st.dica}>{campo.dica}</Text> : null}
        </View>
      );
  }
}

// Escolhe um registro de outro cadastro (ex.: o curso de um estudante) numa lista com busca.
function Seletor({ campo, rotulo, valor, onChange }: { campo: Campo; rotulo: string; valor: any; onChange: (v: any) => void }) {
  const r = RECURSOS[campo.ref!];
  const [aberto, setAberto] = useState(false);
  const [busca, setBusca] = useState('');
  const [itens, setItens] = useState<any[]>([]);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    if (!aberto) return;
    const t = setTimeout(async () => {
      setCarregando(true); setErro(null);
      try {
        const params: any = { page: 0, size: 30 };
        if (r.busca && busca.trim()) params.q = busca.trim();
        if (r.filtroStatus) params.status = true;
        const { data } = await api.get(r.caminho, { params });
        setItens(Array.isArray(data) ? data : data.content ?? []);
      } catch (e) { setErro(String(errMsg(e))); }
      finally { setCarregando(false); }
    }, 350);
    return () => clearTimeout(t);
  }, [aberto, busca, r]);

  return (
    <View style={{ gap: 6 }}>
      <Text style={st.rotulo}>{rotulo}</Text>
      <Pressable onPress={() => setAberto(true)} style={st.seletor}>
        <Text style={[{ flex: 1, fontSize: 16, color: valor?.id ? colors.text : '#9AAAB8' }]} numberOfLines={1}>{valor?.id ? valor.rotulo : `Selecionar ${r.titulo.toLowerCase()}...`}</Text>
        {valor?.id && !campo.obrigatorio ? <Pressable onPress={() => onChange(undefined)} hitSlop={10}><Ionicons name="close-circle" size={20} color={colors.muted} /></Pressable>
          : <Ionicons name="chevron-down" size={20} color={colors.muted} />}
      </Pressable>
      <Modal visible={aberto} animationType="slide" onRequestClose={() => setAberto(false)}>
        <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior="padding">
          <View style={st.modalTopo}>
            <Text style={st.modalTitulo}>{r.titulo}</Text>
            <Pressable onPress={() => setAberto(false)} hitSlop={10}><Ionicons name="close" size={26} color="#fff" /></Pressable>
          </View>
          <View style={{ padding: 16, gap: 12, flex: 1 }}>
            {r.busca && <Field label="Buscar" value={busca} onChangeText={setBusca} autoCorrect={false} placeholder="Digite para filtrar" />}
            {carregando && <ActivityIndicator color={colors.primary} />}
            {erro && <Text style={{ color: colors.danger }}>{erro}</Text>}
            <FlatList data={itens} keyExtractor={(i) => i.id} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 8, paddingBottom: 24 }}
              ListEmptyComponent={!carregando ? <Text style={{ color: colors.muted }}>Nenhum registro encontrado.</Text> : undefined}
              renderItem={({ item }) => (
                <Pressable onPress={() => { onChange({ id: item.id, rotulo: r.tituloItem(item) }); setAberto(false); }} style={st.opcao}>
                  <Text style={{ fontWeight: '700', color: colors.text }}>{r.tituloItem(item)}</Text>
                  <Text style={{ color: colors.muted, fontSize: 12 }}>{r.subItem(item)}</Text>
                </Pressable>
              )} />
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const st = StyleSheet.create({
  rotulo: { fontSize: 13, fontWeight: '600', color: colors.muted }, dica: { fontSize: 12, color: colors.muted },
  linha: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 99, backgroundColor: colors.primarySoft },
  chipSel: { backgroundColor: colors.primary }, chipTxt: { color: colors.primary, fontWeight: '600', fontSize: 13 },
  seletor: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.border, borderRadius: radius.sm, padding: 14 },
  modalTopo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.primaryDark, paddingTop: 52, paddingBottom: 18, paddingHorizontal: 20 },
  modalTitulo: { color: '#fff', fontSize: 20, fontWeight: '800' },
  opcao: { backgroundColor: '#fff', borderRadius: radius.sm, padding: 14, borderWidth: 1, borderColor: colors.border },
});
