export type Perfil = 'ALUNO' | 'PROFESSOR';
export type StatusPresenca = 'PRESENTE' | 'FALTA' | 'MANUAL';
export interface Sessao { token: string; perfil: Perfil; usuarioId: string; nome: string; }
// Datas/horas: "yyyy-MM-ddTHH:mm:ss"
export interface Presenca { id: string; aulaId: string; disciplinaId: string; disciplina: string; aulaInicio: string; registradoEm: string | null; status: StatusPresenca; }
export interface Aula { id: string; disciplinaId: string; disciplina: string; horario: string; aberta: boolean; tokenBle?: string | null; }
export interface Disciplina {
  id: string; nome: string; professor: string; totalAulas: number; presencas: number;
  aulaAtual: { aulaId: string; horario: string; aberta: boolean; registradoEm: string | null } | null;
}
export interface AlunoPauta { estudanteId: string; nome: string; matricula: string; status: StatusPresenca; registradoEm: string | null; }
export interface Pauta { aula: Aula; alunos: AlunoPauta[]; }
