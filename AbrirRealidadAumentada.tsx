import React, { useState } from 'react';
import {
  Alert,
  Button,
  Linking,
  NativeModules,
  PermissionsAndroid,
} from 'react-native';

export default function AbrirRealidadAumentada() {
  const [abriendo, setAbriendo] = useState(false);

  async function abrir() {
    setAbriendo(true);
    try {
      const permiso = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.CAMERA,
      );

      if (permiso === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) {
        Alert.alert(
          'Permiso de cámara',
          'Activa el acceso a la cámara en Ajustes para escanear la imagen.',
          [
            { text: 'Cancelar', style: 'cancel' },
            {
              text: 'Abrir ajustes',
              onPress: () => {
                Linking.openSettings().catch(() => {
                  Alert.alert('Abre los ajustes de Barro3D desde Android.');
                });
              },
            },
          ],
        );
        return;
      }

      if (permiso !== PermissionsAndroid.RESULTS.GRANTED) {
        Alert.alert(
          'Permiso de cámara',
          'Barro3D usa la cámara para reconocer la imagen.',
        );
        return;
      }

      await NativeModules.BarroAR.open();
    } catch (error) {
      console.warn('Error al abrir la realidad aumentada:', error);
      Alert.alert(
        'No se pudo abrir la realidad aumentada',
        'Inténtalo de nuevo.',
      );
    } finally {
      setAbriendo(false);
    }
  }

  return (
    <Button
      title={abriendo ? 'Abriendo cámara…' : 'Ver en 3D'}
      color="#9B4429"
      disabled={abriendo}
      onPress={abrir}
    />
  );
}
