import { useState } from 'react';
import { Alert, KeyboardAvoidingView, ScrollView, StyleSheet, Text } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAuth } from '../src/context/AuthContext';
import { trocarSenha } from '../src/api/services';
import { errMsg } from '../src/api/client';
import { Button, Card, Field, ScreenHeader } from '../src/components/ui';
import { colors } from '../src/theme';

// Dois usos: (1) primeiro acesso com SENHA TEMPORÁRIA (o login abre esta tela; o back só libera trocar a senha) e
// (2) "Alterar minha senha" aberto pelo menu (modo=menu). Em ambos, depois de trocar é preciso entrar de novo.
export default function TrocarSenha() {
  const { modo } = useLocalSearchParams<{ modo?: string }>();
  const voluntaria = modo === 'menu';
  const { sair } = useAuth();
  const router = useRouter();
  const [atual, setAtual] = useState('');
  const [nova, setNova] = useState('');
  const [conf, setConf] = useState('');
  const [loading, setLoading] = useState(false);

  const enviar = async () => {
    if (nova !== conf) { Alert.alert('Atenção', 'A confirmação não é igual à nova senha.'); return; }
    setLoading(true);
    try {
      await trocarSenha(atual, nova);
      Alert.alert('Senha alterada', 'Entre novamente com a nova senha.');
      sair(); router.replace('/');
    } catch (e) { Alert.alert('Não foi possível trocar a senha', errMsg(e)); }
    finally { setLoading(false); }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior="padding">
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 40 }}>
        <ScreenHeader subtitle={voluntaria ? 'Minha conta' : 'Primeiro acesso'} title={voluntaria ? 'Alterar minha senha' : 'Defina sua nova senha'}
          onBack={voluntaria ? () => router.back() : undefined} />
        <Card style={st.form}>
          <Text style={{ color: colors.muted }}>
            {voluntaria ? 'Informe a senha atual e escolha uma nova senha forte. Se algo faltar, o servidor avisa o que é.'
              : 'Sua senha atual é temporária. Escolha uma senha forte; se algo faltar, o servidor avisa o que é.'}
          </Text>
          <Field label={voluntaria ? 'Senha atual' : 'Senha atual (temporária)'} secureTextEntry value={atual} onChangeText={setAtual} />
          <Field label="Nova senha" secureTextEntry value={nova} onChangeText={setNova} />
          <Field label="Confirmar nova senha" secureTextEntry value={conf} onChangeText={setConf} onSubmitEditing={enviar} />
          <Button title="Salvar nova senha" onPress={enviar} loading={loading} disabled={!atual || !nova || !conf} />
          <Button title="Cancelar" variant="outline" onPress={() => { if (voluntaria) router.back(); else { sair(); router.replace('/'); } }} />
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
const st = StyleSheet.create({ form: { margin: 16, gap: 14, padding: 20 } });
