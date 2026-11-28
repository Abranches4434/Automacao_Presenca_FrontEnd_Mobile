import { useCallback, useEffect, useRef, useState } from 'react';
import { BleManager } from 'expo-ble-kit';
import { MOCK } from '../config';
import { ehTokenBle } from './config';

export function useBeaconScanner(onToken: (token: string) => void) {
  const [scanning, setScanning] = useState(false);
  const sessao = useRef<ReturnType<typeof BleManager.startScan> | null>(null);
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stop = useCallback(() => {
    sessao.current?.stop();
    sessao.current = null;
    if (temporizador.current) {
      clearTimeout(temporizador.current);
      temporizador.current = null;
    }
    setScanning(false);
  }, []);

  const start = useCallback(async () => {
    setScanning(true);
    if (MOCK.ble) {
      temporizador.current = setTimeout(() => {
        onToken('0000aaaa-0000-4000-8000-00000000beef');
        setScanning(false);
      }, 2000);
      return;
    }
    try {
      const permissoes = await BleManager.requestPermissionsAsync();
      if (permissoes.scan !== 'granted') {
        setScanning(false);
        return;
      }
      sessao.current = BleManager.startScan(
        { allowDuplicates: true },
        (resultados) => {
          for (const resultado of resultados) {
            for (const uuid of resultado.serviceUUIDs) {
              const identificador = uuid.toLowerCase();
              if (!ehTokenBle(identificador)) continue;
              stop();
              onToken(identificador);
              return;
            }
          }
        },
        () => stop(),
      );
    } catch {
      stop();
    }
  }, [onToken, stop]);

  useEffect(() => stop, [stop]);
  return { scanning, start, stop };
}
