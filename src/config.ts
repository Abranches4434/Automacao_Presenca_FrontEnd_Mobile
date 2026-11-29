// Android Emulator -> 10.0.2.2 | Celular físico -> IP do seu PC na rede (ex: http://192.168.0.10:8080)
export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://10.0.2.2:8080';

// true = esta parte é SIMULADA dentro do app (o backend ainda não tem o endpoint).
// Quando o back entregar, troque para false. Veja docs/BACKEND_ENDPOINTS.md.
export const MOCK = {
  auth: false,        // POST /auth/login
  aulas: true,        // GET /aulas/hoje, POST /aulas/{id}/abrir|fechar, GET /aulas/{id}/chamada
  disciplinas: true,  // GET /disciplinas/minhas
  presencas: true,    // POST /presencas/registrar, GET /presencas/minhas
  ble: true,          // leitura do beacon (depois definimos como integrar)
};
