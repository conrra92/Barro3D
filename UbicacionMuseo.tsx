import React, { useState } from 'react';
import BotonRedondo from './BotonRedondo';
import { PermissionsAndroid, Text, View } from 'react-native';
import Geolocation from '@react-native-community/geolocation';

export default function UbicacionMuseo() {
  const [buscando, setBuscando] = useState(false);
  const [mensaje, setMensaje] = useState('');

  async function verUbicacion() {
    setBuscando(true);
    setMensaje('');

    const { ACCESS_FINE_LOCATION, ACCESS_COARSE_LOCATION } =
      PermissionsAndroid.PERMISSIONS;

    try {
      const permisos = await PermissionsAndroid.requestMultiple([
        ACCESS_FINE_LOCATION,
        ACCESS_COARSE_LOCATION,
      ]);
      const concedido = PermissionsAndroid.RESULTS.GRANTED;
      const precisa = permisos[ACCESS_FINE_LOCATION] === concedido;
      const aproximada = permisos[ACCESS_COARSE_LOCATION] === concedido;

      if (!precisa && !aproximada) {
        setMensaje('Permite el acceso a la ubicación para usar esta función.');
        return;
      }

      const { coords } = await new Promise<{
        coords: { latitude: number; longitude: number };
      }>((resolve, reject) => {
        Geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: precisa,
          timeout: 20000,
          maximumAge: 0,
        });
      });

      const decimales = precisa ? 5 : 3;
      setMensaje(
        `${precisa ? 'Ubicación' : 'Ubicación aproximada'}\n` +
          `Latitud ${coords.latitude.toFixed(decimales)}\n` +
          `Longitud ${coords.longitude.toFixed(decimales)}`,
      );
    } catch {
      setMensaje(
        'No se pudo obtener la ubicación. Verifica que esté activada e inténtalo de nuevo.',
      );
    } finally {
      setBuscando(false);
    }
  }

  return (
    <View style={{ gap: 8 }}>
      <BotonRedondo
        title={buscando ? 'Buscando ubicación…' : 'Ver mi ubicación'}
        color="#781B3A"
        disabled={buscando}
        onPress={verUbicacion}
      />
      {mensaje ? (
        <Text accessibilityLiveRegion="polite" style={{ color: '#49332C' }}>
          {mensaje}
        </Text>
      ) : null}
    </View>
  );
}
