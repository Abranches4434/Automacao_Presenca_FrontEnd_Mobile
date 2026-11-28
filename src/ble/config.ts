export const BLE_CONFIG = {
  leiturasMinimas: 3,
  janelaMs: 15_000,
  expiracaoMs: 8_000,
  varreduraMs: 1_000,
};

export const ehTokenBle = (valor: string): boolean =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(valor);
