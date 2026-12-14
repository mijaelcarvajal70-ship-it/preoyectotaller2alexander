// ============================================================================
// SECCIÓN DEL MENÚ: CATÁLOGO Y VEHÍCULOS / INVENTARIOS Y ALMACÉN
// PANTALLAS DEL FRONTEND:
//   - Autopartes y compatibilidad (/catalogo -> CatalogoView.vue)
//   - Existencias y movimientos (/inventario -> InventarioView.vue)
//   - Carrito y registrar venta (/punto-venta -> PuntoVentaView.vue)
// BOTONES: "Registrar autoparte", "Editar", "Mostrar dados de baja", "Configurar umbral"
// CAPA: DTO -> valida códigos, precios, stocks (>= 0) y filtros de búsqueda
// ============================================================================
import { AppError } from '../utils/http.js';
import { optionalTrimmed, parseNonNegativeNumber } from './_helpers.js';

/** DTO de filtros de catálogo de productos (CU-07, CU-09) */
export function toProductoFilterDTO(query) {
  return {
    search: optionalTrimmed(query?.search),
    id_categoria: query?.id_categoria || null,
    id_marca: query?.id_marca || null,
    alerta_stock: query?.alerta_stock === 'true',
    solo_activos: query?.solo_activos !== 'false',
  };
}

/** DTO de filtros para búsqueda por compatibilidad vehicular (CU-08) */
export function toCompatibilidadSearchDTO(query) {
  return {
    vehiculo_marca: optionalTrimmed(query?.vehiculo_marca),
    vehiculo_modelo: optionalTrimmed(query?.vehiculo_modelo),
    vehiculo_anio: query?.vehiculo_anio ? parseInt(query.vehiculo_anio, 10) : null,
    id_categoria: query?.id_categoria || null,
    q: optionalTrimmed(query?.q),
  };
}

/** DTO para registrar autoparte (CU-07) */
export function toCreateProductoDTO(body) {
  const {
    id_categoria,
    id_marca,
    codigo,
    codigo_barras,
    nombre,
    descripcion,
    precio_compra,
    precio_venta,
    stock_actual,
    stock_minimo,
    vehiculos_compatibles,
  } = body || {};

  if (!id_categoria || !id_marca || !codigo || !String(codigo).trim() || !nombre || !String(nombre).trim()) {
    throw new AppError(400, 'Categoría, marca, código y nombre son campos obligatorios.');
  }

  // Valida que precios y stocks no sean negativos ni NaN antes de guardar en BD
  const msgNum = 'Precios y stocks deben ser números válidos mayores o iguales a 0.';
  return {
    id_categoria,
    id_marca,
    codigo: String(codigo).trim().toUpperCase(),
    codigo_barras: optionalTrimmed(codigo_barras),
    nombre: String(nombre).trim(),
    descripcion: optionalTrimmed(descripcion),
    precio_compra: parseNonNegativeNumber(precio_compra, msgNum, 0),
    precio_venta: parseNonNegativeNumber(precio_venta, msgNum, 0),
    stock_actual: parseNonNegativeNumber(stock_actual, msgNum, 0),
    stock_minimo: parseNonNegativeNumber(stock_minimo, msgNum, 0),
    vehiculos_compatibles: Array.isArray(vehiculos_compatibles) ? vehiculos_compatibles : [],
  };
}

/** DTO para actualizar autoparte (CU-07) */
export function toUpdateProductoDTO(body) {
  const {
    id_categoria,
    id_marca,
    codigo,
    codigo_barras,
    nombre,
    descripcion,
    precio_compra,
    precio_venta,
    stock_minimo,
    vehiculos_compatibles,
  } = body || {};

  if (!id_categoria || !id_marca || !codigo || !String(codigo).trim() || !nombre || !String(nombre).trim()) {
    throw new AppError(400, 'Categoría, marca, código y nombre son campos obligatorios.');
  }

  const msgNum = 'Precios y stock mínimo deben ser números válidos mayores o iguales a 0.';
  return {
    id_categoria,
    id_marca,
    codigo: String(codigo).trim().toUpperCase(),
    codigo_barras: optionalTrimmed(codigo_barras),
    nombre: String(nombre).trim(),
    descripcion: optionalTrimmed(descripcion),
    precio_compra: parseNonNegativeNumber(precio_compra, msgNum),
    precio_venta: parseNonNegativeNumber(precio_venta, msgNum),
    stock_minimo: parseNonNegativeNumber(stock_minimo, msgNum),
    vehiculos_compatibles: Array.isArray(vehiculos_compatibles) ? vehiculos_compatibles : null,
  };
}

/** DTO para configurar umbral de stock mínimo (CU-12) */
export function toStockMinimoDTO(body) {
  return {
    stock_minimo: parseNonNegativeNumber(
      body?.stock_minimo,
      'El stock mínimo debe ser un valor numérico mayor o igual a 0.'
    ),
  };
}
