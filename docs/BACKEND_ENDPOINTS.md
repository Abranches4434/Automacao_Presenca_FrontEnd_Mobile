# Backend — o que precisa ser feito para o App Mobile funcionar

> Documento para o time de Back-end. O app mobile já está pronto e roda com dados simulados.
> Quando um endpoint abaixo ficar pronto, avise o mobile para trocar a flag em `src/config.ts`.

## Resumo
| Situação | O quê |
|---|---|
| ✅ Pronto, não mexer | CRUD de usuários, estudantes, professores, cursos, disciplinas, períodos letivos |
| 🟡 Existe, mas incompleto | Matrícula, tratamento de erros, segurança/login, nome de campo |
| 🔴 Criar | Turma, Aula, Horário, Presença, Avaliação, Nota + 8 endpoints do mobile |

---
## 1. ✅ Já existe (nada a fazer)
| Recurso | Rotas |
|---|---|
| `/usuarios` | `GET`, `GET /{id}`, `POST`, `PATCH /{id}`, `PATCH /senha/{id}`, `DELETE /{id}` |
| `/estudantes` `/professores` `/cursos` `/disciplinas` `/periodos-letivos` | `GET`, `GET /{id}`, `POST`, `PATCH /{id}`, `DELETE /{id}` |

## 2. 🟡 Existe, mas precisa ser completado
1. **Matrícula** — a entidade `Matricula` só tem `id` e `estudante`. Não tem controller, DTO nem use case. Precisa de: `turma`, `status`, e unicidade (estudante + turma). Endpoints mínimos: `POST /matriculas`, `GET /matriculas?turmaId=`.
   ⚠️ Remover `cascade = CascadeType.ALL` do `@ManyToOne estudante`: apagar uma matrícula pode apagar o estudante.
2. **Tratamento de erros** — não existe `@RestControllerAdvice`; `NotFoundException`, `InvalidDataException` e `DataAlreadyRegistered` viram **500**. Pedido: 404, 400 e 409, sempre com corpo `{ "message": "texto em português" }` (o app exibe esse texto).
3. **Segurança** — `SecurityConfig` está com `anyRequest().permitAll()`. Precisa de login com JWT e perfis `ALUNO` / `PROFESSOR`.
4. **Padronizar nome de campo** — `ProfessorRequest` usa `userId`, `EstudanteRequest` usa `usuarioId`. Sugestão: `usuarioId` nos dois (avisar mobile e web).
5. **`UsuarioRepository`** — falta `findByEmail` (necessário para o login).

## 3. 🔴 Entidades novas (conforme o MER da apresentação)
| Entidade | Campos principais |
|---|---|
| `Turma` | disciplina, períodoLetivo, professor |
| `HorarioAula` | turma, diaSemana, horaInicio, horaFim |
| `Aula` | turma, **inicio**, **fim** (timestamps), aberta, tokenBle |
| `Presenca` | matrícula, aula, status, **registradoEm** (timestamp). Único: (matrícula, aula) |
| `Avaliacao` | turma, nome, peso, data *(web / fase 2)* |
| `Nota` | matrícula, avaliação, valor *(web / fase 2)* |

## 4. 🔴 Endpoints a criar (usados pelo mobile)
Ordem sugerida = ordem da tabela.

| # | Endpoint | Quem usa | O que faz |
|---|---|---|---|
| 1 | `POST /auth/login` | todos | Login, devolve token e perfil |
| 2 | `GET /aulas/hoje` | professor | Aulas do dia do professor |
| 3 | `POST /aulas/{id}/abrir` | professor | Abre chamada e gera token do beacon |
| 4 | `POST /aulas/{id}/fechar` | professor | Fecha chamada e invalida o token |
| 5 | `GET /aulas/{id}/chamada` | professor | Pauta completa (todos os matriculados) |
| 6 | `GET /disciplinas/minhas` | aluno | Disciplinas do aluno + frequência + aula atual |
| 7 | `POST /presencas/registrar` | aluno | Registra presença com o token do beacon |
| 8 | `GET /presencas/minhas?disciplinaId=` | aluno | Registros do aluno numa disciplina |

### Formatos (JSON)
**1. Login** — `POST /auth/login`
```json
// request
{ "email": "aluno@faculdade.com", "senha": "senha1234" }
// 200
{ "token": "jwt...", "perfil": "ALUNO", "usuarioId": "uuid", "nome": "Maria Silva" }
```
Erros: `401` credenciais inválidas · `403` usuário sem perfil.

**2 / 3. Aula** — `GET /aulas/hoje` (lista) e `POST /aulas/{id}/abrir` (um objeto)
```json
{ "id": "uuid", "disciplinaId": "uuid", "disciplina": "Banco de Dados",
  "horario": "19:00", "aberta": true, "tokenBle": "uuid-v4-ou-null" }
```
`tokenBle` só vem preenchido quando `aberta = true`.

**4. Fechar** — `POST /aulas/{id}/fechar` → `204` sem corpo.

**5. Pauta** — `GET /aulas/{id}/chamada` (lista **todos** os matriculados, também os ausentes, em ordem alfabética)
```json
{ "aula": { "id": "uuid", "disciplinaId": "uuid", "disciplina": "Banco de Dados", "horario": "19:00", "aberta": true, "tokenBle": "..." },
  "alunos": [
    { "estudanteId": "uuid", "nome": "Ana Lima", "matricula": "2026002",
      "status": "PRESENTE", "registradoEm": "2026-11-05T19:03:12" },
    { "estudanteId": "uuid", "nome": "Bruno Souza", "matricula": "2026003",
      "status": "FALTA", "registradoEm": null } ] }
```

**6. Disciplinas do aluno** — `GET /disciplinas/minhas`
```json
[{ "id": "uuid", "nome": "Banco de Dados", "professor": "Profa. Marina",
   "totalAulas": 12, "presencas": 10,
   "aulaAtual": { "aulaId": "uuid", "horario": "19:00", "aberta": true,
                  "registradoEm": "2026-11-05T19:03:12" } }]
```
`presencas` = PRESENTE + MANUAL já ocorridas. `aulaAtual` = aula de hoje em andamento (ou `null`). `registradoEm` só vem preenchido se o aluno já registrou.

**7. Registrar presença** — `POST /presencas/registrar`
```json
// request (o aluno vem do token de login)
{ "tokenBle": "uuid-lido-do-beacon" }
// 201 -> mesmo formato do item 8 (um objeto)
```
Erros: `400` token inválido ou chamada encerrada · `403` aluno não matriculado · `409` `"Você já registrou presença nesta aula."`

**8. Registros do aluno** — `GET /presencas/minhas?disciplinaId=uuid` (do mais recente ao mais antigo)
```json
[{ "id": "uuid", "aulaId": "uuid", "disciplinaId": "uuid", "disciplina": "Banco de Dados",
   "aulaInicio": "2026-11-05T19:00:00", "registradoEm": "2026-11-05T19:03:12", "status": "PRESENTE" },
 { "id": "uuid", "aulaId": "uuid", "disciplinaId": "uuid", "disciplina": "Banco de Dados",
   "aulaInicio": "2026-11-04T19:00:00", "registradoEm": null, "status": "FALTA" }]
```
`status`: `PRESENTE` · `FALTA` · `MANUAL` (concedida pelo professor; `registradoEm` = hora da concessão).

## 5. Regras de negócio da presença
- **`registradoEm` é gravado pelo servidor** na hora do registro. O app nunca envia horário.
- O token do beacon é um **UUID v4** gerado em `abrir` e invalidado em `fechar` (ou após X minutos).
- **Uma presença por aluno por aula** (único: matrícula + aula).
- Só registra quem está **matriculado na turma** da aula.
- **Aulas consecutivas** (ex.: 19:00 e 19:50): cada aula tem seu próprio registro e sua própria hora.
- Só o **professor dono da turma** abre, fecha e vê a pauta da aula.

## 6. Padrões gerais
- **Data e hora:** `yyyy-MM-dd'T'HH:mm:ss`, horário local, sem fuso. Ex.: `"2026-11-05T19:03:12"`.
- **Autenticação:** header `Authorization: Bearer <token>` em tudo, menos no login. O usuário vem do token.
- **Erros:** `{ "message": "..." }` + status HTTP correto.

## 7. Fase 2 (web — o mobile ainda não usa)
Presença manual pelo professor (`POST /aulas/{id}/presencas/manual`), CRUD de turmas/aulas/matrículas, avaliações e notas, relatórios de assiduidade.

## Ordem sugerida
1. Tratamento de erros (2.2) → 2. Turma + Matrícula + Aula (2.1 e seção 3) → 3. Login/JWT (#1) → 4. Aulas (#2–#5) → 5. Presença (#6–#8).
