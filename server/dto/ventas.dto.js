// ============================================================================
// SECCIÓN DEL MENÚ: VENTAS, FACTURACIÓN Y CAJA
// PANTALLAS DEL FRONTEND:
//   - Carrito y registrar venta (/punto-venta -> PuntoVentaView.vue)
//   - Historial de transacciones (/ventas -> VentasHistorialView.vue)
// BOTONES: "Registrar venta y emitir recibo", "Emitir recibo", "Anular venta" -> "Confirmar anulación"
// CAPA: DTO -> consolida carrito, valida descuentos, motivo de anulación y formatea recibo
// ============================================================================
import { AppError } from '../utils/http.js';
import { optionalTrimmed, requireNonEmptyString } from './_helpers.js';

/** DTO de filtros del historial de ventas (CU-23) */
export function toVentaFilterDTO(query) {
  let idVentaFiltro = null;
  if (query?.comprobante && String(query.comprobante).trim()) {
    const cleanNum = String(query.comprobante).trim().replace(/^VTA-/i, '').replace(/^0+/, '');
    if (cleanNum && !isNaN(parseInt(cleanNum, 10))) {
      idVentaFiltro = parseInt(cleanNum, 10);
    }
  }
  return {
    id_venta: idVentaFiltro,
    id_cliente: query?.id_cliente || null,
    id_usuario: query?.id_usuario || null,
    estado: query?.estado || null,
    fecha_inicio: query?.fecha_inicio || null,
    fecha_fin: query?.fecha_fin || null,
  };
}

/** DTO de entrada y consolidación de ítems para registrar venta (CU-21) */
export function toRegistrarVentaDTO(body) {
  const { id_cliente, id_metodo_pago, descuento, items } = body || {};

  if (!id_metodo_pago || !Array.isArray(items) || items.length === 0) {
    throw new AppError(400, 'Debe especificar el método de pago y al menos un producto en el carrito.');
  }

  const descVal = descuento === undefined || descuento === null || descuento === '' ? 0 : Number(descuento);
  if (!Number.isFinite(descVal) || descVal < 0) {
    throw new AppError(400, 'El descuento general no puede ser negativo.');
  }

  // Mapa para consolidar productos repetidos en el carrito y validar el stock acumulado real
  const consolidatedMap = new Map();
  for (const rawItem of items) {
    const idProd = parseInt(rawItem?.id_producto, 10);
    const cant = parseInt(rawItem?.cantidad, 10);
    const itemDesc =
      rawItem?.descuento === undefined || rawItem?.descuento === null || rawItem?.descuento === ''
        ? 0
        : Number(rawItem.descuento);

    if (isNaN(idProd) || idProd <= 0) {
      throw new AppError(400, 'Producto inválido en el carrito.');
    }
    if (isNaN(cant) || cant <= 0) {
      throw new AppError(400, 'La cantidad debe ser mayor a 0 para todos los productos.');
    }
    if (!Number.isFinite(itemDesc) || itemDesc < 0) {
      throw new AppError(400, 'El descuento por producto no puede ser negativo.');
    }

    const existing = consolidatedMap.get(idProd);
    if (existing) {
      existing.cantidad += cant;
      existing.descuento += itemDesc;
    } else {
      consolidatedMap.set(idProd, {
        id_producto: idProd,
        cantidad: cant,
        descuento: itemDesc,
      });
    }
  }

  return {
    id_cliente: id_cliente || null,
    id_metodo_pago,
    descuento: descVal,
    items: Array.from(consolidatedMap.values()).sort((a, b) => a.id_producto - b.id_producto),
  };
}

/** DTO para anulación de venta (CU-24) */
export function toAnularVentaDTO(body) {
  return {
    motivo: requireNonEmptyString(
      body?.motivo,
      'Debe proporcionar un motivo obligatorio para la anulación de la venta.'
    ),
  };
}

/** DTO de comprobante/recibo de venta (CU-22) */
export function toComprobanteVentaDTO(ventaRow, detalles) {
  return {
    ...ventaRow,
    detalles,
    numero_comprobante: `VTA-${String(ventaRow.id_venta).padStart(6, '0')}`,
  };
}
