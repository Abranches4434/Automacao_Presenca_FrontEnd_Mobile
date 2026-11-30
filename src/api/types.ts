export type Perfil = 'ALUNO' | 'PROFESSOR';
export type StatusPresenca = 'PRESENTE' | 'FALTA' | 'MANUAL';
export interface Sessao { token: string; perfil: Perfil; perfis?: string[]; usuarioId: string; nome: string; }
// Datas/horas: "yyyy-MM-ddTHH:mm:ss"
export interface Presenca { id: string; aulaId: string; disciplinaId: string; disciplina: string; aulaInicio: string; registradoEm: string | null; status: StatusPresenca; }
export interface Aula { id: string; disciplinaId: string; disciplina: string; horario: string; aberta: boolean; tokenBle?: string | null; }
export interface Disciplina {
  id: string; nome: string; professor: string; totalAulas: number; presencas: number;
  aulaAtual: { aulaId: string; horario: string; aberta: boolean; registradoEm: string | null } | null;
}
export interface AlunoPauta { estudanteId: string; nome: string; matricula: string; status: StatusPresenca; registradoEm: string | null; }
export interface Pauta { aula: Aula; alunos: AlunoPauta[]; }

export interface TokenBle { identificador: string; expiraEm: string; }
export interface DeteccaoBle { identificador: string; rssi: number; }
export type StatusDeteccaoBle = 'REGISTRADA' | 'DUPLICADA' | 'TOKEN_INVALIDO' | 'TOKEN_EXPIRADO' | 'TOKEN_JA_USADO' | 'ALUNO_NAO_MATRICULADO' | 'IDENTIFICADOR_REPETIDO';
export interface ResultadoDeteccaoBle {
  identificador: string;
  status: StatusDeteccaoBle;
  estudanteId: string | null;
  nome: string | null;
  mensagem: string;
}
export interface AulaBackend {
  id: string;
  turmaId: string | null;
  data: string;
  horaInicio: string;
  horaFim: string;
  status: 'AGENDADA' | 'CHAMADA_ABERTA' | 'ENCERRADA' | 'CANCELADA';
  sala: string | null;
  chamadaExpiraEm: string | null;
}
