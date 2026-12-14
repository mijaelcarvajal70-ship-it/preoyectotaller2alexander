import { AppError } from '../utils/http.js';

export function optionalTrimmed(value) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

export function requireNonEmptyString(value, errorMessage) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new AppError(400, errorMessage);
  }
  return value.trim();
}

export function parseNonNegativeNumber(value, errorMessage, defaultValue = undefined) {
  const raw = value === undefined || value === null || value === '' ? defaultValue : value;
  const num = Number(raw);
  if (raw === undefined || !Number.isFinite(num) || num < 0) {
    throw new AppError(400, errorMessage);
  }
  return num;
}

export function toNamedEntityDTO(body, errorMessage) {
  return {
    nombre: requireNonEmptyString(body?.nombre, errorMessage),
    descripcion: optionalTrimmed(body?.descripcion),
  };
}
