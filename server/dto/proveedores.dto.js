// ============================================================================
// SECCIÓN DEL MENÚ: PROVEEDORES Y ABASTECIMIENTO
// PANTALLA DEL FRONTEND: Proveedores y autopartes (/proveedores -> ProveedoresView.vue)
// BOTONES: "Registrar proveedor", "Editar", "Guardar", "Asociar"
// CAPA: DTO -> valida datos de proveedor y precio referencial de asociación (>= 0)
// ============================================================================
import { AppError } from '../utils/http.js';
import { optionalTrimmed, parseNonNegativeNumber, requireNonEmptyString } from './_helpers.js';

/** DTO para crear o modificar proveedor (CU-14) */
export function toProveedorRequestDTO(body, isUpdate = false) {
  const msg = isUpdate
    ? 'El nombre del proveedor es obligatorio.'
    : 'La razón social o nombre del proveedor es obligatorio.';
  return {
    nombre: requireNonEmptyString(body?.nombre, msg),
    nit: optionalTrimmed(body?.nit),
    telefono: optionalTrimmed(body?.telefono),
    direccion: optionalTrimmed(body?.direccion),
    correo: optionalTrimmed(body?.correo),
  };
}

/** DTO de filtros para asociaciones autoparte-proveedor (CU-15) */
export function toProductoProveedorFilterDTO(query) {
  return {
    id_proveedor: query?.id_proveedor || null,
    id_producto: query?.id_producto || null,
  };
}

/** DTO para asociar autoparte a proveedor con precio referencial (CU-15) */
export function toProductoProveedorDTO(body) {
  const { id_producto, id_proveedor, precio_referencial, observaciones } = body || {};
  if (!id_producto || !id_proveedor) {
    throw new AppError(400, 'Debe seleccionar proveedor, autoparte y un precio referencial válido (≥ 0).');
  }
  return {
    id_producto,
    id_proveedor,
    precio_referencial: parseNonNegativeNumber(
      precio_referencial,
      'Debe seleccionar proveedor, autoparte y un precio referencial válido (≥ 0).'
    ),
    observaciones: optionalTrimmed(observaciones),
  };
}
