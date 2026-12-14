// ============================================================================
// SECCIÓN DEL MENÚ: CATÁLOGO Y VEHÍCULOS
// PANTALLA DEL FRONTEND: Autopartes y compatibilidad (/catalogo -> modal "Compatibilidad vehicular")
// BOTONES: "Asociar vehículo"
// CAPA: DTO -> valida producto, vehículo y observaciones de compatibilidad
// ============================================================================
import { AppError } from '../utils/http.js';
import { optionalTrimmed } from './_helpers.js';

/** DTO para asociar compatibilidad vehículo-autoparte (CU-07) */
export function toCompatibilidadRequestDTO(body) {
  const { id_producto, id_vehiculo, observaciones } = body || {};
  if (!id_producto || !id_vehiculo) {
    throw new AppError(400, 'Debe especificar el producto y el vehículo compatible.');
  }
  return {
    id_producto,
    id_vehiculo,
    observaciones: optionalTrimmed(observaciones),
  };
}
