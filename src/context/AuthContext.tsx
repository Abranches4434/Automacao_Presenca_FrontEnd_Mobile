import React, { createContext, useContext, useState } from 'react';
import { Sessao } from '../api/types';
import { setToken } from '../api/client';
import * as svc from '../api/services';

interface Ctx { sessao: Sessao | null; entrar: (e: string, s: string) => Promise<Sessao>; sair: () => void; }
const AuthCtx = createContext<Ctx>({} as Ctx);
export const useAuth = () => useContext(AuthCtx);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [sessao, setSessao] = useState<Sessao | null>(null);
  const entrar = async (email: string, senha: string) => {
    const s = await svc.login(email, senha);
    setToken(s.token); setSessao(s); return s;
  };
  const sair = () => { setToken(null); setSessao(null); };
  return <AuthCtx.Provider value={{ sessao, entrar, sair }}>{children}</AuthCtx.Provider>;
}
