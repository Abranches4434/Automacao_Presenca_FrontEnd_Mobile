// Endereço do back-end (servidor publicado). Defina em UM destes lugares:
//  - build (APK): variável EXPO_PUBLIC_API_URL no perfil do eas.json
//  - desenvolvimento: arquivo .env (copie de .env.example)
export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? 'https://COLOQUE-AQUI-A-URL-DO-BACK').replace(/\/+$/, '');
