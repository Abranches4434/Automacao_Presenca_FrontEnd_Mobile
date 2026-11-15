import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, TextInputProps, View, ViewStyle } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { colors, radius, shadow } from '../theme';

export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export function Button({ title, onPress, loading, disabled, variant = 'primary' }:
  { title: string; onPress: () => void; loading?: boolean; disabled?: boolean; variant?: 'primary' | 'outline' | 'danger' }) {
  const bg = variant === 'primary' ? colors.primary : variant === 'danger' ? colors.dangerSoft : 'transparent';
  const fg = variant === 'primary' ? '#fff' : variant === 'danger' ? colors.danger : colors.primary;
  return (
    <Pressable onPress={onPress} disabled={disabled || loading}
      style={({ pressed }) => [s.btn, { backgroundColor: bg, opacity: disabled ? 0.5 : pressed ? 0.85 : 1 },
        variant === 'outline' && { borderWidth: 1.5, borderColor: colors.primary }]}>
      {loading ? <ActivityIndicator color={fg} /> : <Text style={[s.btnText, { color: fg }]}>{title}</Text>}
    </Pressable>
  );
}

export function Field(props: TextInputProps & { label: string }) {
  const { label, ...rest } = props;
  return (
    <View style={{ gap: 6 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput placeholderTextColor="#9AAAB8" style={s.input} {...rest} />
    </View>
  );
}

// Ícone de check-in (marcador de mapa). marcada=true -> com check; false -> vazio.
export function CheckinIcon({ marcada, size = 24, color }: { marcada: boolean; size?: number; color?: string }) {
  return <MaterialCommunityIcons name={marcada ? 'map-marker-check' : 'map-marker-outline'} size={size}
    color={color ?? (marcada ? colors.primary : colors.muted)} />;
}

const BADGES = {
  PRESENTE: { bg: colors.primarySoft, fg: colors.primary, txt: 'Presente' },
  MANUAL: { bg: colors.warningSoft, fg: colors.warning, txt: 'Manual' },
  FALTA: { bg: colors.dangerSoft, fg: colors.danger, txt: 'Falta' },
} as const;
export function Badge({ status }: { status: keyof typeof BADGES }) {
  const b = BADGES[status];
  return <View style={[s.badge, { backgroundColor: b.bg }]}><Text style={{ color: b.fg, fontWeight: '700', fontSize: 12 }}>{b.txt}</Text></View>;
}

export function ScreenHeader({ title, subtitle, onBack, right, style }:
  { title: string; subtitle?: string; onBack?: () => void; right?: React.ReactNode; style?: ViewStyle }) {
  return (
    <View style={[s.header, style]}>
      {onBack && <Pressable onPress={onBack} hitSlop={10}><Ionicons name="chevron-back" size={28} color="#fff" /></Pressable>}
      <View style={{ flex: 1 }}>
        {subtitle ? <Text style={s.hSub}>{subtitle}</Text> : null}
        <Text style={s.hTitle} numberOfLines={2}>{title}</Text>
      </View>
      {right}
    </View>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: radius.md, padding: 16, ...shadow },
  btn: { borderRadius: radius.md, paddingVertical: 14, alignItems: 'center', justifyContent: 'center' },
  btnText: { fontSize: 16, fontWeight: '700' },
  label: { fontSize: 13, fontWeight: '600', color: colors.muted },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: colors.border, borderRadius: radius.sm, padding: 14, fontSize: 16, color: colors.text },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.primaryDark, paddingHorizontal: 20, paddingTop: 56, paddingBottom: 28, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  hSub: { color: colors.onPrimarySoft, fontSize: 14 },
  hTitle: { color: '#fff', fontSize: 22, fontWeight: '800' },
});
