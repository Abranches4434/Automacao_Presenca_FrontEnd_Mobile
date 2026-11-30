import { useCallback, useEffect, useRef, useState } from 'react';
import { errMsg } from '../api/client';
import { BLE_CONFIG, ehTokenBle } from './config';

export interface DeteccaoColetada { identificador: string; rssi: number; }
type Amostra = { rssi: number; hora: number };
type Kit = typeof import('expo-ble-kit').BleManager;
const kit = (): Kit => {
  try { return require('expo-ble-kit').BleManager; }
  catch { throw new Error('Bluetooth indisponível neste aparelho/app. Use o app instalado (APK) em um celular físico.'); }
};
const mediana = (valores: number[]): number => {
  const ordenados = [...valores].sort((a, b) => a - b);
  return ordenados[Math.floor(ordenados.length / 2)];
};

// PROFESSOR: escaneia os identificadores dos alunos. A cada janela (BLE_CONFIG.janelaMs) entrega os que tiveram
// leituras suficientes, com a mediana do RSSI, para serem enviados ao back.
export function usePresenceScanner(onResultado: (deteccoes: DeteccaoColetada[]) => void) {
  const [scanning, setScanning] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const sessao = useRef<{ stop: () => void } | null>(null);
  const temporizador = useRef<ReturnType<typeof setInterval> | null>(null);
  const amostras = useRef<Map<string, Amostra[]>>(new Map());
  const callback = useRef(onResultado);
  useEffect(() => { callback.current = onResultado; }, [onResultado]);

  const parar = useCallback(() => {
    if (temporizador.current) { clearInterval(temporizador.current); temporizador.current = null; }
    try { sessao.current?.stop(); } catch { /* já parou */ }
    sessao.current = null;
    amostras.current.clear();
    setScanning(false);
  }, []);

  const coletar = useCallback(() => {
    const agora = Date.now();
    const prontos: DeteccaoColetada[] = [];
    for (const [identificador, lista] of amostras.current) {
      const recentes = lista.filter((a) => agora - a.hora <= BLE_CONFIG.expiracaoMs);
      if (recentes.length >= BLE_CONFIG.leiturasMinimas) prontos.push({ identificador, rssi: mediana(recentes.map((a) => a.rssi)) });
    }
    amostras.current.clear();
    if (prontos.length) callback.current(prontos);
  }, []);

  const iniciar = useCallback(async () => {
    parar();
    setErro(null);
    try {
      const ble = kit();
      const permissoes = await ble.requestPermissionsAsync();
      if (permissoes.scan !== 'granted' || permissoes.connect !== 'granted') throw new Error('Permissões de Bluetooth negadas. Libere nas configurações do aparelho.');
      sessao.current = ble.startScan(
        { allowDuplicates: true, reportIntervalMs: 0 },
        (resultados) => {
          const agora = Date.now();
          for (const resultado of resultados) {
            for (const uuid of resultado.serviceUUIDs) {
              const identificador = uuid.toLowerCase();
              if (!ehTokenBle(identificador)) continue;
              const lista = (amostras.current.get(identificador) ?? []).filter((a) => agora - a.hora <= BLE_CONFIG.expiracaoMs);
              lista.push({ rssi: resultado.rssi, hora: agora });
              amostras.current.set(identificador, lista);
            }
          }
        },
        (falha) => { setErro(String(errMsg(falha))); parar(); },
      );
      temporizador.current = setInterval(coletar, BLE_CONFIG.janelaMs);
      setScanning(true);
    } catch (e) {
      setErro(String(errMsg(e)));
      parar();
    }
  }, [coletar, parar]);

  useEffect(() => parar, [parar]);
  return { scanning, erro, iniciar, parar };
}
