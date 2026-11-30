// src/ble/usePresenceScanner.ts
import { useState } from 'react';
import { BleManager } from 'react-native-ble-plx';
import { apiClient } from '../api/client';

const manager = new BleManager();

export function usePresenceScanner() {
  const [scanning, setScanning] = useState(false);

  const scanAndCheckin = async (aulaId: number) => {
    setScanning(true);
    try {
      manager.startDeviceScan(null, null, async (error, device) => {
        if (error) {
          setScanning(false);
          return;
        }

        // Se encontrar o dispositivo beacon da aula (exemplo filtrando por prefixo ou UUID)
        if (device && device.name?.includes('AUT_PRESENCA')) {
          manager.stopDeviceScan();
          
          // Envia o payload BLE detectado para o backend validar a presença
          await apiClient.post('/api/aulas/checkin-ble', {
            aulaId,
            beaconUuid: device.id,
            rssi: device.rssi,
          });
          
          setScanning(false);
        }
      });

      // Parar varredura após 10 segundos por segurança
      setTimeout(() => {
        manager.stopDeviceScan();
        setScanning(false);
      }, 10000);

    } catch (e) {
      setScanning(false);
      throw e;
    }
  };

  return { scanAndCheckin, scanning };
}