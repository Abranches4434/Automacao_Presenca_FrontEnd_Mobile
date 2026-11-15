# Presença Digital — App Mobile

Aplicativo mobile (React Native + Expo + TypeScript) do sistema de **presença automática por proximidade (beacon BLE)**. Tem duas visões: **aluno** (registra presença e acompanha a frequência) e **professor** (abre/fecha a chamada e vê a pauta).

## Telas
| Tela | Arquivo | O que faz |
|---|---|---|
| Login | `app/index.tsx` | E-mail e senha; direciona para aluno ou professor |
| Aluno — início | `app/aluno/index.tsx` | Cartão de presença (registrada/não registrada) e disciplinas com frequência |
| Aluno — disciplina | `app/aluno/disciplina/[id].tsx` | Todos os registros: dia, hora da aula e hora exata do registro |
| Professor — início | `app/professor/index.tsx` | Aulas de hoje, abrir/fechar chamada, token do beacon |
| Professor — pauta | `app/professor/aula/[id].tsx` | Lista completa de alunos com status e hora do registro |

## Como rodar
**Precisa de:** [Node.js LTS](https://nodejs.org) e o app **Expo Go** no celular (celular e PC na mesma rede Wi‑Fi).
```bash
npm install            # recria a pasta node_modules (ela não vai para o Git)
npx expo start --go
```
Escaneie o QR Code **dentro do Expo Go** (botão *Scan QR code*).

> Windows/PowerShell: se aparecer erro de "execução de scripts desabilitada", rode uma vez
> `Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned`.

**Login de teste:** qualquer e-mail e senha. E-mail começando com `prof` entra como **professor**; qualquer outro entra como **aluno**.

## Dados simulados (MOCK) × API real
Enquanto o back não entrega os endpoints, o app usa dados simulados. As flags ficam em `src/config.ts`:
```ts
export const MOCK = { auth: true, aulas: true, disciplinas: true, presencas: true, ble: true };
```
Quando um endpoint ficar pronto, troque a flag correspondente para `false` e ajuste `API_URL`
(emulador Android: `http://10.0.2.2:8080` · celular físico: `http://IP_DO_PC:8080`).
Lista completa do que falta no back: [`docs/BACKEND_ENDPOINTS.md`](docs/BACKEND_ENDPOINTS.md).

## Estrutura
```
app/            telas (o nome do arquivo é a rota — Expo Router)
src/api/        chamadas à API (services.ts), tipos e cliente HTTP
src/components/ componentes reutilizáveis (Card, Button, Field, Badge...)
src/context/    sessão do usuário (login)
src/ble/        leitura do beacon (simulada por enquanto)
src/theme.ts    cores, raios e sombras
src/utils/      formatação de data e hora
docs/           documentos para back e design
```

## Design
Cores, componentes e padrões (mobile e web) em [`docs/FRONTEND_DESIGN.md`](docs/FRONTEND_DESIGN.md). Para mudar o visual, edite `src/theme.ts` (cores) e `src/components/ui.tsx` (botões, cartões, campos).

## Bluetooth real (próxima etapa)
Requer celular físico e *development build* (`expo-dev-client`); **não funciona no Expo Go**. A integração com o beacon ainda será definida pelo grupo.
