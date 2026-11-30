import { useState } from 'react';
import { Alert, KeyboardAvoidingView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuth } from '../src/context/AuthContext';
import { errMsg } from '../src/api/client';
import { Button, Card, Field } from '../src/components/ui';
import { colors } from '../src/theme';

export default function Login() {
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [loading, setLoading] = useState(false);
  const { entrar } = useAuth();
  const router = useRouter();

  const submit = async () => {
    setLoading(true);
    try {
      const s = await entrar(email.trim(), senha);
      router.replace(s.senhaTemporaria ? '/trocar-senha' : s.perfil === 'ADMIN' ? '/admin' : s.perfil === 'PROFESSOR' ? '/professor' : '/aluno');
    } catch (e) { Alert.alert('Falha no login', String(errMsg(e))); }
    finally { setLoading(false); }
  };

  // KeyboardAvoidingView empurra o conteúdo acima do teclado; o ScrollView garante que dá para rolar até os campos.
  return (
    <KeyboardAvoidingView style={st.c} behavior="padding">
      <ScrollView contentContainerStyle={st.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={st.hero}>
          <View style={st.logo}><MaterialCommunityIcons name="map-marker-check" size={46} color={colors.primary} /></View>
          <Text style={st.title}>Presença Digital</Text>
          <Text style={st.sub}>Chamada automática por proximidade</Text>
        </View>
        <Card style={st.form}>
          <Field label="E-mail" placeholder="voce@faculdade.com" autoCapitalize="none" autoCorrect={false} keyboardType="email-address" value={email} onChangeText={setEmail} />
          <Field label="Senha" placeholder="••••••••" secureTextEntry value={senha} onChangeText={setSenha} onSubmitEditing={submit} />
          <Button title="Entrar" onPress={submit} loading={loading} disabled={!email || !senha} />
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
const st = StyleSheet.create({
  c: { flex: 1, backgroundColor: colors.primaryDark },
  scroll: { flexGrow: 1, justifyContent: 'center', paddingVertical: 24 },
  hero: { alignItems: 'center', gap: 8, marginBottom: 24 },
  logo: { width: 88, height: 88, borderRadius: 28, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 30, fontWeight: '800', color: '#fff' },
  sub: { color: colors.onPrimarySoft, fontSize: 15 },
  form: { margin: 16, padding: 20, gap: 16, borderRadius: 24 },
  hint: { textAlign: 'center', color: colors.muted, fontSize: 12 },
});
