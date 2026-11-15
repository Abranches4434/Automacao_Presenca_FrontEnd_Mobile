import axios from 'axios';
import { API_URL } from '../config';

let token: string | null = null;
export const setToken = (t: string | null) => { token = t; };

export const api = axios.create({ baseURL: API_URL, timeout: 10000 });
api.interceptors.request.use((cfg) => {
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});
// O backend devolve mensagens em português nas exceções; repassa pra UI.
export const errMsg = (e: any) => e?.response?.data?.message ?? e?.response?.data ?? e?.message ?? 'Erro inesperado';
