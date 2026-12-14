// ============================================================================
// SECCIÓN DEL MENÚ: VENTAS, FACTURACIÓN Y CAJA
// PANTALLA DEL FRONTEND: Consultar flujo de caja diario (/caja-diaria -> CajaDiariaView.vue)
// CONTROLES: Selector de fecha (YYYY-MM-DD)
// CAPA: DTO -> valida formato de fecha para consultar caja diaria
// ============================================================================
import { AppError } from '../utils/http.js';

/** DTO de consulta para flujo de caja diario (CU-25) */
export function toCajaDiarioQueryDTO(query) {
  const rawFecha = typeof query?.fecha === 'string' ? query.fecha.trim() : '';
  if (rawFecha && !/^\d{4}-\d{2}-\d{2}$/.test(rawFecha)) {
    throw new AppError(400, 'Formato de fecha inválido. Use YYYY-MM-DD.');
  }
  return {
    fecha: rawFecha || null,
  };
}
