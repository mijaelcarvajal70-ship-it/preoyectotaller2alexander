// ============================================================================
// SECCIÓN DEL MENÚ: CATÁLOGO Y VEHÍCULOS
// PANTALLA DEL FRONTEND: Gestionar catálogo de vehículos (/vehiculos -> VehiculosView.vue)
// BOTONES: "Registrar vehículo", "Editar", "Guardar"
// CAPA: DTO -> valida marca, modelo y año (>= 1900) del vehículo
// ============================================================================
import { AppError } from '../utils/http.js';
import { optionalTrimmed, requireNonEmptyString } from './_helpers.js';

/** DTO de filtros de búsqueda de vehículos (CU-06) */
export function toVehiculoFilterDTO(query) {
  return {
    marca: optionalTrimmed(query?.marca),
    modelo: optionalTrimmed(query?.modelo),
    anio: query?.anio ? parseInt(query.anio, 10) : null,
  };
}

/** DTO para crear o modificar vehículo (CU-06) */
export function toVehiculoRequestDTO(body, isUpdate = false) {
  const msgReq = isUpdate ? 'Marca y modelo son obligatorios.' : 'Marca y modelo del vehículo son obligatorios.';
  const marca = requireNonEmptyString(body?.marca, msgReq);
  const modelo = requireNonEmptyString(body?.modelo, msgReq);

  const rawAnio = body?.anio;
  const anioNum = rawAnio !== undefined && rawAnio !== null && rawAnio !== '' ? parseInt(rawAnio, 10) : null;
  if (anioNum !== null && (isNaN(anioNum) || anioNum < 1900)) {
    throw new AppError(400, 'El año del vehículo debe ser mayor o igual a 1900.');
  }

  return {
    marca,
    modelo,
    anio: anioNum,
    version: optionalTrimmed(body?.version),
    motorizacion: optionalTrimmed(body?.motorizacion),
  };
}
