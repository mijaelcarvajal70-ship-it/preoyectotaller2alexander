// ============================================================================
// SECCIÓN DEL MENÚ: CATÁLOGO Y VEHÍCULOS
// PANTALLA DEL FRONTEND: Gestionar categorías de productos (/categorias-marcas -> CategoriasMarcasView.vue)
// BOTONES: "Registrar categoría", "Editar", "Guardar"
// CAPA: DTO -> valida nombre obligatorio y limpia descripción de categoría
// ============================================================================
import { toNamedEntityDTO } from './_helpers.js';

/** DTO para crear o modificar categoría (CU-05) */
export function toCategoriaRequestDTO(body) {
  return toNamedEntityDTO(body, 'El nombre de la categoría es requerido.');
}
