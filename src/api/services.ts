import { api, setToken } from './client';
import { MOCK } from '../config';
import { Aula, AulaBackend, DeteccaoBle, Disciplina, Pauta, Presenca, ResultadoDeteccaoBle, Sessao, StatusPresenca, TokenBle } from './types';

const wait = (ms = 400) => new Promise((r) => setTimeout(r, ms));
const MOCK_TOKEN = '0000aaaa-0000-4000-8000-00000000beef';
const p2 = (n: number) => String(n).padStart(2, '0');
const agora = () => { const d = new Date(); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}T${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(d.getSeconds())}`; };

/* ======= AINDA NÃO EXISTEM NO BACKEND (simulados; contrato em docs/BACKEND_ENDPOINTS.md) ======= */

export async function login(email: string, senha: string): Promise<Sessao> {
  if (MOCK.auth) {
    await wait();
    const prof = email.startsWith('prof');
    return { token: 'mock', perfil: prof ? 'PROFESSOR' : 'ALUNO', usuarioId: 'u1', nome: prof ? 'Prof. Teste' : 'Aluno Teste' };
  }
  const tokens = (await api.post('/auth/login', { email, senha })).data as { accessToken: string };
  setToken(tokens.accessToken);
  const me = (await api.get('/me')).data as {
    usuario: { id: string; nome: string };
    perfis: string[];
  };
  const perfil = me.perfis?.includes('PROFESSOR') ? 'PROFESSOR' : 'ALUNO';
  return { token: tokens.accessToken, perfil, perfis: me.perfis, usuarioId: me.usuario.id, nome: me.usuario.nome };
}

export async function emitirTokenBle(): Promise<TokenBle> {
  return (await api.post('/me/token-ble')).data;
}

export async function aulasReais(): Promise<AulaBackend[]> {
  return (await api.get('/me/aulas', { params: { perfil: 'PROFESSOR' } })).data;
}

export async function abrirChamadaReal(id: string): Promise<void> {
  await api.post(`/aulas/${id}/abrir-chamada`);
}

export async function fecharChamadaReal(id: string): Promise<void> {
  await api.post(`/aulas/${id}/encerrar-chamada`);
}

export async function detectarPresencasBle(aulaId: string, alunosDetectados: DeteccaoBle[]): Promise<ResultadoDeteccaoBle[]> {
  const resposta = (await api.post(`/aulas/${aulaId}/detectar-presenca`, {
    aulaId,
    alunosDetectados,
  })).data as { resultados: ResultadoDeteccaoBle[] };
  return resposta.resultados;
}

/* ---------- dados simulados (compartilhados entre aluno e professor) ---------- */
const DISCS = [
  { id: 'd-tcd', nome: 'Tecnologia de Comunicação de Dados', professor: 'Prof. Teste' },
  { id: 'd-bd', nome: 'Banco de Dados', professor: 'Profa. Marina' },
];
let mockAulas: Aula[] = [
  { id: 'aula-tcd', disciplinaId: 'd-tcd', disciplina: DISCS[0].nome, horario: '19:00', aberta: false },
  { id: 'aula-bd', disciplinaId: 'd-bd', disciplina: DISCS[1].nome, horario: '20:50', aberta: false },
];
// Histórico do "Aluno Teste". Repare: 03/11 tem duas aulas seguidas (19:00 e 19:50), cada uma com sua hora de registro.
const P = (id: string, d: number, ini: string, reg: string | null, status: StatusPresenca): Presenca =>
  ({ id, aulaId: 'a' + id, disciplinaId: DISCS[d].id, disciplina: DISCS[d].nome, aulaInicio: ini, registradoEm: reg, status });
let mockPresencas: Presenca[] = [
  P('5', 1, '2026-11-06T20:50:00', '2026-11-06T20:51:09', 'PRESENTE'),
  P('4', 0, '2026-11-05T19:00:00', null, 'FALTA'),
  P('3', 1, '2026-11-04T20:50:00', '2026-11-04T21:05:33', 'MANUAL'),
  P('2', 0, '2026-11-03T19:50:00', '2026-11-03T19:52:10', 'PRESENTE'),
  P('1', 0, '2026-11-03T19:00:00', '2026-11-03T19:02:41', 'PRESENTE'),
];
const ALUNOS: [string, string, string][] = [
  ['e1', 'Aluno Teste', '2026001'], ['e2', 'Ana Beatriz Lima', '2026002'], ['e3', 'Bruno Souza', '2026003'],
  ['e4', 'Carla Menezes', '2026004'], ['e5', 'Diego Ferreira', '2026005'], ['e6', 'Elisa Moreira', '2026006'],
];
const hoje = agora().slice(0, 10);
type Reg = { status: StatusPresenca; registradoEm: string };
const mockRegs: Record<string, Record<string, Reg>> = {
  'aula-tcd': {
    e2: { status: 'PRESENTE', registradoEm: `${hoje}T19:01:12` },
    e3: { status: 'PRESENTE', registradoEm: `${hoje}T19:03:40` },
    e4: { status: 'MANUAL', registradoEm: `${hoje}T19:20:05` },
  },
  'aula-bd': {},
};

/* ---------- Professor ---------- */
export async function aulasHoje(): Promise<Aula[]> {
  if (MOCK.aulas) { await wait(200); return [...mockAulas]; }
  return (await api.get('/aulas/hoje')).data;
}
export async function abrirChamada(id: string): Promise<void> {
  if (MOCK.aulas) { await wait(); mockAulas = mockAulas.map((a) => a.id === id ? { ...a, aberta: true, tokenBle: MOCK_TOKEN } : a); return; }
  await api.post(`/aulas/${id}/abrir`);
}
export async function fecharChamada(id: string): Promise<void> {
  if (MOCK.aulas) { await wait(); mockAulas = mockAulas.map((a) => a.id === id ? { ...a, aberta: false, tokenBle: null } : a); return; }
  await api.post(`/aulas/${id}/fechar`);
}
// Chamada/pauta completa: todos os alunos matriculados, com status e hora do registro.
export async function pautaDaAula(id: string): Promise<Pauta> {
  if (MOCK.aulas) {
    await wait(200);
    const aula = mockAulas.find((a) => a.id === id)!;
    return { aula, alunos: ALUNOS.map(([estudanteId, nome, matricula]) => {
      const r = mockRegs[id]?.[estudanteId];
      return { estudanteId, nome, matricula, status: r?.status ?? 'FALTA', registradoEm: r?.registradoEm ?? null };
    }) };
  }
  return (await api.get(`/aulas/${id}/chamada`)).data;
}

/* ---------- Aluno ---------- */
export async function minhasDisciplinas(): Promise<Disciplina[]> {
  if (MOCK.disciplinas) {
    await wait(200);
    return DISCS.map((d) => {
      const regs = mockPresencas.filter((p) => p.disciplinaId === d.id);
      const aula = mockAulas.find((a) => a.disciplinaId === d.id);
      return { ...d, totalAulas: regs.length, presencas: regs.filter((p) => p.status !== 'FALTA').length,
        aulaAtual: aula ? { aulaId: aula.id, horario: aula.horario, aberta: aula.aberta, registradoEm: mockRegs[aula.id]?.e1?.registradoEm ?? null } : null };
    });
  }
  return (await api.get('/disciplinas/minhas')).data;
}
export async function presencasDaDisciplina(disciplinaId: string): Promise<Presenca[]> {
  if (MOCK.presencas) {
    await wait(200);
    return mockPresencas.filter((p) => p.disciplinaId === disciplinaId).sort((a, b) => b.aulaInicio.localeCompare(a.aulaInicio));
  }
  return (await api.get('/presencas/minhas', { params: { disciplinaId } })).data;
}
export async function registrarPresenca(tokenBle: string): Promise<void> {
  if (MOCK.presencas) {
    await wait();
    const aula = mockAulas.find((a) => a.aberta) ?? mockAulas[0]; // no mock, sem chamada aberta usa a 1ª aula
    if (mockRegs[aula.id].e1) throw new Error('Você já registrou presença nesta aula.');
    const t = agora();
    mockRegs[aula.id].e1 = { status: 'PRESENTE', registradoEm: t };
    mockPresencas = [{ id: String(Date.now()), aulaId: aula.id, disciplinaId: aula.disciplinaId, disciplina: aula.disciplina,
      aulaInicio: `${t.slice(0, 10)}T${aula.horario}:00`, registradoEm: t, status: 'PRESENTE' }, ...mockPresencas];
    return;
  }
  await api.post('/presencas/registrar', { tokenBle });
}

/* ======= JÁ EXISTEM NO BACKEND (reais; ainda sem tela) ======= */
// cpf só dígitos (máx 11), senha >= 8. Aluno usa "usuarioId"; professor usa "userId".
export async function cadastrarAluno(d: { nome: string; email: string; senha: string; cpf: string; cursoId: string }) {
  const u = (await api.post('/usuarios', { nome: d.nome, email: d.email, senha: d.senha, cpf: d.cpf })).data;
  return (await api.post('/estudantes', { usuarioId: u.id, cursoId: d.cursoId })).data;
}
export async function listarCursos() {
  return (await api.get('/cursos', { params: { size: 50 } })).data.content as { id: string; nome: string }[];
}
