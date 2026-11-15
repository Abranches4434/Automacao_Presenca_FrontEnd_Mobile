import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, StyleSheet, Text, View } from 'react-native';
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
      router.replace(s.perfil === 'PROFESSOR' ? '/professor' : '/aluno');
    } catch (e) { Alert.alert('Falha no login', String(errMsg(e))); }
    finally { setLoading(false); }
  };

  return (
    <KeyboardAvoidingView style={st.c} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={st.hero}>
        <View style={st.logo}><MaterialCommunityIcons name="map-marker-check" size={46} color={colors.primary} /></View>
        <Text style={st.title}>Presença Digital</Text>
        <Text style={st.sub}>Chamada automática por proximidade</Text>
      </View>
      <Card style={st.form}>
        <Field label="E-mail" placeholder="voce@faculdade.com" autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={setEmail} />
        <Field label="Senha" placeholder="••••••••" secureTextEntry value={senha} onChangeText={setSenha} />
        <Button title="Entrar" onPress={submit} loading={loading} disabled={!email || !senha} />
        <Text style={st.hint}>Modo teste: e-mail começando com "prof" entra como professor.</Text>
      </Card>
    </KeyboardAvoidingView>
  );
}
const st = StyleSheet.create({
  c: { flex: 1, backgroundColor: colors.primaryDark },
  hero: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  logo: { width: 88, height: 88, borderRadius: 28, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 30, fontWeight: '800', color: '#fff' },
  sub: { color: colors.onPrimarySoft, fontSize: 15 },
  form: { margin: 16, marginBottom: 32, padding: 20, gap: 16, borderRadius: 24 },
  hint: { textAlign: 'center', color: colors.muted, fontSize: 12 },
});
