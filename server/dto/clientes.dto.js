// ============================================================================
// SECCIÓN DEL MENÚ: CLIENTES
// PANTALLA DEL FRONTEND: Gestionar clientes (/clientes -> ClientesView.vue) y "+ Nuevo cliente" en Carrito
// BOTONES: "Registrar cliente", "+ Nuevo cliente", "Editar", "Guardar"
// CAPA: DTO -> valida nombre/razón social y limpia campos de contacto
// ============================================================================
import { optionalTrimmed, requireNonEmptyString } from './_helpers.js';

/** DTO de búsqueda de clientes (CU-18) */
export function toClienteFilterDTO(query) {
  return {
    search: optionalTrimmed(query?.search),
  };
}

/** DTO para crear o modificar cliente (CU-17) */
export function toClienteRequestDTO(body, isUpdate = false) {
  const msg = isUpdate
    ? 'El nombre es requerido.'
    : 'El nombre o razón social del cliente es requerido.';
  return {
    nombre: requireNonEmptyString(body?.nombre, msg),
    nit_ci: optionalTrimmed(body?.nit_ci),
    telefono: optionalTrimmed(body?.telefono),
    direccion: optionalTrimmed(body?.direccion),
    correo: optionalTrimmed(body?.correo),
  };
}
