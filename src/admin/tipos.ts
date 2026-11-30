import { Ionicons } from '@expo/vector-icons';
import type { Tom } from '../components/ui';

export type TipoCampo = 'texto' | 'multilinha' | 'email' | 'senha' | 'numero' | 'data' | 'hora' | 'bool' | 'enum' | 'ref';
export interface Campo {
  chave: string; rotulo: string; tipo: TipoCampo; obrigatorio?: boolean;
  opcoes?: string[];                 // tipo enum
  ref?: string;                      // tipo ref: chave de outro recurso (lista para escolher)
  dica?: string; padrao?: () => any; // valor inicial
  teclado?: 'numeric' | 'email-address'; maxLength?: number;
}
export interface Acao {
  id: string; rotulo: string; metodo: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  caminho: (it: any, v?: Record<string, any>) => string;
  campos?: Campo[];                  // se existir, abre um formulário antes de executar
  preencher?: (it: any) => Record<string, any>;
  confirmar?: string; perigo?: boolean;
  visivel?: (it: any) => boolean;
  resposta?: (dados: any, it: any) => string; // mensagem mostrada depois de executar
}
export interface SubItem { id: string; titulo: string; sub?: string; acoes: Acao[]; }
export interface Recurso {
  chave: string; titulo: string; grupo: string; icone: keyof typeof Ionicons.glyphMap;
  caminho: string; somenteLeitura?: boolean;
  tituloItem: (it: any) => string; subItem: (it: any) => string;
  marca?: (it: any) => { texto: string; tom: Tom } | null;
  busca?: boolean; filtroStatus?: boolean; filtros?: Campo[];
  criar?: Campo[];
  editar?: { metodo: 'PUT' | 'PATCH'; caminho: (it: any) => string; campos: Campo[]; preencher: (it: any) => Record<string, any> };
  detalhes: (it: any) => [string, string][];
  subitens?: (it: any) => SubItem[];
  acoes: Acao[];
}
