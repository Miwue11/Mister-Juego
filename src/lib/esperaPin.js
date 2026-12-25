// Cuenta de la espera tras probar un PIN (las reglas solo admiten un intento cada 20 s por nombre).
export const ESPERA_PIN_MS = 20_000;

// Segundos enteros que faltan hasta «hasta» (ms); 0 si ya pasó o no hay espera. Nunca más que la espera completa.
export const segundosQueQuedan = (hasta, ahora) => Math.max(0, Math.ceil(Math.min((Number(hasta) || 0) - ahora, ESPERA_PIN_MS) / 1000));
