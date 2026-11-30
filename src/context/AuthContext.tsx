import React, { createContext, useContext, useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { Sessao } from '../api/types';
import { setOnSessionExpired } from '../api/client';
import * as svc from '../api/services';

interface Ctx { sessao: Sessao | null; entrar: (e: string, s: string) => Promise<Sessao>; sair: () => void; }
const AuthCtx = createContext<Ctx>({} as Ctx);
export const useAuth = () => useContext(AuthCtx);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [sessao, setSessao] = useState<Sessao | null>(null);
  useEffect(() => {
    setOnSessionExpired(() => { setSessao(null); Alert.alert('Sessão expirada', 'Entre novamente.'); });
    return () => setOnSessionExpired(null);
  }, []);
  const entrar = async (email: string, senha: string) => { const s = await svc.login(email, senha); setSessao(s); return s; };
  const sair = () => { svc.logout(); setSessao(null); };
  return <AuthCtx.Provider value={{ sessao, entrar, sair }}>{children}</AuthCtx.Provider>;
}
