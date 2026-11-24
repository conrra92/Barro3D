import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import type { ButtonProps } from 'react-native';

export default function BotonRedondo({
  title,
  onPress,
  disabled,
  color = '#781B3A',
  accessibilityLabel,
}: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: Boolean(disabled) }}
      disabled={disabled}
      onPress={onPress}
      android_ripple={{ color: '#FFFFFF35' }}
      style={({ pressed }) => [
        styles.boton,
        { backgroundColor: color },
        disabled && styles.deshabilitado,
        pressed && styles.presionado,
      ]}
    >
      <Text style={styles.texto}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  boton: {
    minHeight: 48,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  texto: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
  },
  deshabilitado: { opacity: 0.56 },
  presionado: { opacity: 0.86 },
});
