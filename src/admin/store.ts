import type { Acao, Recurso } from './tipos';

// Guarda, em memória, o que a próxima tela precisa (item escolhido e o que o formulário vai fazer).
export type Contexto =
  | { tipo: 'novo'; recurso: Recurso }
  | { tipo: 'editar'; recurso: Recurso; item: any }
  | { tipo: 'acao'; recurso: Recurso; item: any; acao: Acao };

let item: any = null;
let ctx: Contexto | null = null;
export const selecao = { set: (i: any) => { item = i; }, get: () => item };
export const contexto = { set: (c: Contexto) => { ctx = c; }, get: () => ctx };
