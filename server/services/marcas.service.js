// ============================================================================
// SECCIÓN DEL MENÚ: CATÁLOGO Y VEHÍCULOS
// PANTALLA DEL FRONTEND: Gestionar categorías de productos (/categorias-marcas -> pestaña "Marcas de repuestos")
// PESTAÑA Y BOTONES: "Marcas de repuestos", "Registrar marca", "Editar", "Desactivar"/"Activar", "Guardar"
// CAPA: Servicio -> ejecuta CRUD y baja lógica sobre tabla marca
// ============================================================================
import { createNamedCatalogService } from './_catalog.service.js';

/** Servicio de gestión de marcas de autopartes */
export const marcasService = createNamedCatalogService({
  table: 'marca',
  idColumn: 'id_marca',
  duplicateCreateMsg: 'Ya existe una marca con ese nombre.',
  duplicateUpdateMsg: 'Ya existe otra marca con ese nombre.',
  notFoundMsg: 'Marca no encontrada',
});
