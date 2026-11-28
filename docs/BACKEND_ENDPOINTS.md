# Backend — contrato usado pelo app mobile

## Situação atual

O backend já implementa login JWT, aulas, chamada, presenças e os endpoints BLE abaixo. O app mantém simuladas as telas de disciplinas, histórico e check-in legado (`MOCK.aulas`, `MOCK.disciplinas`, `MOCK.presencas`, `MOCK.ble`); o fluxo BLE usa endpoints reais.

- Base URL no Android Emulator: `http://10.0.2.2:8080`.
- Autenticação: `Authorization: Bearer <accessToken>` em todas as rotas, exceto login.
- Erros: `{ "message": "texto em português" }`.
- Datas/horas: `yyyy-MM-dd` e `yyyy-MM-dd'T'HH:mm:ss`, sem fuso.

## Endpoints reais usados no fluxo BLE

| Método | Rota | Perfil | Uso |
|---|---|---|---|
| `POST` | `/auth/login` | público | Retorna `accessToken`, `refreshToken`, `expiresIn`, `tokenType`. |
| `GET` | `/me` | autenticado | Perfis (`ADMIN`, `PROFESSOR`, `ESTUDANTE`) e nome do usuário. |
| `GET` | `/me/aulas?perfil=PROFESSOR` | professor/estudante | Aulas do dia; usado para obter o `aulaId` real. |
| `POST` | `/aulas/{id}/abrir-chamada` | professor dono da turma/admin | Abre a chamada. |
| `POST` | `/aulas/{id}/encerrar-chamada` | professor dono da turma/admin | Encerra e gera faltas automáticas. |
| `POST` | `/me/token-ble` | estudante | Emite identificador temporário para o aluno anunciar. |
| `POST` | `/aulas/{id}/detectar-presenca` | professor dono da turma/admin | Registra presenças a partir dos identificadores detectados. |

### `POST /me/token-ble`

Resposta `200`:

```json
{ "identificador": "uuid-v4", "expiraEm": "2026-03-16T18:15:00" }
```

O identificador é anunciado pelo celular do aluno como **service UUID** via `BleManager.startAdvertising({ serviceUUIDs: [identificador] })`. O backend armazena apenas o SHA-256 desse UUID, com validade padrão de 10 minutos (`academico.ble.validade-token-minutos`) e uso único.

### `POST /aulas/{id}/detectar-presenca`

Corpo:

```json
{
  "aulaId": "uuid-da-aula",
  "alunosDetectados": [
    { "identificador": "uuid-v4-anunciado", "rssi": -60 },
    { "identificador": "outro-uuid-v4", "rssi": -72 }
  ]
}
```

Resposta `200`:

```json
{
  "resultados": [
    {
      "identificador": "uuid-v4-anunciado",
      "status": "REGISTRADA",
      "estudanteId": "uuid",
      "nome": "Ana Silva",
      "mensagem": "Presença registrada via BLE."
    }
  ]
}
```

`status` pode ser `REGISTRADA`, `DUPLICADA`, `TOKEN_INVALIDO`, `TOKEN_EXPIRADO`, `TOKEN_JA_USADO`, `ALUNO_NAO_MATRICULADO` ou `IDENTIFICADOR_REPETIDO`. O `rssi` é usado apenas para ordenação/heurística no cliente e auditoria; **não autoriza presença**.

## Regras do fluxo BLE

- A aula precisa estar `CHAMADA_ABERTA`, ser do dia atual, pertencer a uma turma `EM_ANDAMENTO` e ainda estar dentro de `chamadaExpiraEm`.
- O identificador deve ser válido, não consumido e pertencer a um estudante com matrícula `ATIVA` na turma da aula.
- Presença é única por `(aula, matrícula)`; a origem gravada é `BLE`.
- Cada identificador é consumido no primeiro uso, mesmo quando a presença já existia (`DUPLICADA`).
- Limites configuráveis em `application.yaml`: `academico.ble.max-identificadores-por-requisicao`, `max-emissoes-por-minuto`, `max-deteccoes-por-minuto`.
- O cliente exige no mínimo 3 leituras do mesmo UUID em até 8 s e coleta a cada 15 s (`src/ble/config.ts`).

## Endpoints legados (ainda simulados no app)

Estes contratos continuam no app apenas para o check-in antigo; não devem ser confundidos com o fluxo BLE:

- `GET /aulas/hoje`, `POST /aulas/{id}/abrir`, `POST /aulas/{id}/fechar`, `GET /aulas/{id}/chamada`.
- `GET /disciplinas/minhas`, `POST /presencas/registrar`, `GET /presencas/minhas?disciplinaId=`.

No backend real, os equivalentes são `GET /me/aulas`, `POST /aulas/{id}/abrir-chamada`, `POST /aulas/{id}/encerrar-chamada`, `GET /aulas/{id}/presencas` e `GET /me/matriculas/{matriculaId}/presencas`.

## Limitações

- `react-native-ble-plx@3.5.1` foi removido porque declara explicitamente não suportar o papel de peripheral/anúncio (beacons). A troca por `expo-ble-kit@2.0.0` é a que permite o aluno anunciar seu identificador; o check-in legado foi preservado e migrado para a nova API.
- Expo Go não contém o módulo nativo: use development build (`npx expo run:android`, `npx expo run:ios` ou EAS).
- BLE exige dispositivos físicos; o simulador iOS não tem Bluetooth.
- No MVP o aluno deve manter o app em primeiro plano. No iOS, o advertising para em background; se ativado, os UUIDs vão para a área de overflow e só são vistos por scans iOS com filtro de serviço. Por isso o background não é usado neste fluxo.
- Android 12+ exige `BLUETOOTH_ADVERTISE` para anunciar; o plugin `expo-ble-kit` em `app.json` declara isso.
- Um UUID de 128 bits ocupa 18 bytes; cabe no advertisement legacy de 31 bytes.
- `RateLimitService` é em memória; em múltiplas instâncias do backend, substitua por limite distribuído.

## Validação

```bash
cd Automacao_Presenca_BackEnd && ./mvnw verify
cd Automacao_Presenca_FrontEnd_Mobile && npx expo lint && npx tsc --noEmit && npx expo-doctor
```
