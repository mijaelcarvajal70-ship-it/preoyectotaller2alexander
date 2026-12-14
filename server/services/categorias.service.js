// ============================================================================
// SECCIÓN DEL MENÚ: CATÁLOGO Y VEHÍCULOS
// PANTALLA DEL FRONTEND: Gestionar categorías de productos (/categorias-marcas -> CategoriasMarcasView.vue)
// PESTAÑA Y BOTONES: "Categorías de productos", "Registrar categoría", "Editar", "Desactivar"/"Activar", "Guardar"
// CAPA: Servicio -> ejecuta CRUD y baja lógica sobre tabla categoria
// ============================================================================
import { createNamedCatalogService } from './_catalog.service.js';

/** Servicio de gestión de categorías de autopartes (CU-05) */
export const categoriasService = createNamedCatalogService({
  table: 'categoria',
  idColumn: 'id_categoria',
  duplicateCreateMsg: 'Ya existe una categoría con ese nombre.',
  duplicateUpdateMsg: 'Ya existe otra categoría con ese nombre.',
  notFoundMsg: 'Categoría no encontrada',
});
