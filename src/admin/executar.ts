import { api } from '../api/client';
import type { Acao, Campo } from './tipos';

// dd/mm/aaaa -> aaaa-mm-dd (o back usa ISO). Aceita também aaaa-mm-dd.
export const normalizarData = (s: string): string => {
  const m = s.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : s.trim();
};
export const dataValida = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);
export const horaValida = (s: string) => /^\d{2}:\d{2}(:\d{2})?$/.test(s);

// Valores do formulário -> JSON do back (ref vira id; número vira número; hora ganha segundos; vazio é omitido).
export function montarCorpo(campos: Campo[], v: Record<string, any>) {
  const out: Record<string, any> = {};
  for (const c of campos) {
    let val = v[c.chave];
    if (c.tipo === 'ref') val = val?.id;
    if (val === '' || val === undefined || val === null) continue;
    if (c.tipo === 'numero') val = Number(String(val).replace(',', '.'));
    if (c.tipo === 'data') val = normalizarData(String(val));
    if (c.tipo === 'hora' && String(val).length === 5) val = `${val}:00`;
    out[c.chave] = val;
  }
  return out;
}

// Retorna a mensagem do primeiro problema encontrado (ou null se estiver tudo certo).
export function validar(campos: Campo[], v: Record<string, any>): string | null {
  for (const c of campos) {
    const val = v[c.chave];
    const vazio = val === undefined || val === null || val === '' || (c.tipo === 'ref' && !val?.id);
    if (c.obrigatorio && vazio && c.tipo !== 'bool') return `Preencha: ${c.rotulo}.`;
    if (vazio) continue;
    if (c.tipo === 'data' && !dataValida(normalizarData(String(val)))) return `${c.rotulo}: use o formato dd/mm/aaaa.`;
    if (c.tipo === 'hora' && !horaValida(String(val))) return `${c.rotulo}: use o formato HH:mm.`;
    if (c.tipo === 'numero' && Number.isNaN(Number(String(val).replace(',', '.')))) return `${c.rotulo}: informe um número.`;
  }
  return null;
}

export async function executarAcao(a: Acao, item: any, valores?: Record<string, any>) {
  const data = a.campos ? montarCorpo(a.campos, valores ?? {}) : undefined;
  const res = await api.request({ method: a.metodo, url: a.caminho(item, valores), data });
  return res.data;
}

export const bonito = (s?: string | null) => (s ? s.replace(/_/g, ' ').toLowerCase().replace(/^\w/, (c) => c.toUpperCase()) : '—');
export const dia = (d?: string | null) => (d ? `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}` : '—');
export const dataHora = (d?: string | null) => (d ? `${dia(d)} ${d.slice(11, 19)}` : '—');
export const hmin = (t?: string | null) => (t ? t.slice(0, 5) : '—');
export const DIAS: Record<string, string> = { MONDAY: 'Segunda', TUESDAY: 'Terça', WEDNESDAY: 'Quarta', THURSDAY: 'Quinta', FRIDAY: 'Sexta', SATURDAY: 'Sábado', SUNDAY: 'Domingo' };
