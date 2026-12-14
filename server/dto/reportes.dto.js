// ============================================================================
// SECCIÓN DEL MENÚ: REPORTES Y EXPORTACIÓN
// PANTALLA DEL FRONTEND: Generar y exportar reportes (/reportes -> ReportesView.vue)
// PESTAÑAS Y BOTONES: "Generar reporte de ventas", "Generar reporte de inventarios",
//                     "Generar reporte de flujo y rotación de productos", "Filtrar", "Actualizar", "Calcular"
// CAPA: DTO -> normaliza filtros de fechas, categoría, estado y límite de rotación
// ============================================================================
/** DTO de filtros para reporte de ventas (CU-26) */
export function toReporteVentasFilterDTO(query) {
  return {
    fecha_inicio: query?.fecha_inicio || null,
    fecha_fin: query?.fecha_fin || null,
    id_usuario: query?.id_usuario || null,
    id_cliente: query?.id_cliente || null,
  };
}

/** DTO de filtros para reporte de inventarios (CU-27) */
export function toReporteInventariosFilterDTO(query) {
  return {
    id_categoria: query?.id_categoria || null,
    filtro_estado: query?.filtro_estado || 'todos',
  };
}

/** DTO de filtros para reporte de rotación de productos (CU-28) */
export function toReporteRotacionFilterDTO(query) {
  return {
    fecha_inicio: query?.fecha_inicio || null,
    fecha_fin: query?.fecha_fin || null,
    limite: parseInt(query?.limite, 10) || 20,
  };
}
