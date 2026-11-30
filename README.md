# Presença Digital — App Mobile

App (React Native + Expo + TypeScript) de **presença automática por Bluetooth (BLE)**, conectado à API real do projeto. Três perfis:
- **Aluno:** registra presença (Bluetooth ou código), vê frequência e histórico com hora exata.
- **Professor:** abre/encerra a chamada, escaneia os alunos por Bluetooth, vê a pauta e lança presença manual.
- **Administrador:** gerencia usuários, estudantes, professores, cursos, disciplinas, períodos letivos, dias não letivos, turmas, matrículas, aulas/chamadas e consulta a auditoria.

## Telas
| Tela | Arquivo |
|---|---|
| Login | `app/index.tsx` |
| Troca de senha (primeiro acesso com senha temporária; "Alterar minha senha") | `app/trocar-senha.tsx` |
| Aluno | `app/aluno/index.tsx` · `app/aluno/disciplina/[id].tsx` |
| Professor | `app/professor/index.tsx` · `app/professor/aula/[id].tsx` |
| Administrador | `app/admin/index.tsx` (menu) · `app/admin/[recurso]/index.tsx` (lista) · `detalhe.tsx` · `form.tsx` |

## Configurar o endereço do servidor
O app lê `EXPO_PUBLIC_API_URL`:
- **APK:** edite `eas.json` e troque `https://COLOQUE-AQUI-A-URL-DO-BACK` pela URL do servidor (nos perfis `preview`, `development` e `production`).
- **Desenvolvimento:** copie `.env.example` para `.env` e ajuste.

⚠ O servidor deve usar **HTTPS**. O Android bloqueia `http://` em app instalado (APK). Se o back só tiver `http://`, instale `expo-build-properties` e libere `usesCleartextTraffic` (ou publique com HTTPS).

## Gerar o APK
```bash
npm install
npm install -g eas-cli
eas login
eas build -p android --profile preview
```
O build roda na nuvem do Expo (10 a 20 min) e entrega um **link/QR** para baixar e instalar o APK. O APK inclui o módulo nativo de Bluetooth (`expo-ble-kit`, já configurado em `app.json`).

## Rodar em desenvolvimento
```bash
npm install
npx expo start --go          # Expo Go: tudo funciona, exceto Bluetooth
```
Para testar o Bluetooth sem gerar APK final, crie o app de desenvolvimento (`eas build --profile development --platform android`), instale e use `npx expo start --dev-client`.

## Bluetooth (resumo)
O **aluno** pede um identificador de uso único (`POST /me/token-ble`) e o transmite; o **professor** escaneia e envia os identificadores (`POST /aulas/{id}/detectar-presenca`). Código em `src/ble/`. Funciona só em celular físico, com o app instalado.

## Como funciona a área do administrador
Os cadastros são descritos em **`src/admin/recursos.ts`** (campos, filtros, ações e quando cada ação aparece). Telas genéricas (lista, detalhe, formulário) leem essa descrição. Para incluir um novo cadastro ou ação, basta editar esse arquivo.

## Estrutura
```
app/            telas (o nome do arquivo é a rota — Expo Router)
src/admin/      catálogo dos cadastros do administrador e funções de execução
src/api/        chamadas à API, tipos e cliente HTTP com renovação de token
src/ble/        Bluetooth (anunciar, escanear, parâmetros)
src/components/ componentes (cartão, botão, campo, tag, formulário, seletor)
src/theme.ts    cores, raios e sombras
docs/           pedidos ao back e guia de design
```
Design: [`docs/FRONTEND_DESIGN.md`](docs/FRONTEND_DESIGN.md) · Pedidos ao back: [`docs/PEDIDOS_PARA_O_BACK.md`](docs/PEDIDOS_PARA_O_BACK.md)
