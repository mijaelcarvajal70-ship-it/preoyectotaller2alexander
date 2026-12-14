// ============================================================================
// SECCIÓN DEL MENÚ: CATÁLOGO Y VEHÍCULOS
// PANTALLA DEL FRONTEND: Gestionar categorías de productos (/categorias-marcas -> pestaña "Marcas de repuestos")
// BOTONES: "Registrar marca", "Editar", "Guardar"
// CAPA: DTO -> valida nombre obligatorio y limpia descripción de marca
// ============================================================================
import { toNamedEntityDTO } from './_helpers.js';

/** DTO para crear o modificar marca de autoparte */
export function toMarcaRequestDTO(body) {
  return toNamedEntityDTO(body, 'El nombre de la marca es requerido.');
}
