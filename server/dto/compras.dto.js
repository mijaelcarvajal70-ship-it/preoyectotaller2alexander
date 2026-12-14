// ============================================================================
// SECCIÓN DEL MENÚ: PROVEEDORES Y ABASTECIMIENTO
// PANTALLA DEL FRONTEND: Ingreso de mercadería (/compras -> ComprasView.vue)
// BOTONES: "Registrar ingreso de mercadería" -> "Confirmar ingreso"
// CAPA: DTO -> valida proveedor, cantidades (> 0), costos (>= 0) y calcula total
// ============================================================================
import { AppError } from '../utils/http.js';

/** DTO de filtros para listado de compras/reposiciones (CU-16) */
export function toCompraFilterDTO(query) {
  return {
    id_proveedor: query?.id_proveedor || null,
    fecha_inicio: query?.fecha_inicio || null,
    fecha_fin: query?.fecha_fin || null,
  };
}

/** DTO para registrar ingreso de mercadería (CU-16) */
export function toRegistrarCompraDTO(body) {
  const { id_proveedor, items } = body || {};
  if (!id_proveedor || !Array.isArray(items) || items.length === 0) {
    throw new AppError(400, 'Debe especificar el proveedor y al menos un producto a ingresar.');
  }

  let totalCompra = 0;
  const normalizedItems = items.map((item) => {
    const cant = parseInt(item?.cantidad, 10);
    const costo = Number(item?.costo_unitario);
    if (isNaN(cant) || cant <= 0 || isNaN(costo) || costo < 0) {
      throw new AppError(400, 'Cantidades y costos de compra deben ser positivos.');
    }
    const subtotal = cant * costo;
    totalCompra += subtotal;
    return {
      id_producto: item.id_producto,
      cantidad: cant,
      costo_unitario: costo,
      subtotal,
    };
  });

  return {
    id_proveedor,
    total: totalCompra,
    items: normalizedItems,
  };
}
