// ============================================================================
// SECCIÓN DEL MENÚ: INVENTARIOS Y ALMACÉN
// PANTALLAS DEL FRONTEND:
//   - Existencias y movimientos (/inventario -> InventarioView.vue)
//   - Historial de movimientos (Kardex) (/kardex -> KardexView.vue)
// BOTONES: "Registrar movimiento" -> "Guardar"
// CAPA: DTO -> valida tipo (ENTRADA/SALIDA/AJUSTE/DEVOLUCION), cantidad y motivo obligatorio
// ============================================================================
import { AppError } from '../utils/http.js';
import { requireNonEmptyString } from './_helpers.js';

const VALID_TYPES = ['ENTRADA', 'SALIDA', 'AJUSTE', 'DEVOLUCION'];

/** DTO para registrar movimiento manual de inventario / Kardex (CU-10) */
export function toMovimientoRequestDTO(body) {
  const { id_producto, tipo_movimiento, cantidad, motivo } = body || {};

  if (!id_producto || !tipo_movimiento || cantidad === undefined || cantidad === null || cantidad === '' || !motivo || !String(motivo).trim()) {
    throw new AppError(400, 'Producto, tipo de movimiento, cantidad y motivo son obligatorios.');
  }

  const tipo = String(tipo_movimiento).toUpperCase();
  if (!VALID_TYPES.includes(tipo)) {
    throw new AppError(400, `Tipo de movimiento inválido. Debe ser: ${VALID_TYPES.join(', ')}`);
  }

  const qty = parseInt(cantidad, 10);
  if (isNaN(qty) || (tipo === 'AJUSTE' ? qty < 0 : qty <= 0)) {
    throw new AppError(
      400,
      tipo === 'AJUSTE' ? 'El stock físico final debe ser mayor o igual a 0.' : 'La cantidad debe ser un entero positivo.'
    );
  }

  return {
    id_producto,
    tipo_movimiento: tipo,
    cantidad: qty,
    motivo: requireNonEmptyString(motivo, 'Producto, tipo de movimiento, cantidad y motivo son obligatorios.'),
  };
}
