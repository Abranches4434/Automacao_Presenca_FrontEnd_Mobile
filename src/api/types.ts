export type Perfil = 'ALUNO' | 'PROFESSOR' | 'ADMIN';
// Mapeamento do back: PRESENTE (origem PROFESSOR) -> MANUAL · AUSENTE -> FALTA · JUSTIFICADA -> JUSTIFICADA · sem registro -> PENDENTE
export type StatusPresenca = 'PRESENTE' | 'FALTA' | 'MANUAL' | 'JUSTIFICADA' | 'PENDENTE';
export type StatusAula = 'AGENDADA' | 'CHAMADA_ABERTA' | 'ENCERRADA' | 'CANCELADA';

export interface Sessao {
  perfil: Perfil; usuarioId: string; nome: string;
  estudanteId?: string; professorId?: string; senhaTemporaria: boolean;
}
// Datas/horas: "yyyy-MM-ddTHH:mm:ss"
export interface Presenca { id: string; aulaId: string; disciplina: string; aulaInicio: string; registradoEm: string | null; status: StatusPresenca; }
export interface Aula {
  id: string; turmaId: string; disciplina: string; turmaCodigo?: string | null; horario: string; status: StatusAula; aberta: boolean;
  codigo?: string | null; expiraEm?: string | null;
}
export interface Disciplina {
  id: string; // id da matrícula
  nome: string; professor: string; frequencia: number | null; emRisco: boolean; totalAulas: number; presencas: number;
  aulaAtual: { aulaId: string; horario: string; aberta: boolean; presente: boolean; registradoEm: string | null } | null;
}
export interface AlunoPauta { matriculaId: string; nome: string; matricula: string; status: StatusPresenca; registradoEm: string | null; }
export interface Pauta { aula: Aula; disciplina: string; alunos: AlunoPauta[]; }

export interface TokenBle { identificador: string; expiraEm: string; }
export interface DeteccaoBle { identificador: string; rssi: number; }
export type StatusDeteccaoBle = 'REGISTRADA' | 'DUPLICADA' | 'TOKEN_INVALIDO' | 'TOKEN_EXPIRADO' | 'TOKEN_JA_USADO' | 'ALUNO_NAO_MATRICULADO' | 'IDENTIFICADOR_REPETIDO';
export interface ResultadoDeteccaoBle {
  identificador: string; status: StatusDeteccaoBle; estudanteId: string | null; nome: string | null; mensagem: string | null;
}
