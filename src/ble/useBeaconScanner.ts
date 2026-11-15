import { useCallback, useEffect, useRef, useState } from 'react';
import { PermissionsAndroid, Platform } from 'react-native';
import { MOCK } from '../config';

/**
 * Escaneia anúncios BLE e devolve o 1º service UUID anunciado (= token da aula, UUID v4).
 * Requer development build (Expo Go não suporta). Com MOCK.ble simula uma detecção.
 */
export function useBeaconScanner(onToken: (token: string) => void) {
  const [scanning, setScanning] = useState(false);
  const manager = useRef<any>(null);

  const stop = useCallback(() => {
    manager.current?.stopDeviceScan?.();
    setScanning(false);
  }, []);

  const start = useCallback(async () => {
    setScanning(true);
    if (MOCK.ble) {
      setTimeout(() => { onToken('0000aaaa-0000-4000-8000-00000000beef'); setScanning(false); }, 2000);
      return;
    }
    if (Platform.OS === 'android') {
      await PermissionsAndroid.requestMultiple([
        'android.permission.BLUETOOTH_SCAN' as any,
        'android.permission.BLUETOOTH_CONNECT' as any,
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
      ]);
    }
    const { BleManager } = require('react-native-ble-plx');
    manager.current ??= new BleManager();
    manager.current.startDeviceScan(null, { allowDuplicates: false }, (err: any, dev: any) => {
      if (err) { stop(); return; }
      const uuid = dev?.serviceUUIDs?.[0];
      if (uuid) { stop(); onToken(uuid); }
    });
  }, [onToken, stop]);

  useEffect(() => stop, [stop]);
  return { scanning, start, stop };
}
