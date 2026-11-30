import axios, { AxiosError } from 'axios';
import { API_URL } from '../config';

let access: string | null = null;
let refresh: string | null = null;
let onExpired: (() => void) | null = null;
export const setTokens = (a: string | null, r: string | null) => { access = a; refresh = r; };
export const getRefreshToken = () => refresh;
export const setOnSessionExpired = (fn: (() => void) | null) => { onExpired = fn; };

export const api = axios.create({ baseURL: API_URL, timeout: 10000 });
api.interceptors.request.use((cfg) => { if (access) cfg.headers.Authorization = `Bearer ${access}`; return cfg; });

// O token de acesso dura 15 min: ao receber 401, renova com o refresh token e repete a chamada (uma vez).
let refreshing: Promise<boolean> | null = null;
async function tryRefresh(): Promise<boolean> {
  if (!refresh) return false;
  try {
    const { data } = await axios.post(`${API_URL}/auth/refresh`, { refreshToken: refresh }, { timeout: 10000 });
    access = data.accessToken; refresh = data.refreshToken ?? refresh; return true;
  } catch { return false; }
}
api.interceptors.response.use((r) => r, async (error: AxiosError) => {
  const cfg: any = error.config;
  if (error.response?.status === 401 && cfg && !cfg._retry && !String(cfg.url).includes('/auth/')) {
    if (!access && !refresh) return Promise.reject(error); // usuário já saiu: não renova nem avisa
    cfg._retry = true;
    refreshing ??= tryRefresh().finally(() => { refreshing = null; });
    if (await refreshing) { cfg.headers.Authorization = `Bearer ${access}`; return api(cfg); }
    onExpired?.();
  }
  return Promise.reject(error);
});

// Mensagem legível a partir do ApiError do back ({ message, fields[] }).
export const errMsg = (e: any): string => {
  if (e?.response) {
    const d = e.response.data;
    const campos = Array.isArray(d?.fields) ? d.fields.map((f: any) => f.message).join('\n') : '';
    return [d?.message, campos].filter(Boolean).join('\n') || `Erro ${e.response.status}`;
  }
  if (e?.code === 'ECONNABORTED' || e?.message === 'Network Error')
    return 'Não foi possível conectar ao servidor. Confira a internet e o endereço do servidor (EXPO_PUBLIC_API_URL).';
  return e?.message ?? 'Erro inesperado';
};
