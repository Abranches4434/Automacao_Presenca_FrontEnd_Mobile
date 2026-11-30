import { api, getRefreshToken, setTokens } from './client';
import { Aula, DeteccaoBle, Disciplina, Pauta, Presenca, ResultadoDeteccaoBle, Sessao, StatusPresenca, TokenBle } from './types';

const page = (d: any): any[] => (Array.isArray(d) ? d : d?.content ?? []);
const hm = (t: string) => t.slice(0, 5);
const iso = (data: string, hora: string) => `${data}T${hora.length === 5 ? hora + ':00' : hora}`;
const situacao = (s?: string | null, origem?: string | null): StatusPresenca =>
  s === 'PRESENTE' ? (origem === 'PROFESSOR' ? 'MANUAL' : 'PRESENTE') : s === 'AUSENTE' ? 'FALTA' : s === 'JUSTIFICADA' ? 'JUSTIFICADA' : 'PENDENTE';

/* ===================== AUTENTICAÇÃO ===================== */
// Lê os claims de um JWT (só ASCII). Usado apenas como alternativa se o /me falhar.
function decodeJwt(token: string): any {
  const abc = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const p = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/').replace(/=+$/, '');
  let bits = '', out = '';
  for (const ch of p) bits += abc.indexOf(ch).toString(2).padStart(6, '0');
  for (let i = 0; i + 8 <= bits.length; i += 8) out += String.fromCharCode(parseInt(bits.slice(i, i + 8), 2));
  return JSON.parse(out);
}
const SEM_PERFIL = 'Este usuário não tem perfil de administrador, professor ou aluno.';

export async function login(email: string, senha: string): Promise<Sessao> {
  const { data: t } = await api.post('/auth/login', { email, senha });
  setTokens(t.accessToken, t.refreshToken);
  let me: any = null;
  try { me = (await api.get('/me')).data; } // permitido mesmo com senha temporária
  catch { /* alternativa: dados do próprio token */ }
  try {
    if (me) {
      const admin = !!me.usuario?.administrador || (me.perfis ?? []).some((p: string) => /ADMIN/i.test(p));
      if (!admin && !me.professor && !me.estudante) throw new Error(SEM_PERFIL);
      return { perfil: admin ? 'ADMIN' : me.professor ? 'PROFESSOR' : 'ALUNO', usuarioId: me.usuario.id, nome: me.usuario.nome,
        estudanteId: me.estudante?.id, professorId: me.professor?.id, senhaTemporaria: !!t.senhaTemporaria };
    }
    const c = decodeJwt(t.accessToken);
    const admin = (c.roles ?? []).some((p: string) => /ADMIN/i.test(p));
    if (!admin && !c.professorId && !c.estudanteId) throw new Error(SEM_PERFIL);
    return { perfil: admin ? 'ADMIN' : c.professorId ? 'PROFESSOR' : 'ALUNO', usuarioId: c.sub,
      nome: String(c.email ?? c.sub ?? 'Usuário').split('@')[0], estudanteId: c.estudanteId, professorId: c.professorId, senhaTemporaria: !!t.senhaTemporaria };
  } catch (e) { setTokens(null, null); throw e; }
}
export async function logout(): Promise<void> {
  const r = getRefreshToken();
  try { if (r) await api.post('/auth/logout', { refreshToken: r }); }
  catch { /* já saiu do app */ }
  finally { setTokens(null, null); }
}
export async function trocarSenha(senhaAntiga: string, novaSenha: string): Promise<void> {
  await api.patch('/me/senha', { senhaAntiga, novaSenha });
}

/* ===================== ALUNO ===================== */
export async function minhasDisciplinas(): Promise<Disciplina[]> {
  const [mats, hoje] = await Promise.all([
    api.get('/me/matriculas', { params: { situacao: 'ATIVA', size: 100 } }).then((r) => page(r.data)),
    api.get('/me/aulas').then((r) => page(r.data)),
  ]);
  return Promise.all(mats.map(async (m: any): Promise<Disciplina> => {
    const f = (await api.get(`/me/matriculas/${m.id}/presencas`)).data;
    const deHoje = hoje.filter((a: any) => a.turmaId === m.turma.id);
    const feita = (a: any) => a.minhaPresenca?.situacao === 'PRESENTE';
    const aula = deHoje.find((a: any) => a.status === 'CHAMADA_ABERTA' && !feita(a)) ?? deHoje.find(feita) ?? deHoje.find((a: any) => a.status === 'CHAMADA_ABERTA');
    return {
      id: m.id, nome: m.turma.disciplinaNome, professor: m.turma.professorNome ?? '',
      frequencia: f.resumo?.frequenciaParcial ?? null, emRisco: !!f.resumo?.emRisco,
      totalAulas: f.resumo?.totalAulas ?? 0, presencas: f.resumo?.aulasPresentes ?? 0,
      aulaAtual: aula ? { aulaId: aula.id, horario: hm(aula.horaInicio), aberta: aula.status === 'CHAMADA_ABERTA',
        presente: feita(aula), registradoEm: aula.minhaPresenca?.registradaEm ?? null } : null,
    };
  }));
}

export async function presencasDaDisciplina(matriculaId: string): Promise<Presenca[]> {
  const f = (await api.get(`/me/matriculas/${matriculaId}/presencas`)).data;
  return (f.aulas ?? []).filter((a: any) => a.situacao).map((a: any): Presenca => ({
    id: a.aulaId, aulaId: a.aulaId, disciplina: f.disciplinaNome, aulaInicio: iso(a.data, a.horaInicio),
    registradoEm: a.registradaEm ?? null, status: situacao(a.situacao, a.origem),
  })).sort((a: Presenca, b: Presenca) => b.aulaInicio.localeCompare(a.aulaInicio));
}

export async function registrarPresenca(aulaId: string, codigo: string): Promise<void> {
  await api.post(`/aulas/${aulaId}/checkin`, { codigo: codigo.trim().toUpperCase() });
}

// Aluno: pede ao back um identificador de uso único (UUID) para transmitir por Bluetooth.
export async function emitirTokenBle(): Promise<TokenBle> {
  return (await api.post('/me/token-ble')).data;
}

/* ===================== PROFESSOR ===================== */
// Código e expiração da chamada aberta (o back só deixa o professor da turma consultar).
async function chamada(id: string): Promise<{ codigo: string; expiraEm: string } | null> {
  try { return (await api.get(`/aulas/${id}/chamada`)).data; } catch { return null; }
}
const toAula = (a: any, c: { codigo: string; expiraEm: string } | null): Aula => ({
  id: a.id, turmaId: a.turmaId, disciplina: a.disciplinaNome ?? 'Turma', turmaCodigo: a.turmaCodigo,
  horario: `${hm(a.horaInicio)} – ${hm(a.horaFim)}`, status: a.status, aberta: a.status === 'CHAMADA_ABERTA',
  codigo: c?.codigo ?? null, expiraEm: c?.expiraEm ?? a.chamadaExpiraEm ?? null,
});

export async function aulasHoje(): Promise<Aula[]> {
  const aulas = await api.get('/me/aulas', { params: { perfil: 'PROFESSOR' } }).then((r) => page(r.data));
  return Promise.all(aulas.map(async (a: any) => toAula(a, a.status === 'CHAMADA_ABERTA' ? await chamada(a.id) : null)));
}
export async function abrirChamada(id: string): Promise<{ codigo: string; expiraEm: string } | null> {
  const { data } = await api.post(`/aulas/${id}/abrir-chamada`, {});
  return data?.codigo ? { codigo: data.codigo, expiraEm: data.expiraEm } : null;
}
export async function encerrarChamada(id: string): Promise<void> { await api.post(`/aulas/${id}/encerrar-chamada`); }

// Pauta de presença: matrículas ativas da turma + registros da aula (quem não registrou fica PENDENTE).
export async function pautaDaAula(aulaId: string): Promise<Pauta> {
  const aula = (await api.get(`/aulas/${aulaId}`)).data;
  const [mats, pres, ch] = await Promise.all([
    api.get(`/turmas/${aula.turmaId}/matriculas`, { params: { situacao: 'ATIVA', size: 100 } }).then((r) => page(r.data)),
    api.get(`/aulas/${aulaId}/presencas`).then((r) => r.data as any[]),
    aula.status === 'CHAMADA_ABERTA' ? chamada(aulaId) : Promise.resolve(null),
  ]);
  const porMat = new Map<string, any>(pres.map((p): [string, any] => [p.matriculaId, p]));
  const alunos = mats.map((m: any) => {
    const p = porMat.get(m.id);
    return { matriculaId: m.id, nome: m.estudante.nome, matricula: m.estudante.registroAcademico,
      status: p ? situacao(p.situacao, p.origem) : aula.status === 'ENCERRADA' ? 'FALTA' : 'PENDENTE', registradoEm: p?.registradaEm ?? null };
  }).sort((a: any, b: any) => a.nome.localeCompare(b.nome));
  const a = toAula(aula, ch);
  return { aula: a, disciplina: a.disciplina, alunos };
}

// Presença manual pelo professor.
export async function lancarPresenca(aulaId: string, matriculaId: string): Promise<void> {
  await api.put(`/aulas/${aulaId}/presencas`, { itens: [{ matriculaId, situacao: 'PRESENTE' }] });
}

// Professor: envia os identificadores Bluetooth detectados no escaneamento.
export async function detectarPresencas(aulaId: string, alunosDetectados: DeteccaoBle[]): Promise<ResultadoDeteccaoBle[]> {
  const { data } = await api.post(`/aulas/${aulaId}/detectar-presenca`, { aulaId, alunosDetectados });
  return data.resultados ?? [];
}
