import { useCallback, useEffect, useRef, useState } from 'react';
import { errMsg } from '../api/client';

type Status = 'idle' | 'preparando' | 'anunciando' | 'erro';
type Kit = typeof import('expo-ble-kit').BleManager;
const kit = (): Kit => {
  try { return require('expo-ble-kit').BleManager; }
  catch { throw new Error('Bluetooth indisponível neste aparelho/app. Use o app instalado (APK) em um celular físico.'); }
};

// ALUNO: transmite o identificador (UUID de uso único emitido pelo back) como service UUID.
export function useBeaconAdvertiser() {
  const [status, setStatus] = useState<Status>('idle');
  const [erro, setErro] = useState<string | null>(null);
  const anuncio = useRef<{ stop: () => Promise<void> | void } | null>(null);
  const ativo = useRef(false);

  const parar = useCallback(async () => {
    ativo.current = false;
    const atual = anuncio.current;
    anuncio.current = null;
    try { await atual?.stop(); } catch { /* já parou */ }
    setStatus('idle');
  }, []);

  const iniciar = useCallback(async (token: string) => {
    await parar();
    ativo.current = true;
    setStatus('preparando');
    setErro(null);
    try {
      const ble = kit();
      const permissoes = await ble.requestPermissionsAsync({ advertise: true });
      if (permissoes.advertise !== 'granted') throw new Error('Permissão para anunciar por Bluetooth negada. Libere nas configurações do aparelho.');
      const resultado = await ble.startAdvertising({ localName: 'Presenca', serviceUUIDs: [token] });
      if (!ativo.current) { await resultado.stop(); return; }
      anuncio.current = resultado;
      setStatus('anunciando');
    } catch (e) {
      ativo.current = false;
      setErro(String(errMsg(e)));
      setStatus('erro');
    }
  }, [parar]);

  useEffect(() => () => { void parar(); }, [parar]);
  return { status, erro, iniciar, parar };
}
