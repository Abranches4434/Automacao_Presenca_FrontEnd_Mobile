import { useCallback, useEffect, useRef, useState } from 'react';
import { BleManager } from 'expo-ble-kit';
import { errMsg } from '../api/client';

type Status = 'idle' | 'preparando' | 'anunciando' | 'erro';

export function useBeaconAdvertiser() {
  const [status, setStatus] = useState<Status>('idle');
  const [erro, setErro] = useState<string | null>(null);
  const anuncio = useRef<Awaited<ReturnType<typeof BleManager.startAdvertising>> | null>(null);
  const ativo = useRef(false);

  const parar = useCallback(async () => {
    ativo.current = false;
    const atual = anuncio.current;
    anuncio.current = null;
    await atual?.stop();
    setStatus('idle');
  }, []);

  const iniciar = useCallback(async (token: string) => {
    await parar();
    ativo.current = true;
    setStatus('preparando');
    setErro(null);
    try {
      const permissoes = await BleManager.requestPermissionsAsync({ advertise: true });
      if (permissoes.advertise !== 'granted') {
        throw new Error('Permissão para anunciar Bluetooth negada.');
      }
      const resultado = await BleManager.startAdvertising({
        localName: 'Presenca',
        serviceUUIDs: [token],
      });
      if (!ativo.current) {
        await resultado.stop();
        return;
      }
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
