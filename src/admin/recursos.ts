import type { Tom } from '../components/ui';
import type { Acao, Campo, Recurso } from './tipos';
import { bonito, dataHora, dia, DIAS, hmin } from './executar';

/* ---------- utilitários ---------- */
const hoje = () => { const d = new Date(); return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`; };
const TOM: Record<string, Tom> = {
  ATIVA: 'ok', ATIVO: 'ok', EM_ANDAMENTO: 'ok', CHAMADA_ABERTA: 'ok', APROVADO: 'ok',
  ABERTA: 'alerta', PLANEJADO: 'alerta', AGENDADA: 'alerta', TRANCADA: 'alerta', TRANCADO: 'alerta',
  CANCELADA: 'erro', REPROVADO_NOTA: 'erro', REPROVADO_FALTA: 'erro', JUBILADO: 'erro',
  ENCERRADA: 'neutro', ENCERRADO: 'neutro', FORMADO: 'neutro',
};
const sit = (s?: string | null) => (s ? { texto: bonito(s), tom: TOM[s] ?? ('neutro' as Tom) } : null);
const ativo = (it: any) => ({ texto: it.status === false ? 'Inativo' : 'Ativo', tom: (it.status === false ? 'neutro' : 'ok') as Tom });
const ref = (id?: string | null, rotulo?: string | null) => (id ? { id, rotulo: rotulo ?? id } : undefined);

const desativar = (base: string, rotulo = 'Desativar'): Acao => ({
  id: 'desativar', rotulo, metodo: 'DELETE', caminho: (it) => `${base}/${it.id}`, perigo: true,
  confirmar: 'Desativar este registro? Ele deixa de aparecer nas listas de ativos (pode ser reativado).', visivel: (it) => it.status !== false,
});
const reativar = (base: string): Acao => ({
  id: 'reativar', rotulo: 'Reativar', metodo: 'PATCH', caminho: (it) => `${base}/${it.id}/reativar`, visivel: (it) => it.status === false,
});

const SITUACAO_ACADEMICA = ['ATIVO', 'TRANCADO', 'FORMADO', 'JUBILADO'];
const TITULACAO = ['GRADUADO', 'ESPECIALISTA', 'MESTRE', 'DOUTOR', 'POS_DOUTOR'];
const TIPO_DIA = ['FERIADO', 'RECESSO', 'EVENTO'];
const TIPO_AULA = ['REGULAR', 'REPOSICAO', 'EXTRA'];
const STATUS_AULA = ['AGENDADA', 'CHAMADA_ABERTA', 'ENCERRADA', 'CANCELADA'];
const SIT_TURMA = ['ABERTA', 'EM_ANDAMENTO', 'ENCERRADA', 'CANCELADA'];
const SIT_PERIODO = ['PLANEJADO', 'EM_ANDAMENTO', 'ENCERRADO'];
const SIT_MATRICULA = ['ATIVA', 'TRANCADA', 'CANCELADA', 'APROVADO', 'REPROVADO_NOTA', 'REPROVADO_FALTA'];

const HORARIO: Campo[] = [
  { chave: 'diaSemana', rotulo: 'Dia da semana', tipo: 'enum', opcoes: Object.keys(DIAS), obrigatorio: true },
  { chave: 'horaInicio', rotulo: 'Hora de início', tipo: 'hora', obrigatorio: true, dica: 'HH:mm, ex.: 18:00' },
  { chave: 'horaFim', rotulo: 'Hora de fim', tipo: 'hora', obrigatorio: true, dica: 'HH:mm, ex.: 18:40' },
  { chave: 'sala', rotulo: 'Sala', tipo: 'texto', maxLength: 50 },
];
const DURACAO: Campo[] = [{ chave: 'duracaoMinutos', rotulo: 'Duração da chamada (minutos)', tipo: 'numero', teclado: 'numeric', dica: 'Opcional. Se vazio, vale o padrão do servidor.' }];

/* ---------- recursos ---------- */
const usuarios: Recurso = {
  chave: 'usuarios', titulo: 'Usuários', grupo: 'Pessoas', icone: 'people-outline', caminho: '/usuarios',
  tituloItem: (u) => u.nome, subItem: (u) => `${u.email}${u.administrador ? ' · Administrador' : ''}`, marca: ativo, busca: true, filtroStatus: true,
  criar: [
    { chave: 'nome', rotulo: 'Nome', tipo: 'texto', obrigatorio: true, maxLength: 100 },
    { chave: 'email', rotulo: 'E-mail', tipo: 'email', obrigatorio: true, teclado: 'email-address' },
    { chave: 'cpf', rotulo: 'CPF', tipo: 'texto', obrigatorio: true, teclado: 'numeric', maxLength: 11, dica: '11 dígitos, só números (precisa ser um CPF válido).' },
    { chave: 'senha', rotulo: 'Senha inicial', tipo: 'senha', obrigatorio: true, dica: 'Senha forte (maiúscula, minúscula, número e símbolo). O servidor informa se faltar algo.' },
  ],
  editar: { metodo: 'PUT', caminho: (u) => `/usuarios/${u.id}`, preencher: (u) => ({ nome: u.nome, email: u.email }),
    campos: [{ chave: 'nome', rotulo: 'Nome', tipo: 'texto', obrigatorio: true, maxLength: 100 }, { chave: 'email', rotulo: 'E-mail', tipo: 'email', obrigatorio: true, teclado: 'email-address' }] },
  detalhes: (u) => [['E-mail', u.email], ['Administrador', u.administrador ? 'Sim' : 'Não'], ['Situação', u.status === false ? 'Inativo' : 'Ativo']],
  acoes: [
    { id: 'resetar', rotulo: 'Resetar senha (gerar temporária)', metodo: 'POST', caminho: (u) => `/usuarios/${u.id}/resetar-senha`,
      confirmar: 'Gerar uma senha temporária? O usuário terá que trocá-la no próximo acesso.',
      resposta: (d) => `Senha temporária: ${d?.senhaTemporaria}\n\nEntregue ao usuário. Ela só aparece agora.` },
    { id: 'desbloquear', rotulo: 'Desbloquear conta', metodo: 'POST', caminho: (u) => `/usuarios/${u.id}/desbloquear`, confirmar: 'Desbloquear esta conta?' },
    desativar('/usuarios', 'Desativar usuário'), reativar('/usuarios'),
  ],
};

const estudantes: Recurso = {
  chave: 'estudantes', titulo: 'Estudantes', grupo: 'Pessoas', icone: 'school-outline', caminho: '/estudantes',
  tituloItem: (e) => e.nome, subItem: (e) => `RA ${e.registroAcademico} · ${e.curso?.nome ?? '—'}`, marca: (e) => sit(e.situacaoAcademica), busca: true, filtroStatus: true,
  filtros: [
    { chave: 'situacaoAcademica', rotulo: 'Situação acadêmica', tipo: 'enum', opcoes: SITUACAO_ACADEMICA },
    { chave: 'cursoId', rotulo: 'Curso', tipo: 'ref', ref: 'cursos' },
  ],
  criar: [
    { chave: 'usuarioId', rotulo: 'Usuário', tipo: 'ref', ref: 'usuarios', obrigatorio: true },
    { chave: 'cursoId', rotulo: 'Curso', tipo: 'ref', ref: 'cursos', obrigatorio: true },
    { chave: 'dataIngresso', rotulo: 'Data de ingresso', tipo: 'data', obrigatorio: true, padrao: hoje, dica: 'dd/mm/aaaa' },
  ],
  editar: { metodo: 'PUT', caminho: (e) => `/estudantes/${e.id}`, preencher: (e) => ({ cursoId: ref(e.curso?.id, e.curso?.nome), dataIngresso: dia(e.dataIngresso) }),
    campos: [{ chave: 'cursoId', rotulo: 'Curso', tipo: 'ref', ref: 'cursos', obrigatorio: true }, { chave: 'dataIngresso', rotulo: 'Data de ingresso', tipo: 'data', obrigatorio: true, dica: 'dd/mm/aaaa' }] },
  detalhes: (e) => [['Registro acadêmico', e.registroAcademico], ['Curso', e.curso?.nome ?? '—'], ['Ingresso', dia(e.dataIngresso)], ['Situação acadêmica', bonito(e.situacaoAcademica)], ['Cadastro', e.status === false ? 'Inativo' : 'Ativo']],
  acoes: [
    { id: 'situacao', rotulo: 'Alterar situação acadêmica', metodo: 'PATCH', caminho: (e) => `/estudantes/${e.id}/situacao`,
      campos: [{ chave: 'situacaoAcademica', rotulo: 'Situação acadêmica', tipo: 'enum', opcoes: SITUACAO_ACADEMICA, obrigatorio: true }],
      preencher: (e) => ({ situacaoAcademica: e.situacaoAcademica }) },
    desativar('/estudantes', 'Desativar estudante'), reativar('/estudantes'),
  ],
};

const professores: Recurso = {
  chave: 'professores', titulo: 'Professores', grupo: 'Pessoas', icone: 'person-outline', caminho: '/professores',
  tituloItem: (p) => p.nome, subItem: (p) => `${p.registro} · ${p.departamento}`, marca: (p) => (p.titulacao ? { texto: bonito(p.titulacao), tom: 'neutro' as Tom } : ativo(p)), busca: true, filtroStatus: true,
  criar: [
    { chave: 'usuarioId', rotulo: 'Usuário', tipo: 'ref', ref: 'usuarios', obrigatorio: true },
    { chave: 'registro', rotulo: 'Registro', tipo: 'texto', obrigatorio: true, maxLength: 20 },
    { chave: 'departamento', rotulo: 'Departamento', tipo: 'texto', obrigatorio: true, maxLength: 100 },
    { chave: 'titulacao', rotulo: 'Titulação', tipo: 'enum', opcoes: TITULACAO },
    { chave: 'dataContratacao', rotulo: 'Data de contratação', tipo: 'data', dica: 'dd/mm/aaaa' },
  ],
  editar: { metodo: 'PUT', caminho: (p) => `/professores/${p.id}`,
    preencher: (p) => ({ registro: p.registro, departamento: p.departamento, titulacao: p.titulacao ?? '', dataContratacao: p.dataContratacao ? dia(p.dataContratacao) : '' }),
    campos: [
      { chave: 'registro', rotulo: 'Registro', tipo: 'texto', obrigatorio: true, maxLength: 20 },
      { chave: 'departamento', rotulo: 'Departamento', tipo: 'texto', obrigatorio: true, maxLength: 100 },
      { chave: 'titulacao', rotulo: 'Titulação', tipo: 'enum', opcoes: TITULACAO },
      { chave: 'dataContratacao', rotulo: 'Data de contratação', tipo: 'data', dica: 'dd/mm/aaaa' },
    ] },
  detalhes: (p) => [['Registro', p.registro], ['Departamento', p.departamento], ['Titulação', bonito(p.titulacao)], ['Contratação', p.dataContratacao ? dia(p.dataContratacao) : '—'], ['Cadastro', p.status === false ? 'Inativo' : 'Ativo']],
  acoes: [desativar('/professores', 'Desativar professor'), reativar('/professores')],
};

const CURSO_CAMPOS: Campo[] = [
  { chave: 'codigo', rotulo: 'Código', tipo: 'texto', obrigatorio: true, maxLength: 20 },
  { chave: 'nome', rotulo: 'Nome', tipo: 'texto', obrigatorio: true, maxLength: 100 },
  { chave: 'descricao', rotulo: 'Descrição', tipo: 'multilinha', obrigatorio: true, maxLength: 200 },
  { chave: 'duracaoSemestres', rotulo: 'Duração (semestres)', tipo: 'numero', obrigatorio: true, teclado: 'numeric' },
];
const cursos: Recurso = {
  chave: 'cursos', titulo: 'Cursos', grupo: 'Acadêmico', icone: 'ribbon-outline', caminho: '/cursos',
  tituloItem: (c) => `${c.codigo} · ${c.nome}`, subItem: (c) => `${c.duracaoSemestres} semestres`, marca: ativo, busca: true, filtroStatus: true,
  criar: CURSO_CAMPOS,
  editar: { metodo: 'PUT', caminho: (c) => `/cursos/${c.id}`, campos: CURSO_CAMPOS, preencher: (c) => ({ codigo: c.codigo, nome: c.nome, descricao: c.descricao, duracaoSemestres: String(c.duracaoSemestres) }) },
  detalhes: (c) => [['Código', c.codigo], ['Nome', c.nome], ['Descrição', c.descricao], ['Duração', `${c.duracaoSemestres} semestres`], ['Situação', c.status === false ? 'Inativo' : 'Ativo']],
  acoes: [
    { id: 'matriz', rotulo: 'Ver matriz curricular', metodo: 'GET', caminho: (c) => `/cursos/${c.id}/matriz`,
      resposta: (d) => (Array.isArray(d) && d.length
        ? d.map((x: any) => `• ${x.disciplinaNome ?? x.disciplina?.nome ?? x.disciplinaId} — ${x.periodoSugerido ? `${x.periodoSugerido}º período` : 'sem período'}${x.obrigatoria === false ? ' (optativa)' : ''}`).join('\n')
        : 'A matriz deste curso está vazia.') },
    { id: 'matriz-add', rotulo: 'Incluir disciplina na matriz', metodo: 'POST', caminho: (c) => `/cursos/${c.id}/matriz`,
      campos: [
        { chave: 'disciplinaId', rotulo: 'Disciplina', tipo: 'ref', ref: 'disciplinas', obrigatorio: true },
        { chave: 'periodoSugerido', rotulo: 'Período sugerido', tipo: 'numero', teclado: 'numeric', obrigatorio: true, padrao: () => 1 },
        { chave: 'obrigatoria', rotulo: 'Disciplina obrigatória', tipo: 'bool', padrao: () => true },
      ] },
    desativar('/cursos', 'Desativar curso'), reativar('/cursos'),
  ],
};

const DISC_CAMPOS: Campo[] = [
  { chave: 'codigo', rotulo: 'Código', tipo: 'texto', obrigatorio: true, maxLength: 20 },
  { chave: 'nome', rotulo: 'Nome', tipo: 'texto', obrigatorio: true, maxLength: 100 },
  { chave: 'ementa', rotulo: 'Ementa', tipo: 'multilinha', maxLength: 1000 },
  { chave: 'cargaHoraria', rotulo: 'Carga horária (horas)', tipo: 'numero', obrigatorio: true, teclado: 'numeric' },
];
const disciplinas: Recurso = {
  chave: 'disciplinas', titulo: 'Disciplinas', grupo: 'Acadêmico', icone: 'book-outline', caminho: '/disciplinas',
  tituloItem: (d) => `${d.codigo} · ${d.nome}`, subItem: (d) => `${d.cargaHoraria} h`, marca: ativo, busca: true, filtroStatus: true,
  criar: DISC_CAMPOS,
  editar: { metodo: 'PUT', caminho: (d) => `/disciplinas/${d.id}`, campos: DISC_CAMPOS, preencher: (d) => ({ codigo: d.codigo, nome: d.nome, ementa: d.ementa ?? '', cargaHoraria: String(d.cargaHoraria) }) },
  detalhes: (d) => [['Código', d.codigo], ['Nome', d.nome], ['Carga horária', `${d.cargaHoraria} h`], ['Ementa', d.ementa || '—'], ['Situação', d.status === false ? 'Inativa' : 'Ativa']],
  acoes: [
    { id: 'prereq', rotulo: 'Ver pré-requisitos', metodo: 'GET', caminho: (d) => `/disciplinas/${d.id}/pre-requisitos`,
      resposta: (r) => (Array.isArray(r) && r.length ? r.map((x: any) => `• ${x.codigo} · ${x.nome}`).join('\n') : 'Sem pré-requisitos.') },
    { id: 'prereq-add', rotulo: 'Adicionar pré-requisito', metodo: 'POST', caminho: (d) => `/disciplinas/${d.id}/pre-requisitos`,
      campos: [{ chave: 'preRequisitoId', rotulo: 'Disciplina pré-requisito', tipo: 'ref', ref: 'disciplinas', obrigatorio: true }] },
    { id: 'prereq-rm', rotulo: 'Remover pré-requisito', metodo: 'DELETE', perigo: true, caminho: (d, v) => `/disciplinas/${d.id}/pre-requisitos/${v?.preRequisitoId?.id}`,
      campos: [{ chave: 'preRequisitoId', rotulo: 'Pré-requisito a remover', tipo: 'ref', ref: 'disciplinas', obrigatorio: true }] },
    desativar('/disciplinas', 'Desativar disciplina'), reativar('/disciplinas'),
  ],
};

const PERIODO_CAMPOS: Campo[] = [
  { chave: 'nome', rotulo: 'Nome', tipo: 'texto', obrigatorio: true, maxLength: 20, dica: 'Ex.: 2026.2' },
  { chave: 'dataInicio', rotulo: 'Data de início', tipo: 'data', obrigatorio: true, dica: 'dd/mm/aaaa' },
  { chave: 'dataFim', rotulo: 'Data de fim', tipo: 'data', obrigatorio: true, dica: 'dd/mm/aaaa' },
];
const periodos: Recurso = {
  chave: 'periodos', titulo: 'Períodos letivos', grupo: 'Acadêmico', icone: 'calendar-outline', caminho: '/periodos-letivos',
  tituloItem: (p) => p.nome, subItem: (p) => `${dia(p.dataInicio)} a ${dia(p.dataFim)}`, marca: (p) => sit(p.situacao), busca: true, filtroStatus: true,
  filtros: [{ chave: 'situacao', rotulo: 'Situação', tipo: 'enum', opcoes: SIT_PERIODO }],
  criar: PERIODO_CAMPOS,
  editar: { metodo: 'PUT', caminho: (p) => `/periodos-letivos/${p.id}`, campos: PERIODO_CAMPOS, preencher: (p) => ({ nome: p.nome, dataInicio: dia(p.dataInicio), dataFim: dia(p.dataFim) }) },
  detalhes: (p) => [['Início', dia(p.dataInicio)], ['Fim', dia(p.dataFim)], ['Situação', bonito(p.situacao)], ['Cadastro', p.status === false ? 'Inativo' : 'Ativo']],
  acoes: [
    { id: 'iniciar', rotulo: 'Iniciar período', metodo: 'POST', caminho: (p) => `/periodos-letivos/${p.id}/iniciar`, confirmar: 'Iniciar este período letivo?', visivel: (p) => p.situacao === 'PLANEJADO' },
    { id: 'encerrar', rotulo: 'Encerrar período', metodo: 'POST', caminho: (p) => `/periodos-letivos/${p.id}/encerrar`, confirmar: 'Encerrar este período letivo?', perigo: true, visivel: (p) => p.situacao === 'EM_ANDAMENTO' },
    desativar('/periodos-letivos', 'Desativar período'), reativar('/periodos-letivos'),
  ],
};

const DIA_CAMPOS: Campo[] = [
  { chave: 'data', rotulo: 'Data', tipo: 'data', obrigatorio: true, dica: 'dd/mm/aaaa' },
  { chave: 'descricao', rotulo: 'Descrição', tipo: 'texto', obrigatorio: true, maxLength: 150 },
  { chave: 'tipo', rotulo: 'Tipo', tipo: 'enum', opcoes: TIPO_DIA, obrigatorio: true },
  { chave: 'periodoLetivoId', rotulo: 'Período letivo (opcional)', tipo: 'ref', ref: 'periodos' },
];
const diasNaoLetivos: Recurso = {
  chave: 'dias-nao-letivos', titulo: 'Dias não letivos', grupo: 'Acadêmico', icone: 'sunny-outline', caminho: '/dias-nao-letivos',
  tituloItem: (d) => d.descricao, subItem: (d) => `${dia(d.data)} · ${bonito(d.tipo)}${d.periodoLetivoNome ? ` · ${d.periodoLetivoNome}` : ''}`, marca: (d) => sit(d.tipo) ?? null,
  filtros: [{ chave: 'periodoLetivoId', rotulo: 'Período letivo', tipo: 'ref', ref: 'periodos' }, { chave: 'ano', rotulo: 'Ano', tipo: 'numero', teclado: 'numeric' }],
  criar: DIA_CAMPOS,
  editar: { metodo: 'PUT', caminho: (d) => `/dias-nao-letivos/${d.id}`, campos: DIA_CAMPOS,
    preencher: (d) => ({ data: dia(d.data), descricao: d.descricao, tipo: d.tipo, periodoLetivoId: ref(d.periodoLetivoId, d.periodoLetivoNome) }) },
  detalhes: (d) => [['Data', dia(d.data)], ['Tipo', bonito(d.tipo)], ['Período letivo', d.periodoLetivoNome ?? 'Todos']],
  acoes: [{ id: 'excluir', rotulo: 'Excluir', metodo: 'DELETE', caminho: (d) => `/dias-nao-letivos/${d.id}`, perigo: true, confirmar: 'Excluir este dia não letivo?' }],
};

const turmas: Recurso = {
  chave: 'turmas', titulo: 'Turmas', grupo: 'Oferta e aulas', icone: 'albums-outline', caminho: '/turmas',
  tituloItem: (t) => `${t.disciplina?.nome ?? 'Turma'} · ${t.codigo}`,
  subItem: (t) => `${t.periodoLetivo?.nome ?? ''} · ${t.professor?.nome ?? ''} · ${t.vagasOcupadas}/${t.vagas} vagas`, marca: (t) => sit(t.situacao), busca: true,
  filtros: [
    { chave: 'periodoLetivoId', rotulo: 'Período letivo', tipo: 'ref', ref: 'periodos' },
    { chave: 'disciplinaId', rotulo: 'Disciplina', tipo: 'ref', ref: 'disciplinas' },
    { chave: 'professorId', rotulo: 'Professor', tipo: 'ref', ref: 'professores' },
    { chave: 'situacao', rotulo: 'Situação', tipo: 'enum', opcoes: SIT_TURMA },
  ],
  criar: [
    { chave: 'disciplinaId', rotulo: 'Disciplina', tipo: 'ref', ref: 'disciplinas', obrigatorio: true },
    { chave: 'periodoLetivoId', rotulo: 'Período letivo', tipo: 'ref', ref: 'periodos', obrigatorio: true },
    { chave: 'professorId', rotulo: 'Professor', tipo: 'ref', ref: 'professores', obrigatorio: true },
    { chave: 'codigo', rotulo: 'Código da turma', tipo: 'texto', obrigatorio: true, maxLength: 10 },
    { chave: 'vagas', rotulo: 'Vagas', tipo: 'numero', obrigatorio: true, teclado: 'numeric' },
  ],
  editar: { metodo: 'PUT', caminho: (t) => `/turmas/${t.id}`, preencher: (t) => ({ professorId: ref(t.professor?.id, t.professor?.nome), codigo: t.codigo, vagas: String(t.vagas) }),
    campos: [
      { chave: 'professorId', rotulo: 'Professor', tipo: 'ref', ref: 'professores', obrigatorio: true },
      { chave: 'codigo', rotulo: 'Código da turma', tipo: 'texto', obrigatorio: true, maxLength: 10 },
      { chave: 'vagas', rotulo: 'Vagas', tipo: 'numero', obrigatorio: true, teclado: 'numeric' },
    ] },
  detalhes: (t) => [['Disciplina', t.disciplina?.nome ?? '—'], ['Período', t.periodoLetivo?.nome ?? '—'], ['Professor', t.professor?.nome ?? '—'], ['Vagas', `${t.vagasOcupadas}/${t.vagas}`], ['Situação', bonito(t.situacao)]],
  subitens: (t) => (t.horarios ?? []).filter((h: any) => h.status !== false).map((h: any) => ({
    id: h.id, titulo: `${DIAS[h.diaSemana] ?? h.diaSemana} ${hmin(h.horaInicio)}–${hmin(h.horaFim)}`, sub: h.sala ? `Sala ${h.sala}` : 'Sem sala',
    acoes: [
      { id: 'edh', rotulo: 'Editar horário', metodo: 'PUT', caminho: () => `/horarios-aula/${h.id}`, campos: HORARIO,
        preencher: () => ({ diaSemana: h.diaSemana, horaInicio: hmin(h.horaInicio), horaFim: hmin(h.horaFim), sala: h.sala ?? '' }) },
      { id: 'rmh', rotulo: 'Remover horário', metodo: 'DELETE', caminho: () => `/horarios-aula/${h.id}`, perigo: true, confirmar: 'Remover este horário?' },
    ],
  })),
  acoes: [
    { id: 'iniciar', rotulo: 'Iniciar turma', metodo: 'POST', caminho: (t) => `/turmas/${t.id}/iniciar`, confirmar: 'Iniciar esta turma?', visivel: (t) => t.situacao === 'ABERTA' },
    { id: 'horario', rotulo: 'Adicionar horário', metodo: 'POST', caminho: (t) => `/turmas/${t.id}/horarios`, campos: HORARIO, visivel: (t) => ['ABERTA', 'EM_ANDAMENTO'].includes(t.situacao) },
    { id: 'gerar', rotulo: 'Gerar aulas do período', metodo: 'POST', caminho: (t) => `/turmas/${t.id}/gerar-aulas`, confirmar: 'Gerar as aulas do período a partir dos horários?',
      visivel: (t) => ['ABERTA', 'EM_ANDAMENTO'].includes(t.situacao),
      resposta: (r) => `Criadas: ${r.criadas}\nIgnoradas: ${r.ignoradas}\nPuladas (dia não letivo): ${r.puladasPorDiaNaoLetivo}\nRemovidas: ${r.removidas}\nCanceladas: ${r.canceladas}\nAtualizadas: ${r.atualizadas}` },
    { id: 'encerrar', rotulo: 'Encerrar turma (fechamento)', metodo: 'POST', caminho: (t) => `/turmas/${t.id}/encerrar`, perigo: true,
      confirmar: 'Encerrar a turma calcula aprovação e reprovação dos alunos. Continuar?', visivel: (t) => t.situacao === 'EM_ANDAMENTO',
      resposta: (f) => `Turma encerrada.\nAprovados: ${f.aprovados}\nReprovados por nota: ${f.reprovadosNota}\nReprovados por falta: ${f.reprovadosFalta}` },
    { id: 'reabrir', rotulo: 'Reabrir turma', metodo: 'POST', caminho: (t) => `/turmas/${t.id}/reabrir`, confirmar: 'Reabrir esta turma?', visivel: (t) => t.situacao === 'ENCERRADA',
      campos: [{ chave: 'motivo', rotulo: 'Motivo', tipo: 'texto', obrigatorio: true }] },
    { id: 'cancelar', rotulo: 'Cancelar turma', metodo: 'DELETE', caminho: (t) => `/turmas/${t.id}`, perigo: true, confirmar: 'Cancelar esta turma?', visivel: (t) => !['CANCELADA', 'ENCERRADA'].includes(t.situacao) },
  ],
};

const matriculas: Recurso = {
  chave: 'matriculas', titulo: 'Matrículas', grupo: 'Oferta e aulas', icone: 'clipboard-outline', caminho: '/matriculas',
  tituloItem: (m) => m.estudante?.nome ?? 'Matrícula', subItem: (m) => `${m.turma?.disciplinaNome ?? ''} · ${m.turma?.codigo ?? ''} · ${m.turma?.periodoLetivoNome ?? ''}`, marca: (m) => sit(m.situacao),
  filtros: [
    { chave: 'estudanteId', rotulo: 'Estudante', tipo: 'ref', ref: 'estudantes' },
    { chave: 'turmaId', rotulo: 'Turma', tipo: 'ref', ref: 'turmas' },
    { chave: 'situacao', rotulo: 'Situação', tipo: 'enum', opcoes: SIT_MATRICULA },
  ],
  criar: [
    { chave: 'estudanteId', rotulo: 'Estudante', tipo: 'ref', ref: 'estudantes', obrigatorio: true },
    { chave: 'turmaId', rotulo: 'Turma', tipo: 'ref', ref: 'turmas', obrigatorio: true },
    { chave: 'extracurricular', rotulo: 'Disciplina fora da matriz do curso (extracurricular)', tipo: 'bool', padrao: () => false },
  ],
  detalhes: (m) => [['Estudante', m.estudante?.nome ?? '—'], ['Registro acadêmico', m.estudante?.registroAcademico ?? '—'], ['Disciplina', m.turma?.disciplinaNome ?? '—'], ['Turma', m.turma?.codigo ?? '—'],
    ['Período', m.turma?.periodoLetivoNome ?? '—'], ['Situação', bonito(m.situacao)], ['Média final', m.mediaFinal ?? '—'], ['Frequência final', m.frequenciaFinal != null ? `${m.frequenciaFinal}%` : '—'],
    ['Matriculada em', dataHora(m.matriculadaEm)], ['Extracurricular', m.extracurricular ? 'Sim' : 'Não'], ['Motivo do cancelamento', m.motivoCancelamento ?? '—']],
  acoes: [
    { id: 'freq', rotulo: 'Ver frequência', metodo: 'GET', caminho: (m) => `/matriculas/${m.id}/presencas`,
      resposta: (f) => `Frequência parcial: ${f.resumo?.frequenciaParcial ?? '—'}%\nAulas presentes: ${f.resumo?.aulasPresentes ?? 0}/${f.resumo?.totalAulas ?? 0}\nEm risco: ${f.resumo?.emRisco ? 'Sim' : 'Não'}` },
    { id: 'trancar', rotulo: 'Trancar matrícula', metodo: 'POST', caminho: (m) => `/matriculas/${m.id}/trancar`, confirmar: 'Trancar esta matrícula?', visivel: (m) => m.situacao === 'ATIVA' },
    { id: 'destrancar', rotulo: 'Destrancar matrícula', metodo: 'POST', caminho: (m) => `/matriculas/${m.id}/destrancar`, confirmar: 'Destrancar esta matrícula?', visivel: (m) => m.situacao === 'TRANCADA' },
    { id: 'cancelar', rotulo: 'Cancelar matrícula', metodo: 'DELETE', caminho: (m) => `/matriculas/${m.id}`, perigo: true, confirmar: 'Cancelar esta matrícula?', visivel: (m) => ['ATIVA', 'TRANCADA'].includes(m.situacao) },
  ],
};

const aulas: Recurso = {
  chave: 'aulas', titulo: 'Aulas e chamadas', grupo: 'Oferta e aulas', icone: 'radio-outline', caminho: '/aulas',
  tituloItem: (a) => `${a.disciplinaNome ?? 'Aula'}${a.turmaCodigo ? ` · ${a.turmaCodigo}` : ''}`,
  subItem: (a) => `${dia(a.data)} ${hmin(a.horaInicio)}–${hmin(a.horaFim)} · ${bonito(a.tipo)}`, marca: (a) => sit(a.status),
  filtros: [
    { chave: 'turmaId', rotulo: 'Turma', tipo: 'ref', ref: 'turmas' },
    { chave: 'de', rotulo: 'De', tipo: 'data', padrao: hoje, dica: 'dd/mm/aaaa' },
    { chave: 'ate', rotulo: 'Até', tipo: 'data', padrao: hoje, dica: 'dd/mm/aaaa' },
    { chave: 'status', rotulo: 'Status', tipo: 'enum', opcoes: STATUS_AULA },
    { chave: 'tipo', rotulo: 'Tipo', tipo: 'enum', opcoes: TIPO_AULA },
  ],
  criar: [
    { chave: 'turmaId', rotulo: 'Turma', tipo: 'ref', ref: 'turmas', obrigatorio: true },
    { chave: 'tipo', rotulo: 'Tipo', tipo: 'enum', opcoes: ['REPOSICAO', 'EXTRA'], obrigatorio: true },
    { chave: 'data', rotulo: 'Data', tipo: 'data', obrigatorio: true, padrao: hoje, dica: 'dd/mm/aaaa' },
    { chave: 'horaInicio', rotulo: 'Hora de início', tipo: 'hora', obrigatorio: true, dica: 'HH:mm' },
    { chave: 'horaFim', rotulo: 'Hora de fim', tipo: 'hora', obrigatorio: true, dica: 'HH:mm' },
    { chave: 'sala', rotulo: 'Sala', tipo: 'texto', maxLength: 50 },
    { chave: 'conteudo', rotulo: 'Conteúdo', tipo: 'multilinha', maxLength: 1000 },
  ],
  editar: { metodo: 'PATCH', caminho: (a) => `/aulas/${a.id}`, preencher: (a) => ({ conteudo: a.conteudo ?? '' }),
    campos: [{ chave: 'conteudo', rotulo: 'Conteúdo da aula', tipo: 'multilinha', maxLength: 1000 }] },
  detalhes: (a) => [['Disciplina', a.disciplinaNome ?? '—'], ['Turma', a.turmaCodigo ?? '—'], ['Data', dia(a.data)], ['Horário', `${hmin(a.horaInicio)} às ${hmin(a.horaFim)}`],
    ['Sala', a.sala ?? '—'], ['Tipo', bonito(a.tipo)], ['Status', bonito(a.status)], ['Conteúdo', a.conteudo ?? '—'], ['Motivo do cancelamento', a.motivoCancelamento ?? '—']],
  acoes: [
    { id: 'abrir', rotulo: 'Abrir chamada', metodo: 'POST', caminho: (a) => `/aulas/${a.id}/abrir-chamada`, campos: DURACAO, visivel: (a) => a.status === 'AGENDADA',
      resposta: (r) => `Chamada aberta.\nCódigo: ${r.codigo}\nExpira: ${dataHora(r.expiraEm)}` },
    { id: 'codigo', rotulo: 'Ver código da chamada', metodo: 'GET', caminho: (a) => `/aulas/${a.id}/chamada`, visivel: (a) => a.status === 'CHAMADA_ABERTA',
      resposta: (r) => `Código: ${r.codigo}\nExpira: ${dataHora(r.expiraEm)}` },
    { id: 'encerrar', rotulo: 'Encerrar chamada', metodo: 'POST', caminho: (a) => `/aulas/${a.id}/encerrar-chamada`, perigo: true,
      confirmar: 'Encerrar a chamada? Quem não registrou presença recebe falta.', visivel: (a) => a.status === 'CHAMADA_ABERTA' },
    { id: 'reabrir', rotulo: 'Reabrir chamada', metodo: 'POST', caminho: (a) => `/aulas/${a.id}/reabrir-chamada`, campos: DURACAO, visivel: (a) => a.status === 'ENCERRADA',
      resposta: (r) => `Chamada reaberta.\nCódigo: ${r.codigo}\nExpira: ${dataHora(r.expiraEm)}` },
    { id: 'presencas', rotulo: 'Ver presenças da aula', metodo: 'GET', caminho: (a) => `/aulas/${a.id}/presencas`,
      resposta: (r) => (Array.isArray(r) && r.length
        ? r.map((p: any) => `• ${p.estudanteNome ?? p.estudante?.nome ?? String(p.matriculaId).slice(0, 8)} — ${bonito(p.situacao)}${p.registradaEm ? ` (${dataHora(p.registradaEm)})` : ''}`).join('\n')
        : 'Nenhum registro de presença nesta aula.') },
    { id: 'cancelar', rotulo: 'Cancelar aula', metodo: 'POST', caminho: (a) => `/aulas/${a.id}/cancelar`, perigo: true, visivel: (a) => ['AGENDADA', 'CHAMADA_ABERTA'].includes(a.status),
      campos: [{ chave: 'motivo', rotulo: 'Motivo do cancelamento', tipo: 'multilinha', obrigatorio: true, maxLength: 300 }] },
  ],
};

const auditoria: Recurso = {
  chave: 'auditoria', titulo: 'Auditoria', grupo: 'Sistema', icone: 'shield-checkmark-outline', caminho: '/auditoria', somenteLeitura: true,
  tituloItem: (l) => `${bonito(l.acao)} · ${l.entidade}`, subItem: (l) => dataHora(l.ocorridoEm),
  filtros: [{ chave: 'entidade', rotulo: 'Entidade', tipo: 'texto' }],
  detalhes: (l) => [['Entidade', l.entidade], ['Id da entidade', String(l.entidadeId)], ['Ação', bonito(l.acao)], ['Usuário', String(l.usuarioId ?? '—')], ['IP de origem', l.ipOrigem ?? '—'],
    ['Data e hora', dataHora(l.ocorridoEm)], ['Dados antes', l.dadosAntes ?? '—'], ['Dados depois', l.dadosDepois ?? '—']],
  acoes: [],
};

export const LISTA: Recurso[] = [usuarios, estudantes, professores, cursos, disciplinas, periodos, diasNaoLetivos, turmas, matriculas, aulas, auditoria];
export const RECURSOS: Record<string, Recurso> = Object.fromEntries(LISTA.map((r) => [r.chave, r]));
export const GRUPOS = ['Pessoas', 'Acadêmico', 'Oferta e aulas', 'Sistema'];
